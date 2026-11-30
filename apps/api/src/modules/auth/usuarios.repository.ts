import { Injectable } from '@nestjs/common';
import { BancoPrisma } from '../../core/prisma/persistencia.module';
import type { Prisma, PerfilUsuario } from '../../generated/prisma/client';

const camposUsuario = {
  id: true,
  estabelecimentoId: true,
  nome: true,
  email: true,
  perfil: true,
} satisfies Prisma.UsuarioSelect;

export type UsuarioSessao = Prisma.UsuarioGetPayload<{
  select: typeof camposUsuario;
}>;

@Injectable()
export class UsuariosRepository {
  constructor(private readonly banco: BancoPrisma) {}

  buscarPorEmail(email: string) {
    return this.banco.client.usuario.findUnique({
      where: { email },
      select: { ...camposUsuario, senhaHash: true },
    });
  }

  async buscarSessao(id: string) {
    const registro = await this.banco.client.usuario.findUnique({
      where: { id },
      select: { ...camposUsuario, senhaHash: true },
    });
    if (!registro) return null;
    const { senhaHash, ...usuario } = registro;
    return { usuario, senhaHash };
  }

  listar(estabelecimentoId: string) {
    return this.banco.client.usuario.findMany({
      where: { estabelecimentoId },
      select: camposUsuario,
      orderBy: [{ nome: 'asc' }, { id: 'asc' }],
    });
  }

  criar(
    estabelecimentoId: string,
    dados: {
      nome: string;
      email: string;
      senhaHash: string;
      perfil: PerfilUsuario;
    },
  ) {
    return this.banco.client.usuario.create({
      data: { estabelecimentoId, ...dados },
      select: camposUsuario,
    });
  }

  async trocarSenha(
    id: string,
    senhaAnteriorHash: string,
    senhaHash: string,
  ): Promise<boolean> {
    const { count } = await this.banco.client.usuario.updateMany({
      where: { id, senhaHash: senhaAnteriorHash },
      data: { senhaHash },
    });
    return count === 1;
  }
}
