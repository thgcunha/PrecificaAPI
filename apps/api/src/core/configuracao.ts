import { Global, Module } from '@nestjs/common';
import { carregarAmbienteLocal, obterUrlBanco } from './prisma/ambiente-banco';

export const CONFIG_API = Symbol('CONFIG_API');

export interface ConfiguracaoApi {
  readonly urlBanco: string;
  readonly jwtSecret: string;
  readonly origemWeb: string;
  readonly swagger: boolean;
}

function carregarConfiguracao(): ConfiguracaoApi {
  carregarAmbienteLocal();
  const urlBanco = obterUrlBanco();
  const jwtSecret = process.env.JWT_SECRET;
  const producao = process.env.NODE_ENV === 'production';
  const origemWeb =
    process.env.WEB_ORIGIN || (producao ? '' : 'http://localhost:5173');

  if (!urlBanco) {
    throw new Error(
      'Configure DATABASE_URL ou as variáveis POSTGRES_* do Docker local.',
    );
  }
  if (!jwtSecret || Buffer.byteLength(jwtSecret, 'utf8') < 32) {
    throw new Error('Configure JWT_SECRET com pelo menos 32 bytes.');
  }
  const origem = URL.parse(origemWeb);
  if (
    !origem ||
    !['http:', 'https:'].includes(origem.protocol) ||
    origem.origin !== origemWeb
  ) {
    throw new Error(
      'Configure WEB_ORIGIN com a origem HTTP ou HTTPS da interface, sem barra final.',
    );
  }

  return {
    urlBanco,
    jwtSecret,
    origemWeb,
    swagger: !producao || process.env.SWAGGER_ENABLED === 'true',
  };
}

@Global()
@Module({
  providers: [{ provide: CONFIG_API, useFactory: carregarConfiguracao }],
  exports: [CONFIG_API],
})
export class ConfiguracaoModule {}
