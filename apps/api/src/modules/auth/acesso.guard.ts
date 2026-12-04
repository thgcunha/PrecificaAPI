import {
  createParamDecorator,
  ForbiddenException,
  Injectable,
  SetMetadata,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { createHash } from 'node:crypto';
import { idSchema } from '../../core/http/validacao';
import { UsuariosRepository, type UsuarioSessao } from './usuarios.repository';

const PUBLICO = Symbol('PUBLICO');
const ADMIN = Symbol('ADMIN');
const PERMITE_SENHA_PROVISORIA = Symbol('PERMITE_SENHA_PROVISORIA');
export const Publico = () => SetMetadata(PUBLICO, true);
export const SomenteAdmin = () => SetMetadata(ADMIN, true);
export const PermiteSenhaProvisoria = () =>
  SetMetadata(PERMITE_SENHA_PROVISORIA, true);

export function versaoDaSessao(senhaHash: string): string {
  return createHash('sha256').update(senhaHash).digest('base64url');
}

interface RequisicaoApi {
  readonly headers: { readonly authorization?: string };
  usuario?: UsuarioSessao;
}

export const Sessao = createParamDecorator(
  (_dados: unknown, contexto: ExecutionContext): UsuarioSessao => {
    const { usuario } = contexto.switchToHttp().getRequest<RequisicaoApi>();
    if (!usuario) {
      throw new UnauthorizedException('Autenticação necessária.');
    }
    return usuario;
  },
);

@Injectable()
export class AcessoGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly usuarios: UsuariosRepository,
  ) {}

  async canActivate(contexto: ExecutionContext): Promise<boolean> {
    const alvos = [contexto.getHandler(), contexto.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(PUBLICO, alvos)) return true;

    const requisicao = contexto.switchToHttp().getRequest<RequisicaoApi>();
    const token = /^Bearer ([^\s]+)$/iu.exec(
      requisicao.headers.authorization ?? '',
    )?.[1];
    if (!token) {
      throw new UnauthorizedException('Informe um token Bearer.');
    }

    let identificador: unknown;
    let versao: unknown;
    try {
      const payload = await this.jwt.verifyAsync<{
        sub?: unknown;
        exp?: number;
        versao?: unknown;
      }>(token);
      identificador = typeof payload.exp === 'number' ? payload.sub : undefined;
      versao = payload.versao;
    } catch {
      throw new UnauthorizedException('Token inválido ou expirado.');
    }

    const id = idSchema.safeParse(identificador);
    if (!id.success) {
      throw new UnauthorizedException('Token inválido.');
    }
    const registro = await this.usuarios.buscarSessao(id.data);
    if (!registro || versaoDaSessao(registro.senhaHash) !== versao) {
      throw new UnauthorizedException('Sessão inválida.');
    }
    const { usuario } = registro;
    // A restrição vem do cadastro, mesmo quando a sessão é usada fora do navegador.
    if (
      usuario.precisaTrocarSenha &&
      !this.reflector.get<boolean>(
        PERMITE_SENHA_PROVISORIA,
        contexto.getHandler(),
      )
    ) {
      throw new ForbiddenException({
        statusCode: 403,
        codigo: 'SenhaProvisoria',
        message: 'Troque a senha provisória para continuar.',
      });
    }
    if (
      this.reflector.getAllAndOverride<boolean>(ADMIN, alvos) &&
      usuario.perfil !== 'ADMIN'
    ) {
      throw new ForbiddenException(
        'Esta operação exige acesso de administrador.',
      );
    }

    requisicao.usuario = usuario;
    return true;
  }
}
