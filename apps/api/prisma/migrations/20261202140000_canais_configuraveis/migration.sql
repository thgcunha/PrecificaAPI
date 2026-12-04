BEGIN;

ALTER TABLE "CanalVenda" DROP CONSTRAINT "CanalVenda_taxas_check";
ALTER TABLE "CanalVenda" ALTER COLUMN "tipo" TYPE VARCHAR(40) USING "tipo"::text;
ALTER TABLE "CanalVenda" RENAME COLUMN "tipo" TO "modelo";
ALTER TABLE "CanalVenda" ALTER COLUMN "modelo" DROP NOT NULL;
ALTER INDEX "CanalVenda_estabelecimentoId_tipo_key" RENAME TO "CanalVenda_estabelecimentoId_modelo_key";
DROP TYPE "TipoCanalVenda";
CREATE TYPE "TipoCanalVenda" AS ENUM ('PRESENCIAL', 'MARKETPLACE', 'CARDAPIO_DIGITAL', 'ENTREGA_PROPRIA', 'PERSONALIZADO');

ALTER TABLE "CanalVenda" RENAME COLUMN "percentualMaquininha" TO "taxaPagamento";
ALTER TABLE "CanalVenda" RENAME COLUMN "percentualCanal" TO "comissao";
ALTER TABLE "CanalVenda"
  ADD COLUMN "tipo" "TipoCanalVenda" NOT NULL DEFAULT 'PRESENCIAL',
  ADD COLUMN "taxaEntrega" DECIMAL(8, 6) NOT NULL DEFAULT 0,
  ADD COLUMN "mensalidade" DECIMAL(18, 6),
  ADD COLUMN "ativo" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "ordem" INTEGER NOT NULL DEFAULT 0;

UPDATE "CanalVenda" SET "tipo" = 'MARKETPLACE' WHERE "modelo" = 'IFOOD';
UPDATE "CanalVenda" SET "taxaPagamento" = "comissao", "comissao" = 0 WHERE "modelo" = 'WHATSAPP';
UPDATE "CanalVenda" SET "ordem" = CASE "modelo"
  WHEN 'BALCAO' THEN 0 WHEN 'MAQUININHA' THEN 10 WHEN 'IFOOD' THEN 20 ELSE 30 END;
ALTER TABLE "CanalVenda" ALTER COLUMN "tipo" DROP DEFAULT;
ALTER TABLE "CanalVenda" ADD CONSTRAINT "CanalVenda_taxas_check" CHECK (
  "comissao" >= 0 AND "taxaPagamento" >= 0 AND "taxaEntrega" >= 0
  AND "comissao" + "taxaPagamento" + "taxaEntrega" < 100
  AND ("mensalidade" IS NULL OR ("mensalidade" >= 0 AND "mensalidade" < 'Infinity'::numeric))
);

ALTER TABLE "Estabelecimento" ALTER COLUMN "id" SET DEFAULT gen_random_uuid();
ALTER TABLE "Estabelecimento" ADD COLUMN "canalPadraoId" UUID, ADD COLUMN "canalCatalogoId" UUID;
ALTER TABLE "Estabelecimento"
  ADD CONSTRAINT "Estabelecimento_canal_padrao_fkey"
    FOREIGN KEY ("id", "canalPadraoId") REFERENCES "CanalVenda"("estabelecimentoId", "id") ON DELETE NO ACTION ON UPDATE NO ACTION,
  ADD CONSTRAINT "Estabelecimento_canal_catalogo_fkey"
    FOREIGN KEY ("id", "canalCatalogoId") REFERENCES "CanalVenda"("estabelecimentoId", "id") ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE "Ingrediente" ADD COLUMN "atualizadoEm" TIMESTAMPTZ(3);

COMMIT;
