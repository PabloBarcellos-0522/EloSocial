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
import { env } from "../config/env";
import {
  db,
  type AtualizacaoEntity,
  type CampanhaEntity,
  type LinkEntity,
  type OrganizacaoEntity,
  type PontoEntity,
  type UsuarioEntity,
} from "../store/db";

export function usuarioDTO(usuario: UsuarioEntity): UsuarioDTO {
  return {
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    perfil: usuario.perfil,
    criadoEm: usuario.criadoEm,
  };
}

export function orgResumo(org: OrganizacaoEntity): OrganizacaoResumo {
  return { id: org.id, nome: org.nome, cidade: org.cidade, uf: org.uf, verificada: org.verificada };
}

export function orgDTO(org: OrganizacaoEntity): OrganizacaoDTO {
  return {
    ...orgResumo(org),
    descricao: org.descricao,
    documento: org.documento,
    tipoChavePix: org.tipoChavePix,
    chavePix: org.chavePix,
    chavePixMascarada: mascarar(org),
    verificadaEm: org.verificadaEm,
    criadaEm: org.criadoEm,
    campanhasAtivas: db.campanhas.filter((c) => c.organizacaoId === org.id && c.status === "ATIVA").length,
  };
}

export function orgPublica(org: OrganizacaoEntity): OrganizacaoPublica {
  return {
    ...orgResumo(org),
    descricao: org.descricao,
    campanhasAtivas: db.campanhas.filter((c) => c.organizacaoId === org.id && c.status === "ATIVA" && !c.excluidoEm).length,
  };
}

function mascarar(org: OrganizacaoEntity): string {
  return mascararChavePix(org.tipoChavePix, org.chavePix);
}

export function orgDaCampanha(campanha: CampanhaEntity): OrganizacaoEntity | undefined {
  return db.organizacoes.find((o) => o.id === campanha.organizacaoId);
}

export function campanhaVisivel(campanha: CampanhaEntity): boolean {
  return (
    !campanha.excluidoEm &&
    campanha.status === "ATIVA" &&
    campanha.dataFim >= dataHojeSaoPaulo()
  );
}

export function statusEfetivo(campanha: CampanhaEntity): CampanhaEntity["status"] {
  if (campanha.status === "ATIVA" && campanha.dataFim < dataHojeSaoPaulo()) return "ENCERRADA";
  return campanha.status;
}

export function linkDTO(link: LinkEntity): LinkRastreavelDTO {
  const base = env.PUBLIC_APP_URL.replace(/\/$/, "");
  const campanha = db.campanhas.find((c) => c.id === link.campanhaId);
  const sufixo = link.codigo === "dir" ? "" : `?src=${link.codigo}`;
  return {
    id: link.id,
    redeSocial: link.redeSocial,
    codigo: link.codigo,
    url: `${base}/c/${campanha?.slug ?? ""}${sufixo}`,
    totalVisitas: link.totalVisitas,
  };
}

export function linksDaCampanha(campanhaId: string): LinkRastreavelDTO[] {
  return db.links.filter((l) => l.campanhaId === campanhaId).map(linkDTO);
}

export function campanhaCard(campanha: CampanhaEntity): CampanhaCard | null {
  const org = orgDaCampanha(campanha);
  if (!org) return null;
  return {
    id: campanha.id,
    slug: campanha.slug,
    titulo: campanha.titulo,
    descricao: campanha.descricao,
    categoria: campanha.categoria,
    meta: campanha.meta,
    saldoInformado: campanha.saldoInformado,
    percentual: percentual(campanha.saldoInformado, campanha.meta),
    imagemUrl: campanha.imagemUrl,
    status: statusEfetivo(campanha),
    dataFim: campanha.dataFim,
    criadoEm: campanha.criadoEm,
    organizacao: orgResumo(org),
  };
}

export function atualizacaoDTO(atualizacao: AtualizacaoEntity): AtualizacaoDTO {
  return {
    id: atualizacao.id,
    campanhaId: atualizacao.campanhaId,
    titulo: atualizacao.titulo,
    texto: atualizacao.texto,
    valorRecebido: atualizacao.valorRecebido,
    fotoUrl: atualizacao.fotoUrl,
    publicadaEm: atualizacao.publicadaEm,
  };
}

export function atualizacoesDaCampanha(campanhaId: string): AtualizacaoDTO[] {
  return db.atualizacoes
    .filter((a) => a.campanhaId === campanhaId)
    .sort((a, b) => b.publicadaEm.localeCompare(a.publicadaEm))
    .map(atualizacaoDTO);
}

export function campanhaPublica(campanha: CampanhaEntity): CampanhaPublica | null {
  const base = campanhaCard(campanha);
  if (!base) return null;
  return {
    ...base,
    saldoAtualizadoEm: campanha.saldoAtualizadoEm,
    dataInicio: campanha.dataInicio,
    atualizacoes: atualizacoesDaCampanha(campanha.id),
  };
}

export function campanhaPainel(campanha: CampanhaEntity): CampanhaPainel | null {
  const base = campanhaCard(campanha);
  if (!base) return null;
  return {
    ...base,
    saldoAtualizadoEm: campanha.saldoAtualizadoEm,
    dataInicio: campanha.dataInicio,
    motivoSuspensao: campanha.motivoSuspensao,
    links: linksDaCampanha(campanha.id),
  };
}

export function campanhaDetalhe(campanha: CampanhaEntity): CampanhaDetalhe | null {
  const painel = campanhaPainel(campanha);
  if (!painel) return null;
  return { ...painel, atualizacoes: atualizacoesDaCampanha(campanha.id) };
}

export function pontoDTO(ponto: PontoEntity): PontoDoacaoDTO | null {
  const org = db.organizacoes.find((o) => o.id === ponto.organizacaoId);
  if (!org) return null;
  const campanha = db.campanhas.find(
    (c) => c.organizacaoId === org.id && c.status === "ATIVA" && !c.excluidoEm,
  );
  return {
    id: ponto.id,
    organizacaoId: org.id,
    organizacao: orgResumo(org),
    nome: ponto.nome,
    endereco: ponto.endereco,
    cidade: ponto.cidade,
    uf: ponto.uf,
    latitude: ponto.latitude,
    longitude: ponto.longitude,
    itensAceitos: ponto.itensAceitos,
    horario: ponto.horario,
    atualizadoEm: ponto.atualizadoEm,
    campanhaSlug: campanha?.slug ?? null,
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
    return {
      rede: maiorTaxa.redeSocial,
      texto: `${nomeRede(maiorTaxa.redeSocial)} lidera em visitas e em taxa de interesse.`,
    };
  }
  const razao =
    maiorTaxa.taxa && maisVisitas.taxa ? (maiorTaxa.taxa / Math.max(maisVisitas.taxa, 0.01)).toFixed(1) : null;
  return {
    rede: maiorTaxa.redeSocial,
    texto: razao
      ? `${nomeRede(maisVisitas.redeSocial)} traz mais visitas, mas ${nomeRede(maiorTaxa.redeSocial)} converte ${razao.replace(".", ",")}× melhor.`
      : `${nomeRede(maiorTaxa.redeSocial)} tem a maior taxa de interesse.`,
  };
}

function nomeRede(rede: RedeSocial): string {
  const nomes: Record<string, string> = {
    INSTAGRAM: "O Instagram",
    WHATSAPP: "O WhatsApp",
    FACEBOOK: "O Facebook",
    TIKTOK: "O TikTok",
    DIRETO: "O acesso direto",
  };
  return nomes[rede] ?? rede;
}
