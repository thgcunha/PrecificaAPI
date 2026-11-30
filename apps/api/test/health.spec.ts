import { randomBytes } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../src/app.module';
import { CONFIG_API, type ConfiguracaoApi } from '../src/core/configuracao';

describe('GET /health', () => {
  let app: INestApplication | undefined;
  let baseUrl: string;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(CONFIG_API)
      .useValue({
        urlBanco: 'postgresql://127.0.0.1:1/health_test',
        jwtSecret: randomBytes(32).toString('hex'),
        origemWeb: 'http://localhost:5173',
        swagger: false,
      } satisfies ConfiguracaoApi)
      .compile();
    app = module.createNestApplication();
    await app.listen(0, '127.0.0.1');
    baseUrl = await app.getUrl();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('responde HTTP 200 com o status da API', async () => {
    const response = await fetch(`${baseUrl}/health`);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: 'ok' });
  });
});
