import {
  Catch,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import { ErroDeDominio, RecursoNaoEncontradoError } from '../../domain/erros';
import { Prisma } from '../../generated/prisma/client';

interface RespostaHttp {
  status(codigo: number): RespostaHttp;
  json(dados: { statusCode: number; codigo: string; message: string }): void;
}

@Catch(ErroDeDominio, Prisma.PrismaClientKnownRequestError)
export class ErrosFilter implements ExceptionFilter {
  catch(
    erro: ErroDeDominio | Prisma.PrismaClientKnownRequestError,
    host: ArgumentsHost,
  ): void {
    const resposta = host.switchToHttp().getResponse<RespostaHttp>();
    if (erro instanceof ErroDeDominio) {
      const statusCode = erro instanceof RecursoNaoEncontradoError ? 404 : 422;
      resposta
        .status(statusCode)
        .json({ statusCode, codigo: erro.name, message: erro.message });
      return;
    }

    const erros: Record<
      string,
      { statusCode: number; codigo: string; message: string }
    > = {
      P2002: {
        statusCode: 409,
        codigo: 'RegistroDuplicado',
        message: 'Já existe um registro com esses dados.',
      },
      P2003: {
        statusCode: 409,
        codigo: 'VinculoInvalido',
        message: 'A operação conflita com os vínculos existentes.',
      },
      P2004: {
        statusCode: 422,
        codigo: 'RestricaoDeDados',
        message: 'Os dados violam uma restrição de cadastro.',
      },
      P2025: {
        statusCode: 404,
        codigo: 'RecursoNaoEncontradoError',
        message: 'Registro não encontrado.',
      },
    };
    const payload = erros[erro.code] ?? {
      statusCode: 500,
      codigo: 'FalhaDePersistencia',
      message: 'Não foi possível concluir a operação.',
    };
    resposta.status(payload.statusCode).json(payload);
  }
}
