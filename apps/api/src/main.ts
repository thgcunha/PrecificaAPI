import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { CONFIG_API, type ConfiguracaoApi } from './core/configuracao';
import { configurarSwagger } from './core/http/swagger';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const configuracao = app.get<ConfiguracaoApi>(CONFIG_API);
  const port = Number(process.env.PORT ?? 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    await app.close();
    throw new Error('PORT deve ser um número inteiro entre 1 e 65535.');
  }

  app.enableCors({ origin: configuracao.origemWeb });
  app.enableShutdownHooks();
  if (configuracao.swagger) configurarSwagger(app);
  await app.listen(port, '0.0.0.0');
}

void bootstrap().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
