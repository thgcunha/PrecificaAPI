BEGIN;
ALTER TABLE "Usuario" ADD COLUMN "ultimoAcessoEm" TIMESTAMPTZ(3);
CREATE TABLE "RegistroPrecoSalvo" (
  "id" BIGSERIAL NOT NULL,
  "estabelecimentoId" UUID NOT NULL,
  "registradoEm" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RegistroPrecoSalvo_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "RegistroPrecoSalvo_estabelecimentoId_fkey"
    FOREIGN KEY ("estabelecimentoId") REFERENCES "Estabelecimento"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "RegistroPrecoSalvo_estabelecimentoId_registradoEm_idx"
  ON "RegistroPrecoSalvo"("estabelecimentoId", "registradoEm");
COMMIT;
