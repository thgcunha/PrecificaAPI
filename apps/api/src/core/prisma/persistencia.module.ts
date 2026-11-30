import {
  Global,
  Inject,
  Injectable,
  Module,
  type OnModuleDestroy,
} from '@nestjs/common';
import { IngredientesPrismaRepository } from '../../persistencia/ingredientes.prisma';
import { ReceitasPrismaRepository } from '../../persistencia/receitas.prisma';
import { RelatoriosPrismaRepository } from '../../persistencia/relatorios.prisma';
import { CONFIG_API, type ConfiguracaoApi } from '../configuracao';
import { criarPrismaClient } from './criar-prisma-client';

@Injectable()
export class BancoPrisma implements OnModuleDestroy {
  readonly client;

  constructor(@Inject(CONFIG_API) configuracao: ConfiguracaoApi) {
    this.client = criarPrismaClient(configuracao.urlBanco);
  }

  async onModuleDestroy(): Promise<void> {
    await this.client.$disconnect();
  }
}

@Global()
@Module({
  providers: [
    BancoPrisma,
    {
      provide: IngredientesPrismaRepository,
      inject: [BancoPrisma],
      useFactory: (banco: BancoPrisma) =>
        new IngredientesPrismaRepository(banco.client),
    },
    {
      provide: ReceitasPrismaRepository,
      inject: [BancoPrisma],
      useFactory: (banco: BancoPrisma) =>
        new ReceitasPrismaRepository(banco.client),
    },
    {
      provide: RelatoriosPrismaRepository,
      inject: [BancoPrisma],
      useFactory: (banco: BancoPrisma) =>
        new RelatoriosPrismaRepository(banco.client),
    },
  ],
  exports: [
    BancoPrisma,
    IngredientesPrismaRepository,
    ReceitasPrismaRepository,
    RelatoriosPrismaRepository,
  ],
})
export class PersistenciaModule {}
