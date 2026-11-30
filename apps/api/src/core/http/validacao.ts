import {
  applyDecorators,
  BadRequestException,
  type PipeTransform,
} from '@nestjs/common';
import { ApiBody, ApiQuery } from '@nestjs/swagger';
import { z } from 'zod';
import { decimal } from '../../domain/decimal';

export class ZodPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: z.ZodType<T>) {}

  transform(valor: unknown): T {
    const resultado = this.schema.safeParse(valor);
    if (!resultado.success) {
      throw new BadRequestException({
        statusCode: 400,
        message: 'Dados inválidos.',
        detalhes: resultado.error.issues.map((item) => ({
          campo: item.path.map(String).join('.'),
          mensagem: item.message,
        })),
      });
    }
    return resultado.data;
  }
}

export function ApiBodyZod(schema: z.ZodType) {
  const json = z.toJSONSchema(schema, { io: 'input', target: 'openapi-3.0' });
  return ApiBody({ schema: json } as Parameters<typeof ApiBody>[0]);
}

export function ApiPaginacao() {
  return applyDecorators(
    ApiQuery({ name: 'pagina', required: false, type: Number, example: 1 }),
    ApiQuery({ name: 'tamanho', required: false, type: Number, example: 20 }),
    ApiQuery({ name: 'busca', required: false, type: String }),
  );
}

export const idSchema = z.uuid({ error: 'Use um identificador UUID válido.' });
export const nomeSchema = z.string().trim().min(1).max(120);
export const unidadeSchema = z.enum(['g', 'kg', 'ml', 'l', 'un']);
export const tipoCanalSchema = z.enum([
  'BALCAO',
  'MAQUININHA',
  'IFOOD',
  'WHATSAPP',
]);
export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .pipe(z.email());
export const senhaSchema = z
  .string()
  .min(1)
  .max(72)
  .refine((senha) => Buffer.byteLength(senha, 'utf8') <= 72, {
    error: 'A senha pode ter até 72 bytes.',
  });
export const senhaNovaSchema = senhaSchema.min(12);

const valorAteSeisCasas = /^(?:0|[1-9][0-9]{0,11})(?:\.[0-9]{1,6})?$/u;
export const valorSchema = z.string().trim().regex(valorAteSeisCasas);
export const valorPositivoSchema = valorSchema.refine(
  (valor) => valorAteSeisCasas.test(valor) && /[1-9]/u.test(valor),
  { error: 'Informe um valor maior que zero.' },
);

const percentualPadrao = /^(?:0|[1-9][0-9]?)(?:\.[0-9]{1,6})?$/u;
export const percentualSchema = z.string().trim().regex(percentualPadrao);
export const fatorCorrecaoSchema = valorSchema.refine(
  (valor) =>
    valorAteSeisCasas.test(valor) &&
    decimal(valor, 'Fator de correção').gte('1'),
  { error: 'Informe um fator maior ou igual a 1.' },
);
export const precoPraticadoSchema = z
  .string()
  .trim()
  .regex(/^(?:0|[1-9][0-9]{0,15})(?:\.[0-9]{1,2})?$/u)
  .refine((valor) => /[1-9]/u.test(valor), {
    error: 'Informe um preço maior que zero.',
  });

const inteiroPositivo = z
  .string()
  .regex(/^[1-9][0-9]{0,9}$/u)
  .transform(Number);
export const paginacaoSchema = z.strictObject({
  pagina: inteiroPositivo.pipe(z.number().min(1).max(2_147_483_647)).default(1),
  tamanho: inteiroPositivo.pipe(z.number().min(1).max(100)).default(20),
  busca: z.string().trim().max(120).optional(),
});
