import { canalParaDominio } from '../domain/canais';
import type { CanalVenda } from '../generated/prisma/client';

export function mapearCanal(canal: CanalVenda) {
  const dados = {
    id: canal.id,
    tipo: canal.tipo,
    nome: canal.nome,
    modelo: canal.modelo,
    comissao: canal.comissao.toFixed(),
    taxaPagamento: canal.taxaPagamento.toFixed(),
    taxaEntrega: canal.taxaEntrega.toFixed(),
    mensalidade: canal.mensalidade?.toFixed() ?? null,
    ativo: canal.ativo,
    ordem: canal.ordem,
  };
  const { percentualMaquininha, percentualCanal } =
    canalParaDominio(dados).calcularTaxas();
  const total = percentualMaquininha.plus(percentualCanal);
  return {
    ...dados,
    taxaTotal: total.toFixed(),
    taxaNaoConfigurada:
      total.isZero() &&
      (canal.tipo === 'MARKETPLACE' || canal.tipo === 'CARDAPIO_DIGITAL'),
  };
}
