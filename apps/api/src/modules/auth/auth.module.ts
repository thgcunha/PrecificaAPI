import {
  Body,
  Controller,
  HttpCode,
  Injectable,
  Module,
  Post,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { ApiTags, ApiTooManyRequestsResponse } from '@nestjs/swagger';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { compare, hash } from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { CONFIG_API, type ConfiguracaoApi } from '../../core/configuracao';
import {
  ApiBodyZod,
  emailSchema,
  senhaSchema,
  ZodPipe,
} from '../../core/http/validacao';
import { AcessoGuard, Publico, versaoDaSessao } from './acesso.guard';
import { UsuariosRepository } from './usuarios.repository';

const loginSchema = z.strictObject({ email: emailSchema, senha: senhaSchema });

@Injectable()
class AuthService {
  private readonly hashVazio = hash(randomBytes(18).toString('hex'), 12);

  constructor(
    private readonly usuarios: UsuariosRepository,
    private readonly jwt: JwtService,
  ) {}

  async autenticar({ email, senha }: z.infer<typeof loginSchema>) {
    const registro = await this.usuarios.buscarPorEmail(email);
    const senhaCorreta = await compare(
      senha,
      registro?.senhaHash ?? (await this.hashVazio),
    );
    if (!registro || !senhaCorreta) {
      throw new UnauthorizedException('E-mail ou senha incorretos');
    }

    const { senhaHash, ...usuario } = registro;
    await this.usuarios.registrarAcesso(usuario.id);
    return {
      accessToken: await this.jwt.signAsync({
        sub: usuario.id,
        versao: versaoDaSessao(senhaHash),
      }),
      tokenType: 'Bearer',
      expiresIn: 3600,
      usuario,
    };
  }
}

@ApiTags('Autenticação')
@Controller('auth')
class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('login')
  @HttpCode(200)
  @Publico()
  @UseGuards(ThrottlerGuard)
  @ApiTooManyRequestsResponse({
    description: 'Limite de tentativas de login atingido.',
  })
  @ApiBodyZod(loginSchema)
  login(@Body(new ZodPipe(loginSchema)) entrada: z.infer<typeof loginSchema>) {
    return this.auth.autenticar(entrada);
  }
}

@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [CONFIG_API],
      useFactory: (configuracao: ConfiguracaoApi) => ({
        secret: configuracao.jwtSecret,
        signOptions: {
          algorithm: 'HS256',
          issuer: 'precifica-api',
          audience: 'precifica-web',
          expiresIn: '1h',
        },
        verifyOptions: {
          algorithms: ['HS256'],
          issuer: 'precifica-api',
          audience: 'precifica-web',
        },
      }),
    }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 8 }]),
  ],
  providers: [
    UsuariosRepository,
    AuthService,
    { provide: APP_GUARD, useClass: AcessoGuard },
  ],
  controllers: [AuthController],
  exports: [UsuariosRepository],
})
export class AuthModule {}
