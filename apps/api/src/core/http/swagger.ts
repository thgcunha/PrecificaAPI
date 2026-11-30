import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export function configurarSwagger(app: INestApplication): void {
  const opcoes = new DocumentBuilder()
    .setTitle('PrecificaAPI')
    .setDescription(
      'API de precificação de salgados. Valores monetários e percentuais são strings decimais.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  SwaggerModule.setup(
    'docs',
    app,
    () => SwaggerModule.createDocument(app, opcoes),
    {
      jsonDocumentUrl: '/docs-json',
      swaggerOptions: { persistAuthorization: false },
    },
  );
}
