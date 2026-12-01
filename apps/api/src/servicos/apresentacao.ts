import {
  AMOSTRA_MINIMA,
  dataHojeSaoPaulo,
  mascararChavePix,
  percentual,
  type RedeSocial,
  type AtualizacaoDTO,
  type CampanhaCard,
  type CampanhaDetalhe,
  type CampanhaPainel,
  type CampanhaPublica,
  type LinkRastreavelDTO,
  type OrganizacaoDTO,
  type OrganizacaoPublica,
  type OrganizacaoResumo,
  type PontoDoacaoDTO,
  type UsuarioDTO,
} from "@elosocial/shared";
import { and, desc, eq, isNull } from "drizzle-orm";
import { env } from "../config/env";
import { getDb, t } from "../db/index";
import {
  db,
  type AtualizacaoEntity,
  type CampanhaEntity,
  type LinkEntity,
  type OrganizacaoEntity,
  type PontoEntity,
  type UsuarioEntity,
} from "../store/db";
import type { AtualizacaoRow, CampanhaRow, LinkRow, OrganizacaoRow, PontoRow, UsuarioRow } from "../db/schema";

type UsuarioAny = UsuarioEntity | UsuarioRow;
type OrgAny = OrganizacaoEntity | OrganizacaoRow;
type CampanhaAny = CampanhaEntity | CampanhaRow;
type LinkAny = LinkEntity | LinkRow;
type AtualizacaoAny = AtualizacaoEntity | AtualizacaoRow;
type PontoAny = PontoEntity | PontoRow;

const pg = () => getDb();
const isPg = () => env.hasDatabase;

export function usuarioDTO(usuario: UsuarioAny): UsuarioDTO {
  return {
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    perfil: usuario.perfil as UsuarioDTO["perfil"],
    senhaTemporaria: Boolean((usuario as any).senhaTemporaria),
    criadoEm: asIso(usuario.criadoEm),
  };
}

export function orgResumo(org: OrgAny): OrganizacaoResumo {
  return { id: org.id, nome: org.nome, cidade: org.cidade, uf: org.uf, verificada: org.verificada };
}

export async function orgDTO(org: OrgAny): Promise<OrganizacaoDTO> {
  return {
    ...orgResumo(org),
    descricao: org.descricao,
    documento: org.documento,
    tipoChavePix: org.tipoChavePix as OrganizacaoDTO["tipoChavePix"],
    chavePix: org.chavePix,
    chavePixMascarada: mascararChavePix(org.tipoChavePix as any, org.chavePix),
    verificadaEm: asIsoOrNull(org.verificadaEm),
    criadaEm: asIso(org.criadoEm),
    campanhasAtivas: await contarCampanhasAtivas(org.id),
  };
}

export async function orgPublica(org: OrgAny): Promise<OrganizacaoPublica> {
  return {
    ...orgResumo(org),
    descricao: org.descricao,
    campanhasAtivas: await contarCampanhasAtivas(org.id),
  };
}

export async function orgDaCampanha(campanha: CampanhaAny): Promise<OrgAny | undefined> {
  if (isPg()) {
    const [row] = await pg().select().from(t.organizacoes).where(eq(t.organizacoes.id, campanha.organizacaoId)).limit(1);
    return row ?? undefined;
  }
  return db.organizacoes.find((o) => o.id === campanha.organizacaoId);
}

export function campanhaVisivel(campanha: CampanhaAny): boolean {
  return !campanha.excluidoEm && campanha.status === "ATIVA" && campanha.dataFim >= dataHojeSaoPaulo();
}

export function statusEfetivo(campanha: CampanhaAny): CampanhaAny["status"] {
  if (campanha.status === "ATIVA" && campanha.dataFim < dataHojeSaoPaulo()) return "ENCERRADA" as any;
  return campanha.status;
}

export async function linkDTO(link: LinkAny): Promise<LinkRastreavelDTO> {
  const base = env.PUBLIC_APP_URL.replace(/\/$/, "");
  let slug = "";
  if (isPg()) {
    const [c] = await pg().select({ slug: t.campanhas.slug }).from(t.campanhas).where(eq(t.campanhas.id, link.campanhaId)).limit(1);
    slug = c?.slug ?? "";
  } else {
    slug = db.campanhas.find((c) => c.id === link.campanhaId)?.slug ?? "";
  }
  const sufixo = link.codigo === "dir" ? "" : `?src=${link.codigo}`;
  return {
    id: link.id,
    redeSocial: link.redeSocial as RedeSocial,
    codigo: link.codigo,
    rotulo: String((link as any).rotulo ?? "") || String(link.redeSocial),
    url: `${base}/c/${slug}${sufixo}`,
    totalVisitas: Number(link.totalVisitas ?? 0),
  };
}

export async function linksDaCampanha(campanhaId: string): Promise<LinkRastreavelDTO[]> {
  const links = isPg()
    ? await pg().select().from(t.linksRastreaveis).where(eq(t.linksRastreaveis.campanhaId, campanhaId))
    : db.links.filter((l) => l.campanhaId === campanhaId);
  return Promise.all(links.map(linkDTO));
}

export async function campanhaCard(campanha: CampanhaAny): Promise<CampanhaCard | null> {
  const org = await orgDaCampanha(campanha);
  if (!org) return null;
  return {
    id: campanha.id,
    slug: campanha.slug,
    titulo: campanha.titulo,
    descricao: campanha.descricao,
    categoria: campanha.categoria as CampanhaCard["categoria"],
    meta: String(campanha.meta),
    saldoInformado: String(campanha.saldoInformado),
    percentual: percentual(String(campanha.saldoInformado), String(campanha.meta)),
    imagemUrl: campanha.imagemUrl ?? null,
    status: statusEfetivo(campanha) as CampanhaCard["status"],
    dataFim: String(campanha.dataFim),
    criadoEm: asIso(campanha.criadoEm),
    organizacao: orgResumo(org),
  };
}

export function atualizacaoDTO(atualizacao: AtualizacaoAny): AtualizacaoDTO {
  return {
    id: atualizacao.id,
    campanhaId: atualizacao.campanhaId,
    titulo: atualizacao.titulo,
    texto: atualizacao.texto,
    valorRecebido: atualizacao.valorRecebido == null ? null : String(atualizacao.valorRecebido),
    fotoUrl: atualizacao.fotoUrl ?? null,
    publicadaEm: asIso(atualizacao.publicadaEm),
  };
}

export async function atualizacoesDaCampanha(campanhaId: string): Promise<AtualizacaoDTO[]> {
  if (isPg()) {
    const rows = await pg()
      .select()
      .from(t.atualizacoes)
      .where(and(eq(t.atualizacoes.campanhaId, campanhaId), isNull(t.atualizacoes.excluidaEm)))
      .orderBy(desc(t.atualizacoes.publicadaEm));
    return rows.map(atualizacaoDTO);
  }
  return db.atualizacoes
    .filter((a) => a.campanhaId === campanhaId)
    .sort((a, b) => b.publicadaEm.localeCompare(a.publicadaEm))
    .map(atualizacaoDTO);
}

export async function campanhaPublica(campanha: CampanhaAny): Promise<CampanhaPublica | null> {
  const base = await campanhaCard(campanha);
  if (!base) return null;
  return {
    ...base,
    saldoAtualizadoEm: asIsoOrNull(campanha.saldoAtualizadoEm),
    dataInicio: String(campanha.dataInicio),
    motivoSuspensao: (campanha as any).motivoSuspensao ?? null,
    atualizacoes: await atualizacoesDaCampanha(campanha.id),
  };
}

export async function campanhaPainel(campanha: CampanhaAny): Promise<CampanhaPainel | null> {
  const base = await campanhaCard(campanha);
  if (!base) return null;
  return {
    ...base,
    saldoAtualizadoEm: asIsoOrNull(campanha.saldoAtualizadoEm),
    dataInicio: String(campanha.dataInicio),
    motivoSuspensao: campanha.motivoSuspensao ?? null,
    links: await linksDaCampanha(campanha.id),
  };
}

export async function campanhaDetalhe(campanha: CampanhaAny): Promise<CampanhaDetalhe | null> {
  const painel = await campanhaPainel(campanha);
  if (!painel) return null;
  return { ...painel, atualizacoes: await atualizacoesDaCampanha(campanha.id) };
}

export async function pontoDTO(ponto: PontoAny): Promise<PontoDoacaoDTO | null> {
  const org = isPg()
    ? (await pg().select().from(t.organizacoes).where(eq(t.organizacoes.id, ponto.organizacaoId)).limit(1))[0]
    : db.organizacoes.find((o) => o.id === ponto.organizacaoId);
  if (!org) return null;
  let campanhaSlug: string | null = null;
  if (isPg()) {
    const [camp] = await pg()
      .select({ slug: t.campanhas.slug })
      .from(t.campanhas)
      .where(and(eq(t.campanhas.organizacaoId, org.id), eq(t.campanhas.status, "ATIVA"), isNull(t.campanhas.excluidoEm)))
      .limit(1);
    campanhaSlug = camp?.slug ?? null;
  } else {
    campanhaSlug = db.campanhas.find((c) => c.organizacaoId === org.id && c.status === "ATIVA" && !c.excluidoEm)?.slug ?? null;
  }
  return {
    id: ponto.id,
    organizacaoId: org.id,
    organizacao: orgResumo(org),
    nome: ponto.nome,
    endereco: ponto.endereco,
    cidade: ponto.cidade,
    uf: ponto.uf,
    latitude: Number(ponto.latitude),
    longitude: Number(ponto.longitude),
    itensAceitos: (ponto.itensAceitos as any[]) ?? [],
    horario: ponto.horario,
    atualizadoEm: asIso(ponto.atualizadoEm),
    campanhaSlug,
  };
}

export function destaqueDeRedes(
  porRede: Array<{ redeSocial: RedeSocial; visitas: number; cliques: number; taxa: number | null }>,
): { rede: RedeSocial; texto: string } | null {
  const elegiveis = porRede.filter((r) => r.visitas >= AMOSTRA_MINIMA && r.taxa !== null);
  if (elegiveis.length < 2) return null;
  const maisVisitas = [...elegiveis].sort((a, b) => b.visitas - a.visitas)[0];
  const maiorTaxa = [...elegiveis].sort((a, b) => (b.taxa ?? 0) - (a.taxa ?? 0))[0];
  if (maisVisitas.redeSocial === maiorTaxa.redeSocial) {
    return { rede: maiorTaxa.redeSocial, texto: `${nomeRede(maiorTaxa.redeSocial)} lidera em visitas e em taxa de interesse.` };
  }
  const razao = maiorTaxa.taxa && maisVisitas.taxa ? (maiorTaxa.taxa / Math.max(maisVisitas.taxa, 0.01)).toFixed(1) : null;
  return {
    rede: maiorTaxa.redeSocial,
    texto: razao
      ? `${nomeRede(maisVisitas.redeSocial)} traz mais visitas, mas ${nomeRede(maiorTaxa.redeSocial)} converte ${razao.replace(".", ",")}× melhor.`
      : `${nomeRede(maiorTaxa.redeSocial)} tem a maior taxa de interesse.`,
  };
}

function nomeRede(rede: RedeSocial): string {
  const nomes: Record<string, string> = {
    INSTAGRAM: "O Instagram", WHATSAPP: "O WhatsApp", FACEBOOK: "O Facebook", TIKTOK: "O TikTok", DIRETO: "O acesso direto",
  };
  return nomes[rede] ?? rede;
}

async function contarCampanhasAtivas(orgId: string): Promise<number> {
  if (isPg()) {
    const [row] = await pg()
      .select({ count: sqlCount() })
      .from(t.campanhas)
      .where(and(eq(t.campanhas.organizacaoId, orgId), eq(t.campanhas.status, "ATIVA"), isNull(t.campanhas.excluidoEm)));
    return Number(row?.count ?? 0);
  }
  return db.campanhas.filter((c) => c.organizacaoId === orgId && c.status === "ATIVA" && !c.excluidoEm).length;
}

function sqlCount() {
  const { sql } = require("drizzle-orm");
  return sql<number>`count(*)::int`;
}

function asIso(v: unknown): string {
  if (v instanceof Date) return v.toISOString();
  return String(v ?? "");
}
function asIsoOrNull(v: unknown): string | null {
  if (v == null) return null;
  if (v instanceof Date) return v.toISOString();
  return String(v);
}
