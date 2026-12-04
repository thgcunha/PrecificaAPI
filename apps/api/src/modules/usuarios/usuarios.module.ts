import {
  Body,
  ConflictException,
  Controller,
  Get,
  HttpCode,
  Injectable,
  Module,
  Patch,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { compare, hash } from 'bcryptjs';
import { z } from 'zod';
import {
  ApiBodyZod,
  emailSchema,
  nomeSchema,
  senhaNovaSchema,
  senhaSchema,
  ZodPipe,
} from '../../core/http/validacao';
import {
  PermiteSenhaProvisoria,
  Sessao,
  SomenteAdmin,
} from '../auth/acesso.guard';
import { AuthModule } from '../auth/auth.module';
import {
  UsuariosRepository,
  type UsuarioSessao,
} from '../auth/usuarios.repository';

const cadastro = z.strictObject({
  nome: nomeSchema,
  email: emailSchema,
  senha: senhaNovaSchema,
  perfil: z.enum(['ADMIN', 'OPERADOR']).default('OPERADOR'),
});
const troca = z.strictObject({
  senhaAtual: senhaSchema,
  senhaNova: senhaNovaSchema,
});

@Injectable()
class UsuariosService {
  constructor(private readonly repositorio: UsuariosRepository) {}

  listar(estabelecimentoId: string) {
    return this.repositorio.listar(estabelecimentoId);
  }

  async criar(
    estabelecimentoId: string,
    { senha, ...dados }: z.infer<typeof cadastro>,
  ) {
    return this.repositorio.criar(estabelecimentoId, {
      ...dados,
      senhaHash: await hash(senha, 12),
    });
  }

  async trocarSenha(
    usuario: UsuarioSessao,
    entrada: z.infer<typeof troca>,
  ): Promise<void> {
    const salvo = await this.repositorio.buscarPorEmail(usuario.email);
    if (
      !salvo ||
      salvo.id !== usuario.id ||
      !(await compare(entrada.senhaAtual, salvo.senhaHash))
    ) {
      throw new UnauthorizedException('Senha atual inválida.');
    }
    if (entrada.senhaAtual === entrada.senhaNova) {
      throw new ConflictException('Escolha uma senha diferente da atual.');
    }
    if (
      !(await this.repositorio.trocarSenha(
        usuario.id,
        salvo.senhaHash,
        await hash(entrada.senhaNova, 12),
      ))
    ) {
      throw new ConflictException('A senha foi alterada em outra sessão.');
    }
  }
}

@ApiTags('Usuários')
@ApiBearerAuth()
@Controller('usuarios')
class UsuariosController {
  constructor(private readonly servico: UsuariosService) {}

  @Get('me')
  perfil(@Sessao() usuario: UsuarioSessao) {
    return usuario;
  }

  @Get()
  @SomenteAdmin()
  listar(@Sessao() usuario: UsuarioSessao) {
    return this.servico.listar(usuario.estabelecimentoId);
  }

  @Post()
  @SomenteAdmin()
  @ApiBodyZod(cadastro)
  criar(
    @Sessao() usuario: UsuarioSessao,
    @Body(new ZodPipe(cadastro)) entrada: z.infer<typeof cadastro>,
  ) {
    return this.servico.criar(usuario.estabelecimentoId, entrada);
  }

  @Patch('me/senha')
  @HttpCode(204)
  @PermiteSenhaProvisoria()
  @ApiBodyZod(troca)
  trocarSenha(
    @Sessao() usuario: UsuarioSessao,
    @Body(new ZodPipe(troca)) entrada: z.infer<typeof troca>,
  ) {
    return this.servico.trocarSenha(usuario, entrada);
  }
}

@Module({
  imports: [AuthModule],
  controllers: [UsuariosController],
  providers: [UsuariosService],
})
export class UsuariosModule {}
