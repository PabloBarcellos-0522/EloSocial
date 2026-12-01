import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BarChart3,
  CalendarDays,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  Facebook,
  Globe,
  Instagram,
  Link2,
  MessageCircle,
  Music2,
  Pencil,
  Plus,
  Send,
  Target,
  Trash2,
  TrendingUp,
  Wallet,
  XCircle,
} from "lucide-react";
import {
  CATEGORIA_LABEL,
  formatBRL,
  formatData,
  formatDataHora,
  formatNumero,
  formatPercent,
  formatVariacao,
  PERIODOS,
  PERIODO_LABEL,
  REDE_LABEL,
  tempoRelativo,
  type AtualizacaoDTO,
  type CampanhaDetalhe,
  type MetricasDTO,
  type Periodo,
  type RedeSocial,
} from "@elosocial/shared";
import { api, mensagemDeErro, montarQuery } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import { useTitulo } from "../../hooks/useTitulo";
import { useToast } from "../../components/ui/Toast";
import { PageHeader } from "../../components/layout/PageHeader";
import { StatusCampanhaBadge } from "../../components/painel/StatusCampanhaBadge";
import { StatCard } from "../../components/ui/StatCard";
import { ProgressBar } from "../../components/ui/ProgressBar";
import { CopyButton } from "../../components/ui/CopyButton";
import { Button, buttonClasses } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import { Dialog } from "../../components/ui/Dialog";
import { Campo, Input, Textarea } from "../../components/ui/Form";
import { Skeleton } from "../../components/ui/Skeleton";
import { ErrorState, EmptyState } from "../../components/ui/States";
import { cn, textoPrazo } from "../../lib/utils";

const ICONE_REDE: Record<RedeSocial, typeof Instagram> = {
  INSTAGRAM: Instagram,
  WHATSAPP: MessageCircle,
  FACEBOOK: Facebook,
  TIKTOK: Music2,
  DIRETO: Globe,
};

export function CampanhaPainelPage() {
  const { id = "" } = useParams();
  const { organizacao } = useAuth();
  const { mostrar } = useToast();
  const queryClient = useQueryClient();
  useTitulo("Painel da campanha");

  const [periodo, setPeriodo] = useState<Periodo>("30d");
  const [saldo, setSaldo] = useState("");
  const [salvandoSaldo, setSalvandoSaldo] = useState(false);
  const [publicando, setPublicando] = useState(false);
  const [confirmarEncerrar, setConfirmarEncerrar] = useState(false);

  const [novaAtualizacao, setNovaAtualizacao] = useState({ titulo: "", texto: "", valor: "", fotoUrl: "" });
  const [erroAtualizacao, setErroAtualizacao] = useState<string | null>(null);
  const [salvandoAtualizacao, setSalvandoAtualizacao] = useState(false);
  const [excluirAtualizacao, setExcluirAtualizacao] = useState<AtualizacaoDTO | null>(null);
  const [novoLink, setNovoLink] = useState({ rotulo: "", codigo: "" });
  const [erroLink, setErroLink] = useState<string | null>(null);
  const [salvandoLink, setSalvandoLink] = useState(false);
  const [editandoLinkId, setEditandoLinkId] = useState<string | null>(null);
  const [editLink, setEditLink] = useState({ rotulo: "", codigo: "" });

  const campanhaQuery = useQuery({
    queryKey: ["campanha-painel", id],
    queryFn: () => api.get<CampanhaDetalhe>(`/organizacoes/me/campanhas/${id}`),
    enabled: Boolean(id),
    retry: false,
  });

  const campanha = campanhaQuery.data;

  const metricasQuery = useQuery({
    queryKey: ["metricas", id, periodo],
    queryFn: () => api.get<MetricasDTO>(`/campanhas/${id}/metricas${montarQuery({ periodo })}`),
    enabled: Boolean(id) && Boolean(campanha),
  });

  useEffect(() => {
    if (campanha) setSaldo(campanha.saldoInformado);
  }, [campanha?.saldoInformado, campanha]);

  useTitulo(campanha?.titulo ?? "Painel da campanha");

  async function recarregar() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["campanha-painel", id] }),
      queryClient.invalidateQueries({ queryKey: ["minhas-campanhas"] }),
      queryClient.invalidateQueries({ queryKey: ["metricas", id] }),
    ]);
  }

  async function salvarSaldo() {
    const valor = Number(saldo);
    if (!Number.isFinite(valor) || valor < 0) {
      mostrar("Informe um saldo válido (maior ou igual a zero).", "erro");
      return;
    }
    setSalvandoSaldo(true);
    try {
      await api.patch(`/campanhas/${id}/saldo`, { saldoInformado: valor });
      await recarregar();
      mostrar("Saldo atualizado. Obrigado pela transparência!", "sucesso");
    } catch (e) {
      mostrar(mensagemDeErro(e), "erro");
    } finally {
      setSalvandoSaldo(false);
    }
  }

  async function publicar() {
    setPublicando(true);
    try {
      await api.post(`/campanhas/${id}/publicar`);
      await recarregar();
      mostrar("Campanha publicada!", "sucesso");
    } catch (e) {
      mostrar(mensagemDeErro(e), "erro");
    } finally {
      setPublicando(false);
    }
  }

  async function encerrar() {
    setPublicando(true);
    try {
      await api.post(`/campanhas/${id}/encerrar`);
      await recarregar();
      setConfirmarEncerrar(false);
      mostrar("Campanha encerrada.", "sucesso");
    } catch (e) {
      mostrar(mensagemDeErro(e), "erro");
    } finally {
      setPublicando(false);
    }
  }

  async function adicionarAtualizacao() {
    if (novaAtualizacao.titulo.trim().length < 3) {
      setErroAtualizacao("Informe um título com ao menos 3 caracteres.");
      return;
    }
    if (novaAtualizacao.texto.trim().length < 5) {
      setErroAtualizacao("Escreva o texto da atualização (mínimo de 5 caracteres).");
      return;
    }
    setErroAtualizacao(null);
    setSalvandoAtualizacao(true);
    try {
      await api.post(`/campanhas/${id}/atualizacoes`, {
        titulo: novaAtualizacao.titulo,
        texto: novaAtualizacao.texto,
        valorRecebido: novaAtualizacao.valor ? Number(novaAtualizacao.valor) : null,
        fotoUrl: novaAtualizacao.fotoUrl.trim() ? novaAtualizacao.fotoUrl.trim() : null,
      });
      setNovaAtualizacao({ titulo: "", texto: "", valor: "", fotoUrl: "" });
      await recarregar();
      mostrar("Atualização publicada.", "sucesso");
    } catch (e) {
      setErroAtualizacao(mensagemDeErro(e));
    } finally {
      setSalvandoAtualizacao(false);
    }
  }

  async function removerAtualizacao() {
    if (!excluirAtualizacao) return;
    setSalvandoAtualizacao(true);
    try {
      await api.delete(`/atualizacoes/${excluirAtualizacao.id}`);
      setExcluirAtualizacao(null);
      await recarregar();
      mostrar("Atualização removida.", "sucesso");
    } catch (e) {
      mostrar(mensagemDeErro(e), "erro");
    } finally {
      setSalvandoAtualizacao(false);
    }
  }

  function sugerirCodigo(rotulo: string) {
    return rotulo.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 20);
  }

  async function adicionarLink() {
    const rotulo = novoLink.rotulo.trim();
    const codigo = (novoLink.codigo || sugerirCodigo(rotulo)).trim().toLowerCase();
    if (rotulo.length < 2) { setErroLink("Informe um nome para o link."); return; }
    if (!/^[a-z0-9_-]{2,20}$/.test(codigo)) { setErroLink("Código inválido. Use letras, números, hífen ou sublinhado."); return; }
    setErroLink(null);
    setSalvandoLink(true);
    try {
      await api.post(`/campanhas/${id}/links`, { codigo, rotulo, redeSocial: "DIRETO" });
      setNovoLink({ rotulo: "", codigo: "" });
      await recarregar();
      mostrar("Link criado.", "sucesso");
    } catch (e) {
      setErroLink(mensagemDeErro(e));
    } finally {
      setSalvandoLink(false);
    }
  }

  async function salvarEdicaoLink(linkId: string) {
    const rotulo = editLink.rotulo.trim();
    const codigo = editLink.codigo.trim().toLowerCase();
    if (rotulo.length < 2) { setErroLink("Informe um nome para o link."); return; }
    if (!/^[a-z0-9_-]{2,20}$/.test(codigo)) { setErroLink("Código inválido."); return; }
    setErroLink(null);
    setSalvandoLink(true);
    try {
      await api.patch(`/campanhas/${id}/links/${linkId}`, { rotulo, codigo });
      setEditandoLinkId(null);
      await recarregar();
      mostrar("Link atualizado.", "sucesso");
    } catch (e) {
      setErroLink(mensagemDeErro(e));
    } finally {
      setSalvandoLink(false);
    }
  }

  async function removerLink(linkId: string) {
    if (!window.confirm("Remover este link rastreável?")) return;
    setSalvandoLink(true);
    try {
      await api.delete(`/campanhas/${id}/links/${linkId}`);
      await recarregar();
      mostrar("Link removido.", "sucesso");
    } catch (e) {
      mostrar(mensagemDeErro(e), "erro");
    } finally {
      setSalvandoLink(false);
    }
  }

  if (campanhaQuery.isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-20 w-full rounded-2xl" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    );
  }

  if (campanhaQuery.isError || !campanha) {
    return (
      <ErrorState
        titulo="Campanha não encontrada"
        descricao="Ela pode ter sido removida ou pertence a outra instituição."
        aoTentar={() => void campanhaQuery.refetch()}
      />
    );
  }

  const metricas = metricasQuery.data;
  const maxVisitas = Math.max(1, ...(metricas?.porRede.map((r) => r.visitas) ?? [1]));
  const saldoNumero = Number(campanha.saldoInformado);
  const metaNumero = Number(campanha.meta);
  const prazoTexto =
    campanha.status === "ATIVA"
      ? textoPrazo(campanha.dataFim)
      : campanha.status === "ENCERRADA"
        ? `Encerrada em ${formatData(campanha.dataFim)}`
        : `Prazo: ${formatData(campanha.dataFim)}`;

  return (
    <div>
      <PageHeader
        titulo={campanha.titulo}
        subtitulo={`${CATEGORIA_LABEL[campanha.categoria]} · ${prazoTexto}`}
        voltar={{ para: "/painel/campanhas", rotulo: "Minhas campanhas" }}
        acoes={
          <>
            {campanha.status !== "RASCUNHO" && (
              <Link to={`/c/${campanha.slug}`} className={buttonClasses("contorno", "md")}>
                <ExternalLink className="h-4 w-4" />
                Página pública
              </Link>
            )}
            {campanha.status !== "SUSPENSA" && (
              <Link to={`/painel/campanhas/${campanha.id}/editar`} className={buttonClasses("contorno", "md")}>
                <Pencil className="h-4 w-4" />
                Editar
              </Link>
            )}
            {campanha.status === "RASCUNHO" && (
              <Button
                onClick={() => void publicar()}
                carregando={publicando}
                disabled={!organizacao?.verificada}
                title={!organizacao?.verificada ? "Aguarde a verificação para publicar" : undefined}
                icone={<Send className="h-4 w-4" />}
              >
                Publicar
              </Button>
            )}
            {campanha.status === "ATIVA" && (
              <Button
                variante="perigo"
                onClick={() => setConfirmarEncerrar(true)}
                icone={<XCircle className="h-4 w-4" />}
              >
                Encerrar
              </Button>
            )}
          </>
        }
      />

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <StatusCampanhaBadge status={campanha.status} />
        <Badge tom="neutro">
          <CalendarDays className="h-3.5 w-3.5" /> Prazo: {formatData(campanha.dataFim)}
        </Badge>
        {campanha.saldoAtualizadoEm && (
          <Badge tom="brand">
            <Clock className="h-3.5 w-3.5" /> Saldo atualizado {tempoRelativo(campanha.saldoAtualizadoEm)}
          </Badge>
        )}
        {campanha.status === "SUSPENSA" && campanha.motivoSuspensao && (
          <Badge tom="perigo">{campanha.motivoSuspensao}</Badge>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          rotulo="Arrecadado informado"
          valor={formatBRL(campanha.saldoInformado)}
          detalhe={`Meta de ${formatBRL(campanha.meta)}`}
          icone={<Wallet className="h-5 w-5" />}
          tom="acento"
        />
        <StatCard
          rotulo="Progresso da meta"
          valor={formatPercent(campanha.percentual, 1)}
          detalhe={<ProgressBar valor={campanha.percentual} tamanho="sm" className="mt-1" />}
          icone={<Target className="h-5 w-5" />}
        />
        <StatCard
          rotulo="Visitas no período"
          valor={metricas ? formatNumero(metricas.visitas) : "—"}
          detalhe={metricas ? `${formatVariacao(metricas.variacaoVisitas)} vs. período anterior` : "Carregando métricas…"}
          icone={<Eye className="h-5 w-5" />}
        />
        <StatCard
          rotulo="Intenções de doação"
          valor={metricas ? formatNumero(metricas.cliques) : "—"}
          detalhe={metricas ? `Taxa de intenção: ${formatPercent(metricas.taxa)}` : "Cliques no Pix"}
          icone={<TrendingUp className="h-5 w-5" />}
          tom="neutro"
        />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          <section className="card p-5">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="flex items-center gap-1.5 text-[15px] font-bold text-ink">
                  <BarChart3 className="h-4 w-4 text-brand-600" /> Desempenho dos links
                </h2>
                <p className="text-[12px] text-muted">Visitas e cliques no Pix por rede de origem.</p>
              </div>
              <div className="flex gap-1 rounded-lg bg-canvas p-1">
                {PERIODOS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPeriodo(p)}
                    className={cn(
                      "rounded-md px-2.5 py-1 text-[11.5px] font-semibold transition",
                      periodo === p ? "bg-white text-ink shadow-sm" : "text-muted hover:text-ink",
                    )}
                    aria-pressed={periodo === p}
                  >
                    {PERIODO_LABEL[p]}
                  </button>
                ))}
              </div>
            </div>

            {metricasQuery.isLoading ? (
              <div className="mt-4 space-y-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : metricasQuery.isError ? (
              <div className="mt-4">
                <ErrorState aoTentar={() => void metricasQuery.refetch()} />
              </div>
            ) : metricas && metricas.visitas === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-line bg-canvas/60 px-4 py-8 text-center">
                <p className="text-sm font-semibold text-ink">Ainda não há visitas neste período</p>
                <p className="mt-1 text-[12.5px] text-muted">
                  Divulgue os links abaixo e acompanhe os resultados aqui.
                </p>
              </div>
            ) : metricas ? (
              <>
                {metricas.destaque && (
                  <div className="mt-4 flex items-center gap-2 rounded-xl border border-brand-200 bg-brand-50 px-3 py-2.5 text-[12.5px] font-medium text-brand-900">
                    <TrendingUp className="h-4 w-4 shrink-0 text-brand-600" />
                    {metricas.destaque.texto}
                  </div>
                )}

                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[480px] text-left">
                    <thead>
                      <tr className="border-b border-line text-[11px] uppercase tracking-wide text-muted">
                        <th className="pb-2 font-semibold">Rede</th>
                        <th className="pb-2 text-right font-semibold">Visitas</th>
                        <th className="pb-2 text-right font-semibold">Cliques Pix</th>
                        <th className="pb-2 text-right font-semibold">Taxa</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {metricas.porRede.map((rede) => {
                        const Icone = ICONE_REDE[rede.redeSocial];
                        return (
                          <tr key={rede.redeSocial}>
                            <td className="py-2.5">
                              <div className="flex items-center gap-2">
                                <span className="grid h-7 w-7 place-items-center rounded-lg bg-canvas text-brand-700">
                                  <Icone className="h-3.5 w-3.5" />
                                </span>
                                <div>
                                  <p className="text-[12.5px] font-semibold text-ink">{REDE_LABEL[rede.redeSocial]}</p>
                                  <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full bg-line">
                                    <div
                                      className="h-full rounded-full bg-brand-500"
                                      style={{ width: `${Math.round((rede.visitas / maxVisitas) * 100)}%` }}
                                    />
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="py-2.5 text-right text-[12.5px] font-semibold text-ink">{formatNumero(rede.visitas)}</td>
                            <td className="py-2.5 text-right text-[12.5px] font-semibold text-ink">{formatNumero(rede.cliques)}</td>
                            <td className="py-2.5 text-right">
                              <span className="text-[12.5px] font-bold text-brand-700">{formatPercent(rede.taxa)}</span>
                              {rede.amostraPequena && (
                                <span className="ml-1 text-[10px] text-muted" title="Amostra pequena — interprete com cautela">
                                  *
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <p className="mt-2 text-[11px] text-muted">
                  * Amostra pequena (menos de 30 visitas). Taxas podem variar bastante.
                </p>
              </>
            ) : null}
          </section>

          <section id="links" className="card scroll-mt-24 p-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-1.5 text-[15px] font-bold text-ink">
                  <Link2 className="h-4 w-4 text-brand-600" /> Links rastreáveis
                </h2>
                <p className="text-[12px] text-muted">Crie links para saber de onde vêm as visitas e cliques no Pix.</p>
              </div>
            </div>

            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {campanha.links.map((link) => {
                const Icone = ICONE_REDE[link.redeSocial] ?? Globe;
                const editando = editandoLinkId === link.id;
                return (
                  <div key={link.id} className="rounded-xl border border-line bg-canvas/50 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="flex items-center gap-1.5 text-[12.5px] font-bold text-ink">
                        <Icone className="h-4 w-4 text-brand-600" />
                        {link.rotulo || REDE_LABEL[link.redeSocial]}
                      </p>
                      <span className="text-[10.5px] font-medium text-muted">{formatNumero(link.totalVisitas)} visitas</span>
                    </div>
                    {editando ? (
                      <div className="mt-2 space-y-2">
                        <Input value={editLink.rotulo} maxLength={40} onChange={(e) => setEditLink((v) => ({ ...v, rotulo: e.target.value }))} placeholder="Nome" />
                        <Input value={editLink.codigo} maxLength={20} onChange={(e) => setEditLink((v) => ({ ...v, codigo: e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, "") }))} placeholder="Código" />
                        <div className="flex gap-1.5">
                          <Button tamanho="sm" onClick={() => void salvarEdicaoLink(link.id)} carregando={salvandoLink}>Salvar</Button>
                          <Button tamanho="sm" variante="fantasma" onClick={() => setEditandoLinkId(null)}>Cancelar</Button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <p className="mt-1.5 truncate rounded-lg bg-white px-2 py-1.5 font-mono text-[10.5px] text-muted">{link.url}</p>
                        <div className="mt-2 flex gap-1.5">
                          <CopyButton texto={link.url} rotulo="Copiar" rotuloCopiado="Copiado" tamanho="sm" className="h-8 flex-1 px-2 text-[11px]" />
                          <button type="button" onClick={() => { setEditandoLinkId(link.id); setEditLink({ rotulo: link.rotulo || "", codigo: link.codigo }); setErroLink(null); }} className="inline-flex h-8 items-center justify-center rounded-lg border border-line px-2 text-muted hover:bg-canvas hover:text-ink" aria-label={`Editar link ${link.rotulo}`}><Pencil className="h-3.5 w-3.5" /></button>
                          <a href={link.url} target="_blank" rel="noopener noreferrer" className={buttonClasses("fantasma", "sm", "h-8 px-2")} aria-label={`Abrir link ${link.rotulo}`}><ExternalLink className="h-3.5 w-3.5" /></a>
                          <button type="button" onClick={() => void removerLink(link.id)} disabled={salvandoLink || campanha.links.length <= 1} className="inline-flex h-8 items-center justify-center rounded-lg border border-line px-2 text-muted hover:bg-danger-soft hover:text-danger disabled:opacity-40" aria-label={`Remover link ${link.rotulo}`}><Trash2 className="h-3.5 w-3.5" /></button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-4 rounded-xl border border-line bg-canvas/40 p-3.5">
              <p className="mb-2 flex items-center gap-1.5 text-[12.5px] font-bold text-ink"><Plus className="h-3.5 w-3.5" /> Novo link</p>
              <div className="grid gap-2 sm:grid-cols-2">
                <Input placeholder="Nome (ex.: Bio Instagram)" value={novoLink.rotulo} maxLength={40} onChange={(e) => { const rotulo = e.target.value; setNovoLink((v) => ({ ...v, rotulo, codigo: v.codigo || sugerirCodigo(rotulo) })); }} />
                <Input placeholder="Código (ex.: bio-ig)" value={novoLink.codigo} maxLength={20} onChange={(e) => setNovoLink((v) => ({ ...v, codigo: e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, "") }))} />
              </div>
              {erroLink && <p className="mt-2 text-[12px] font-medium text-danger">{erroLink}</p>}
              <Button tamanho="sm" className="mt-2" onClick={() => void adicionarLink()} carregando={salvandoLink} icone={<Plus className="h-3.5 w-3.5" />}>Adicionar link</Button>
            </div>

            <div className="mt-3 flex items-start gap-2 rounded-lg bg-canvas p-2.5 text-[11px] leading-relaxed text-muted">
              <Copy className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              As métricas são agregadas por link/rede. Nenhum dado pessoal de doador é coletado.
            </div>
          </section>

          <section id="atualizacoes" className="card scroll-mt-24 p-5">
            <div>
              <h2 className="flex items-center gap-1.5 text-[15px] font-bold text-ink">
                <Send className="h-4 w-4 text-brand-600" /> Atualizações
              </h2>
              <p className="text-[12px] text-muted">Prestação de contas e novidades aparecem na página pública.</p>
            </div>

            <div className="mt-4 space-y-3">
              {campanha.atualizacoes.length === 0 ? (
                <p className="rounded-xl border border-dashed border-line bg-canvas/60 px-4 py-5 text-center text-[12.5px] text-muted">
                  Nenhuma atualização publicada ainda.
                </p>
              ) : (
                campanha.atualizacoes.map((atualizacao) => (
                  <article key={atualizacao.id} className="rounded-xl border border-line p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[12.5px] font-bold text-ink">{atualizacao.titulo}</p>
                        <p className="text-[10.5px] text-muted">{formatDataHora(atualizacao.publicadaEm)}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setExcluirAtualizacao(atualizacao)}
                        className="rounded p-1 text-muted transition hover:bg-danger-soft hover:text-danger"
                        aria-label={`Excluir atualização ${atualizacao.titulo}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="mt-1.5 whitespace-pre-line text-[12px] leading-relaxed text-muted">{atualizacao.texto}</p>
                    {atualizacao.valorRecebido && (
                      <Badge tom="brand" className="mt-2">{formatBRL(atualizacao.valorRecebido)} recebidos</Badge>
                    )}
                  </article>
                ))
              )}
            </div>

            <div className="mt-5 rounded-xl border border-line bg-canvas/40 p-3.5">
              <p className="mb-2 flex items-center gap-1.5 text-[12.5px] font-bold text-ink">
                <Plus className="h-3.5 w-3.5" /> Nova atualização
              </p>
              <div className="space-y-2.5">
                <Input
                  placeholder="Título (ex.: Primeira entrega concluída)"
                  value={novaAtualizacao.titulo}
                  maxLength={120}
                  onChange={(e) => setNovaAtualizacao((v) => ({ ...v, titulo: e.target.value }))}
                />
                <Textarea
                  placeholder="Conte o que aconteceu, com detalhes e agradecimentos."
                  rows={3}
                  maxLength={2000}
                  value={novaAtualizacao.texto}
                  onChange={(e) => setNovaAtualizacao((v) => ({ ...v, texto: e.target.value }))}
                />
                <div className="grid gap-2 sm:grid-cols-2">
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="Valor recebido (opcional)"
                    value={novaAtualizacao.valor}
                    onChange={(e) => setNovaAtualizacao((v) => ({ ...v, valor: e.target.value }))}
                  />
                  <Input
                    type="url"
                    placeholder="URL de foto (opcional)"
                    value={novaAtualizacao.fotoUrl}
                    onChange={(e) => setNovaAtualizacao((v) => ({ ...v, fotoUrl: e.target.value }))}
                  />
                </div>
                {erroAtualizacao && <p className="text-[12px] font-medium text-danger">{erroAtualizacao}</p>}
                <Button
                  tamanho="sm"
                  onClick={() => void adicionarAtualizacao()}
                  carregando={salvandoAtualizacao}
                  icone={<Send className="h-3.5 w-3.5" />}
                >
                  Publicar atualização
                </Button>
              </div>
            </div>
          </section>
        </div>

        <aside className="space-y-5">
          <section className="card p-5">
            <h2 className="flex items-center gap-1.5 text-[14px] font-bold text-ink">
              <Wallet className="h-4 w-4 text-brand-600" /> Atualizar saldo
            </h2>
            <p className="mt-1 text-[12px] leading-relaxed text-muted">
              Informe o total já recebido na conta Pix da instituição. Seja transparente.
            </p>
            <div className="mt-3">
              <Campo label="Saldo informado" htmlFor="saldo" dica="O valor não é confirmado pelo EloSocial.">
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] font-semibold text-muted">
                    R$
                  </span>
                  <Input
                    id="saldo"
                    type="number"
                    min={0}
                    step="0.01"
                    inputMode="decimal"
                    className="pl-9"
                    value={saldo}
                    onChange={(e) => setSaldo(e.target.value)}
                  />
                </div>
              </Campo>
            </div>
            <Button className="mt-2 w-full" onClick={() => void salvarSaldo()} carregando={salvandoSaldo}>
              Salvar saldo
            </Button>
            <div className="mt-3 space-y-1 text-[11.5px] text-muted">
              <p className="flex justify-between">
                <span>Atual</span>
                <strong className="text-ink">{formatBRL(campanha.saldoInformado)}</strong>
              </p>
              <p className="flex justify-between">
                <span>Meta</span>
                <strong className="text-ink">{formatBRL(campanha.meta)}</strong>
              </p>
              <p className="flex justify-between">
                <span>Faltam</span>
                <strong className="text-ink">{formatBRL(Math.max(0, metaNumero - saldoNumero))}</strong>
              </p>
            </div>
          </section>

          <section className="card p-5">
            <h2 className="text-[14px] font-bold text-ink">Resumo da campanha</h2>
            <dl className="mt-3 space-y-2 text-[12px]">
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Categoria</dt>
                <dd className="font-semibold text-ink">{CATEGORIA_LABEL[campanha.categoria]}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Início</dt>
                <dd className="font-semibold text-ink">{formatData(campanha.dataInicio)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Prazo final</dt>
                <dd className="font-semibold text-ink">{formatData(campanha.dataFim)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Criada em</dt>
                <dd className="font-semibold text-ink">{formatDataHora(campanha.criadoEm)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Identificador</dt>
                <dd className="max-w-[160px] truncate font-mono text-[10.5px] text-muted">{campanha.slug}</dd>
              </div>
            </dl>
          </section>

          <div className="rounded-2xl border border-brand-200 bg-brand-50 p-4">
            <p className="text-[12px] font-bold text-brand-900">Lembrete</p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-brand-900/80">
              Campanhas com atualizações recentes e saldo correto transmitem mais confiança. Evite
              deixar a página sem novidades por muito tempo.
            </p>
          </div>
        </aside>
      </div>

      <Dialog
        aberto={confirmarEncerrar}
        aoFechar={() => setConfirmarEncerrar(false)}
        titulo="Encerrar campanha?"
        descricao="Esta ação não pode ser desfeita pelo painel."
        largura="sm"
      >
        <p className="text-[13.5px] leading-relaxed text-muted">
          A campanha deixará de aparecer nas buscas e de aceitar novos Pix. O histórico continuará
          visível no painel e a página pública poderá ser consultada.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variante="contorno" onClick={() => setConfirmarEncerrar(false)} disabled={publicando}>
            Cancelar
          </Button>
          <Button variante="perigo" onClick={() => void encerrar()} carregando={publicando}>
            Encerrar campanha
          </Button>
        </div>
      </Dialog>

      <Dialog
        aberto={Boolean(excluirAtualizacao)}
        aoFechar={() => setExcluirAtualizacao(null)}
        titulo="Excluir atualização?"
        descricao={excluirAtualizacao?.titulo}
        largura="sm"
      >
        <p className="text-[13.5px] leading-relaxed text-muted">
          A atualização será removida da página pública. Essa ação não pode ser desfeita.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variante="contorno" onClick={() => setExcluirAtualizacao(null)} disabled={salvandoAtualizacao}>
            Cancelar
          </Button>
          <Button variante="perigo" onClick={() => void removerAtualizacao()} carregando={salvandoAtualizacao}>
            Excluir
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
