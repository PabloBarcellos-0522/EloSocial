import {
  bigint,
  boolean,
  char,
  check,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const usuarios = pgTable(
  "usuarios",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    nome: varchar("nome", { length: 120 }).notNull(),
    email: varchar("email", { length: 254 }).notNull(),
    senhaHash: text("senha_hash").notNull(),
    perfil: text("perfil").notNull(),
    ativo: boolean("ativo").notNull().default(true),
    senhaTemporaria: boolean("senha_temporaria").notNull().default(false),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
    atualizadoEm: timestamp("atualizado_em", { withTimezone: true }).notNull().defaultNow(),
    excluidoEm: timestamp("excluido_em", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("usuarios_email_lower_uq").on(sql`lower(${t.email})`),
    check("usuarios_perfil_ck", sql`${t.perfil} in ('ORGANIZACAO','DOADOR','ADMIN')`),
  ],
);

export const organizacoes = pgTable(
  "organizacoes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    usuarioId: uuid("usuario_id").notNull().references(() => usuarios.id).unique(),
    nome: varchar("nome", { length: 150 }).notNull(),
    documento: varchar("documento", { length: 14 }).notNull(),
    descricao: text("descricao"),
    cidade: varchar("cidade", { length: 80 }).notNull(),
    uf: char("uf", { length: 2 }).notNull(),
    tipoChavePix: text("tipo_chave_pix").notNull(),
    chavePix: varchar("chave_pix", { length: 77 }).notNull(),
    verificada: boolean("verificada").notNull().default(false),
    verificadaEm: timestamp("verificada_em", { withTimezone: true }),
    verificadaPor: uuid("verificada_por").references(() => usuarios.id),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
    atualizadoEm: timestamp("atualizado_em", { withTimezone: true }).notNull().defaultNow(),
    excluidoEm: timestamp("excluido_em", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("organizacoes_documento_ativa_uq").on(t.documento).where(sql`${t.excluidoEm} is null`),
    index("organizacoes_cidade_idx").on(t.cidade),
    check("organizacoes_tipo_pix_ck", sql`${t.tipoChavePix} in ('CPF','CNPJ','EMAIL','TELEFONE','ALEATORIA')`),
  ],
);

export const campanhas = pgTable(
  "campanhas",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizacaoId: uuid("organizacao_id").notNull().references(() => organizacoes.id, { onDelete: "cascade" }),
    slug: varchar("slug", { length: 80 }).notNull().unique(),
    titulo: varchar("titulo", { length: 120 }).notNull(),
    descricao: text("descricao").notNull(),
    categoria: text("categoria").notNull(),
    meta: numeric("meta", { precision: 12, scale: 2 }).notNull(),
    saldoInformado: numeric("saldo_informado", { precision: 12, scale: 2 }).notNull().default("0.00"),
    saldoAtualizadoEm: timestamp("saldo_atualizado_em", { withTimezone: true }),
    status: text("status").notNull().default("RASCUNHO"),
    imagemUrl: text("imagem_url"),
    dataInicio: date("data_inicio").notNull(),
    dataFim: date("data_fim").notNull(),
    motivoSuspensao: text("motivo_suspensao"),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
    atualizadoEm: timestamp("atualizado_em", { withTimezone: true }).notNull().defaultNow(),
    excluidoEm: timestamp("excluido_em", { withTimezone: true }),
  },
  (t) => [
    index("campanhas_org_idx").on(t.organizacaoId),
    index("campanhas_categoria_idx").on(t.categoria),
    index("campanhas_status_criada_idx").on(t.status, t.criadoEm),
    check("campanhas_meta_pos", sql`${t.meta} > 0`),
    check("campanhas_saldo_nao_neg", sql`${t.saldoInformado} >= 0`),
    check("campanhas_categoria_ck", sql`${t.categoria} in ('FOME','SAUDE','CRIANCA','EMERGENCIA','ANIMAIS','OUTRA')`),
    check("campanhas_status_ck", sql`${t.status} in ('RASCUNHO','ATIVA','ENCERRADA','SUSPENSA')`),
  ],
);

export const linksRastreaveis = pgTable(
  "links_rastreaveis",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    campanhaId: uuid("campanha_id").notNull().references(() => campanhas.id, { onDelete: "cascade" }),
    redeSocial: text("rede_social").notNull(),
    codigo: varchar("codigo", { length: 10 }).notNull(),
    totalVisitas: bigint("total_visitas", { mode: "number" }).notNull().default(0),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("links_campanha_rede_uq").on(t.campanhaId, t.redeSocial),
    uniqueIndex("links_campanha_codigo_uq").on(t.campanhaId, t.codigo),
    check("links_rede_ck", sql`${t.redeSocial} in ('INSTAGRAM','WHATSAPP','FACEBOOK','TIKTOK','DIRETO')`),
  ],
);

export const visitasDiarias = pgTable(
  "visitas_diarias",
  {
    linkId: uuid("link_id").notNull().references(() => linksRastreaveis.id, { onDelete: "cascade" }),
    data: date("data").notNull(),
    visitas: integer("visitas").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.linkId, t.data], name: "visitas_diarias_pk" })],
);

export const intencoesDoacao = pgTable(
  "intencoes_doacao",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    linkId: uuid("link_id").notNull().references(() => linksRastreaveis.id, { onDelete: "cascade" }),
    valor: numeric("valor", { precision: 12, scale: 2 }).notNull(),
    txid: varchar("txid", { length: 25 }).notNull().unique(),
    repetida: boolean("repetida").notNull().default(false),
    criadaEm: timestamp("criada_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("intencoes_link_criada_idx").on(t.linkId, t.criadaEm),
    check("intencoes_valor_min", sql`${t.valor} >= 1`),
  ],
);

export const atualizacoes = pgTable(
  "atualizacoes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    campanhaId: uuid("campanha_id").notNull().references(() => campanhas.id, { onDelete: "cascade" }),
    titulo: varchar("titulo", { length: 120 }).notNull(),
    texto: text("texto").notNull(),
    valorRecebido: numeric("valor_recebido", { precision: 12, scale: 2 }),
    fotoUrl: text("foto_url"),
    publicadaEm: timestamp("publicada_em", { withTimezone: true }).notNull().defaultNow(),
    atualizadaEm: timestamp("atualizada_em", { withTimezone: true }).notNull().defaultNow(),
    excluidaEm: timestamp("excluida_em", { withTimezone: true }),
  },
  (t) => [index("atualizacoes_campanha_pub_idx").on(t.campanhaId, t.publicadaEm)],
);

export const pontosDoacao = pgTable(
  "pontos_doacao",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizacaoId: uuid("organizacao_id").notNull().references(() => organizacoes.id, { onDelete: "cascade" }),
    nome: varchar("nome", { length: 120 }).notNull(),
    endereco: varchar("endereco", { length: 200 }).notNull(),
    cidade: varchar("cidade", { length: 80 }).notNull(),
    uf: char("uf", { length: 2 }).notNull(),
    latitude: numeric("latitude", { precision: 9, scale: 6 }).notNull(),
    longitude: numeric("longitude", { precision: 9, scale: 6 }).notNull(),
    itensAceitos: jsonb("itens_aceitos").$type<string[]>().notNull(),
    horario: varchar("horario", { length: 150 }).notNull(),
    atualizadoEm: timestamp("atualizado_em", { withTimezone: true }).notNull().defaultNow(),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
    excluidoEm: timestamp("excluido_em", { withTimezone: true }),
  },
  (t) => [index("pontos_org_idx").on(t.organizacaoId), index("pontos_uf_cidade_idx").on(t.uf, t.cidade)],
);

export const denuncias = pgTable(
  "denuncias",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    campanhaId: uuid("campanha_id").notNull().references(() => campanhas.id, { onDelete: "cascade" }),
    usuarioId: uuid("usuario_id").references(() => usuarios.id, { onDelete: "set null" }),
    motivo: text("motivo").notNull(),
    descricao: text("descricao"),
    status: text("status").notNull().default("ABERTA"),
    criadaEm: timestamp("criada_em", { withTimezone: true }).notNull().defaultNow(),
    analisadaEm: timestamp("analisada_em", { withTimezone: true }),
    analisadaPor: uuid("analisada_por").references(() => usuarios.id),
    observacaoAdmin: text("observacao_admin"),
  },
  (t) => [
    index("denuncias_status_criada_idx").on(t.status, t.criadaEm),
    index("denuncias_campanha_idx").on(t.campanhaId),
    check("denuncias_motivo_ck", sql`${t.motivo} in ('FRAUDE','INFORMACAO_FALSA','CONTEUDO_IMPROPRIO','OUTRO')`),
    check("denuncias_status_ck", sql`${t.status} in ('ABERTA','EM_ANALISE','PROCEDENTE','IMPROCEDENTE')`),
  ],
);

export type UsuarioRow = typeof usuarios.$inferSelect;
export type NovaUsuarioRow = typeof usuarios.$inferInsert;
export type OrganizacaoRow = typeof organizacoes.$inferSelect;
export type NovaOrganizacaoRow = typeof organizacoes.$inferInsert;
export type CampanhaRow = typeof campanhas.$inferSelect;
export type NovaCampanhaRow = typeof campanhas.$inferInsert;
export type LinkRow = typeof linksRastreaveis.$inferSelect;
export type IntencaoRow = typeof intencoesDoacao.$inferSelect;
export type AtualizacaoRow = typeof atualizacoes.$inferSelect;
export type PontoRow = typeof pontosDoacao.$inferSelect;
export type DenunciaRow = typeof denuncias.$inferSelect;
