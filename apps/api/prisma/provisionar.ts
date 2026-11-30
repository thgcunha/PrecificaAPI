import { hash } from 'bcryptjs';
import { z } from 'zod';
import {
  carregarAmbienteLocal,
  obterUrlBanco,
} from '../src/core/prisma/ambiente-banco';
import { criarPrismaClient } from '../src/core/prisma/criar-prisma-client';

const entradaSchema = z.object({
  PROVISION_NOME: z.string().trim().min(1).max(120),
  PROVISION_SLUG: z
    .string()
    .max(120)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/u),
  PROVISION_ADMIN_NOME: z.string().trim().min(1).max(120),
  PROVISION_ADMIN_EMAIL: z
    .string()
    .trim()
    .toLowerCase()
    .max(254)
    .pipe(z.email()),
  PROVISION_ADMIN_PASSWORD: z
    .string()
    .min(12)
    .refine((senha) => Buffer.byteLength(senha, 'utf8') <= 72),
});

async function provisionar(): Promise<void> {
  carregarAmbienteLocal();
  const url = process.env.DIRECT_DATABASE_URL || obterUrlBanco();
  if (!url)
    throw new Error('Configure a conexão PostgreSQL antes de provisionar.');
  const resultado = entradaSchema.safeParse(process.env);
  if (!resultado.success) {
    throw new Error(
      'Confira as configurações: ' +
        resultado.error.issues.map((issue) => issue.path.join('.')).join(', '),
    );
  }

  const entrada = resultado.data;
  const prisma = criarPrismaClient(url);
  try {
    const senhaHash = await hash(entrada.PROVISION_ADMIN_PASSWORD, 12);
    const slug = entrada.PROVISION_SLUG;
    const email = entrada.PROVISION_ADMIN_EMAIL;
    await prisma.$transaction(async (tx) => {
      const estabelecimento = await tx.estabelecimento.findUnique({
        where: { slug },
      });
      const usuario = await tx.usuario.findUnique({ where: { email } });
      if (estabelecimento || usuario) {
        if (
          estabelecimento &&
          usuario?.estabelecimentoId === estabelecimento.id &&
          usuario.perfil === 'ADMIN'
        )
          return;
        throw new Error(
          'O estabelecimento ou e-mail já está em uso. Confira o cadastro existente.',
        );
      }

      const { id: estabelecimentoId } = await tx.estabelecimento.create({
        data: { slug, nome: entrada.PROVISION_NOME },
      });
      await tx.usuario.create({
        data: {
          estabelecimentoId,
          email,
          nome: entrada.PROVISION_ADMIN_NOME,
          senhaHash,
          perfil: 'ADMIN',
        },
      });
      await tx.canalVenda.createMany({
        data: [
          { estabelecimentoId, tipo: 'BALCAO', nome: 'Balcão' },
          { estabelecimentoId, tipo: 'MAQUININHA', nome: 'Maquininha' },
          { estabelecimentoId, tipo: 'IFOOD', nome: 'iFood' },
          { estabelecimentoId, tipo: 'WHATSAPP', nome: 'WhatsApp' },
        ],
      });
    });
    console.log(
      `Acesso administrativo disponível para o catálogo /catalogo/${slug}.`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

void provisionar().catch((erro: unknown) => {
  console.error(erro instanceof Error ? erro.message : 'Falha ao provisionar.');
  process.exitCode = 1;
});
