CREATE TABLE IF NOT EXISTS "usuarios" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "nome" varchar(120) NOT NULL,
  "email" varchar(254) NOT NULL,
  "senha_hash" text NOT NULL,
  "perfil" text NOT NULL,
  "ativo" boolean NOT NULL DEFAULT true,
  "senha_temporaria" boolean NOT NULL DEFAULT false,
  "criado_em" timestamptz NOT NULL DEFAULT now(),
  "atualizado_em" timestamptz NOT NULL DEFAULT now(),
  "excluido_em" timestamptz,
  CONSTRAINT "usuarios_perfil_ck" CHECK ("perfil" in ('ORGANIZACAO','DOADOR','ADMIN'))
);
CREATE UNIQUE INDEX IF NOT EXISTS "usuarios_email_lower_uq" ON "usuarios" (lower("email"));

CREATE TABLE IF NOT EXISTS "organizacoes" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "usuario_id" uuid NOT NULL REFERENCES "usuarios"("id") UNIQUE,
  "nome" varchar(150) NOT NULL,
  "documento" varchar(14) NOT NULL,
  "descricao" text,
  "cidade" varchar(80) NOT NULL,
  "uf" char(2) NOT NULL,
  "tipo_chave_pix" text NOT NULL,
  "chave_pix" varchar(77) NOT NULL,
  "verificada" boolean NOT NULL DEFAULT false,
  "verificada_em" timestamptz,
  "verificada_por" uuid REFERENCES "usuarios"("id"),
  "criado_em" timestamptz NOT NULL DEFAULT now(),
  "atualizado_em" timestamptz NOT NULL DEFAULT now(),
  "excluido_em" timestamptz,
  CONSTRAINT "organizacoes_tipo_pix_ck" CHECK ("tipo_chave_pix" in ('CPF','CNPJ','EMAIL','TELEFONE','ALEATORIA'))
);
CREATE UNIQUE INDEX IF NOT EXISTS "organizacoes_documento_ativa_uq" ON "organizacoes" ("documento") WHERE "excluido_em" IS NULL;
CREATE INDEX IF NOT EXISTS "organizacoes_cidade_idx" ON "organizacoes" ("cidade");

CREATE TABLE IF NOT EXISTS "campanhas" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "organizacao_id" uuid NOT NULL REFERENCES "organizacoes"("id") ON DELETE CASCADE,
  "slug" varchar(80) NOT NULL UNIQUE,
  "titulo" varchar(120) NOT NULL,
  "descricao" text NOT NULL,
  "categoria" text NOT NULL,
  "meta" numeric(12,2) NOT NULL,
  "saldo_informado" numeric(12,2) NOT NULL DEFAULT '0.00',
  "saldo_atualizado_em" timestamptz,
  "status" text NOT NULL DEFAULT 'RASCUNHO',
  "imagem_url" text,
  "data_inicio" date NOT NULL,
  "data_fim" date NOT NULL,
  "motivo_suspensao" text,
  "criado_em" timestamptz NOT NULL DEFAULT now(),
  "atualizado_em" timestamptz NOT NULL DEFAULT now(),
  "excluido_em" timestamptz,
  CONSTRAINT "campanhas_meta_pos" CHECK ("meta" > 0),
  CONSTRAINT "campanhas_saldo_nao_neg" CHECK ("saldo_informado" >= 0),
  CONSTRAINT "campanhas_categoria_ck" CHECK ("categoria" in ('FOME','SAUDE','CRIANCA','EMERGENCIA','ANIMAIS','OUTRA')),
  CONSTRAINT "campanhas_status_ck" CHECK ("status" in ('RASCUNHO','ATIVA','ENCERRADA','SUSPENSA'))
);
CREATE INDEX IF NOT EXISTS "campanhas_org_idx" ON "campanhas" ("organizacao_id");
CREATE INDEX IF NOT EXISTS "campanhas_categoria_idx" ON "campanhas" ("categoria");
CREATE INDEX IF NOT EXISTS "campanhas_status_criada_idx" ON "campanhas" ("status", "criado_em");

CREATE TABLE IF NOT EXISTS "links_rastreaveis" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "campanha_id" uuid NOT NULL REFERENCES "campanhas"("id") ON DELETE CASCADE,
  "rede_social" text NOT NULL,
  "codigo" varchar(10) NOT NULL,
  "total_visitas" bigint NOT NULL DEFAULT 0,
  "criado_em" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "links_rede_ck" CHECK ("rede_social" in ('INSTAGRAM','WHATSAPP','FACEBOOK','TIKTOK','DIRETO'))
);
CREATE UNIQUE INDEX IF NOT EXISTS "links_campanha_rede_uq" ON "links_rastreaveis" ("campanha_id", "rede_social");
CREATE UNIQUE INDEX IF NOT EXISTS "links_campanha_codigo_uq" ON "links_rastreaveis" ("campanha_id", "codigo");

CREATE TABLE IF NOT EXISTS "visitas_diarias" (
  "link_id" uuid NOT NULL REFERENCES "links_rastreaveis"("id") ON DELETE CASCADE,
  "data" date NOT NULL,
  "visitas" integer NOT NULL DEFAULT 0,
  CONSTRAINT "visitas_diarias_pk" PRIMARY KEY ("link_id", "data")
);

CREATE TABLE IF NOT EXISTS "intencoes_doacao" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "link_id" uuid NOT NULL REFERENCES "links_rastreaveis"("id") ON DELETE CASCADE,
  "valor" numeric(12,2) NOT NULL,
  "txid" varchar(25) NOT NULL UNIQUE,
  "repetida" boolean NOT NULL DEFAULT false,
  "criada_em" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "intencoes_valor_min" CHECK ("valor" >= 1)
);
CREATE INDEX IF NOT EXISTS "intencoes_link_criada_idx" ON "intencoes_doacao" ("link_id", "criada_em");

CREATE TABLE IF NOT EXISTS "atualizacoes" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "campanha_id" uuid NOT NULL REFERENCES "campanhas"("id") ON DELETE CASCADE,
  "titulo" varchar(120) NOT NULL,
  "texto" text NOT NULL,
  "valor_recebido" numeric(12,2),
  "foto_url" text,
  "publicada_em" timestamptz NOT NULL DEFAULT now(),
  "atualizada_em" timestamptz NOT NULL DEFAULT now(),
  "excluida_em" timestamptz
);
CREATE INDEX IF NOT EXISTS "atualizacoes_campanha_pub_idx" ON "atualizacoes" ("campanha_id", "publicada_em");

CREATE TABLE IF NOT EXISTS "pontos_doacao" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "organizacao_id" uuid NOT NULL REFERENCES "organizacoes"("id") ON DELETE CASCADE,
  "nome" varchar(120) NOT NULL,
  "endereco" varchar(200) NOT NULL,
  "cidade" varchar(80) NOT NULL,
  "uf" char(2) NOT NULL,
  "latitude" numeric(9,6) NOT NULL,
  "longitude" numeric(9,6) NOT NULL,
  "itens_aceitos" jsonb NOT NULL,
  "horario" varchar(150) NOT NULL,
  "atualizado_em" timestamptz NOT NULL DEFAULT now(),
  "criado_em" timestamptz NOT NULL DEFAULT now(),
  "excluido_em" timestamptz
);
CREATE INDEX IF NOT EXISTS "pontos_org_idx" ON "pontos_doacao" ("organizacao_id");
CREATE INDEX IF NOT EXISTS "pontos_uf_cidade_idx" ON "pontos_doacao" ("uf", "cidade");

CREATE TABLE IF NOT EXISTS "denuncias" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "campanha_id" uuid NOT NULL REFERENCES "campanhas"("id") ON DELETE CASCADE,
  "usuario_id" uuid REFERENCES "usuarios"("id") ON DELETE SET NULL,
  "motivo" text NOT NULL,
  "descricao" text,
  "status" text NOT NULL DEFAULT 'ABERTA',
  "criada_em" timestamptz NOT NULL DEFAULT now(),
  "analisada_em" timestamptz,
  "analisada_por" uuid REFERENCES "usuarios"("id"),
  "observacao_admin" text,
  CONSTRAINT "denuncias_motivo_ck" CHECK ("motivo" in ('FRAUDE','INFORMACAO_FALSA','CONTEUDO_IMPROPRIO','OUTRO')),
  CONSTRAINT "denuncias_status_ck" CHECK ("status" in ('ABERTA','EM_ANALISE','PROCEDENTE','IMPROCEDENTE'))
);
CREATE INDEX IF NOT EXISTS "denuncias_status_criada_idx" ON "denuncias" ("status", "criada_em");
CREATE INDEX IF NOT EXISTS "denuncias_campanha_idx" ON "denuncias" ("campanha_id");
