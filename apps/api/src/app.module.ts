import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { ConfiguracaoModule } from './core/configuracao';
import { ErrosFilter } from './core/http/erros.filter';
import { PersistenciaModule } from './core/prisma/persistencia.module';
import { HealthController } from './health.controller';
import { AuthModule } from './modules/auth/auth.module';
import { CalculoModule } from './modules/calculo/calculo.module';
import { CanaisModule } from './modules/canais/canais.module';
import { EstabelecimentosModule } from './modules/estabelecimentos/estabelecimentos.module';
import { IngredientesModule } from './modules/ingredientes/ingredientes.module';
import { PublicoModule } from './modules/publico/publico.module';
import { ReceitasModule } from './modules/receitas/receitas.module';
import { RelatoriosModule } from './modules/relatorios/relatorios.module';
import { UsuariosModule } from './modules/usuarios/usuarios.module';

@Module({
  imports: [
    ConfiguracaoModule,
    PersistenciaModule,
    AuthModule,
    UsuariosModule,
    EstabelecimentosModule,
    IngredientesModule,
    ReceitasModule,
    CanaisModule,
    CalculoModule,
    RelatoriosModule,
    PublicoModule,
  ],
  controllers: [HealthController],
  providers: [{ provide: APP_FILTER, useClass: ErrosFilter }],
})
export class AppModule {}
