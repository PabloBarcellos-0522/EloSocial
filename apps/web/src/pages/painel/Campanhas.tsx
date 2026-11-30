import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarDays,
  ExternalLink,
  Eye,
  Megaphone,
  Pencil,
  Plus,
  Send,
  Trash2,
  XCircle,
} from "lucide-react";
import {
  formatBRL,
  formatData,
  formatPercent,
  STATUS_CAMPANHA_LABEL,
  type CampanhaPainel,
  type StatusCampanha,
} from "@elosocial/shared";
import { api, mensagemDeErro } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import { useTitulo } from "../../hooks/useTitulo";
import { useToast } from "../../components/ui/Toast";
import { PageHeader } from "../../components/layout/PageHeader";
import { StatusCampanhaBadge } from "../../components/painel/StatusCampanhaBadge";
import { CampanhaImagem } from "../../components/campanha/CampanhaImagem";
import { ProgressBar } from "../../components/ui/ProgressBar";
import { Chip } from "../../components/ui/Chip";
import { Button, buttonClasses } from "../../components/ui/Button";
import { Dialog } from "../../components/ui/Dialog";
import { EmptyState, ErrorState } from "../../components/ui/States";
import { Skeleton } from "../../components/ui/Skeleton";

type Filtro = "TODAS" | StatusCampanha;

const FILTROS: Filtro[] = ["TODAS", "ATIVA", "RASCUNHO", "ENCERRADA", "SUSPENSA"];

export function Campanhas() {
  useTitulo("Minhas campanhas");
  const { organizacao } = useAuth();
  const { mostrar } = useToast();
  const queryClient = useQueryClient();

  const [filtro, setFiltro] = useState<Filtro>("TODAS");
  const [processando, setProcessando] = useState<string | null>(null);
  const [confirmacao, setConfirmacao] = useState<{ tipo: "encerrar" | "excluir"; campanha: CampanhaPainel } | null>(null);

  const campanhasQuery = useQuery({
    queryKey: ["minhas-campanhas"],
    queryFn: () => api.get<CampanhaPainel[]>("/organizacoes/me/campanhas"),
    enabled: Boolean(organizacao),
  });

  const campanhas = campanhasQuery.data ?? [];
  const filtradas = filtro === "TODAS" ? campanhas : campanhas.filter((c) => c.status === filtro);
  const contar = (status: StatusCampanha) => campanhas.filter((c) => c.status === status).length;

  async function executar(id: string, acao: () => Promise<unknown>, mensagem: string) {
    setProcessando(id);
    try {
      await acao();
      await queryClient.invalidateQueries({ queryKey: ["minhas-campanhas"] });
      mostrar(mensagem, "sucesso");
      setConfirmacao(null);
    } catch (e) {
      mostrar(mensagemDeErro(e), "erro");
    } finally {
      setProcessando(null);
    }
  }

  function publicar(campanha: CampanhaPainel) {
    void executar(campanha.id, () => api.post(`/campanhas/${campanha.id}/publicar`), "Campanha publicada!");
  }

  return (
    <div>
      <PageHeader
        titulo="Minhas campanhas"
        subtitulo="Crie, edite, publique e acompanhe todas as campanhas da instituição."
        acoes={
          <Link to="/painel/campanhas/nova" className={buttonClasses("primario", "md")}>
            <Plus className="h-4 w-4" />
            Nova campanha
          </Link>
        }
      />

      {!organizacao?.verificada && (
        <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-[12.5px] leading-relaxed text-amber-900">
          A publicação de campanhas é liberada após a verificação da organização. Você pode criar e
          editar rascunhos livremente.
        </div>
      )}

      <div className="no-scrollbar mb-5 flex gap-2 overflow-x-auto pb-1">
        {FILTROS.map((f) => {
          const total = f === "TODAS" ? campanhas.length : contar(f);
          return (
            <Chip key={f} ativo={filtro === f} onClick={() => setFiltro(f)}>
              {f === "TODAS" ? "Todas" : STATUS_CAMPANHA_LABEL[f]}
              <span
                className={
                  filtro === f
                    ? "rounded-full bg-white/20 px-1.5 text-[10px]"
                    : "rounded-full bg-canvas px-1.5 text-[10px] text-muted"
                }
              >
                {total}
              </span>
            </Chip>
          );
        })}
      </div>

      {campanhasQuery.isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full rounded-2xl" />
          ))}
        </div>
      ) : campanhasQuery.isError ? (
        <ErrorState aoTentar={() => void campanhasQuery.refetch()} />
      ) : filtradas.length === 0 ? (
        <EmptyState
          titulo={campanhas.length === 0 ? "Nenhuma campanha criada" : "Nenhuma campanha neste filtro"}
          descricao={
            campanhas.length === 0
              ? "Crie sua primeira campanha: é rápido e você pode revisar antes de publicar."
              : "Escolha outro status ou crie uma nova campanha."
          }
          icone={<Megaphone className="h-7 w-7" />}
          acao={
            <Link to="/painel/campanhas/nova" className={buttonClasses("primario", "md")}>
              <Plus className="h-4 w-4" /> Nova campanha
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {filtradas.map((campanha) => (
            <article key={campanha.id} className="card overflow-hidden">
              <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                <CampanhaImagem campanha={campanha} className="h-24 w-full shrink-0 rounded-xl sm:h-20 sm:w-28" icone={false} />

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="min-w-0 truncate text-[14.5px] font-bold text-ink">{campanha.titulo}</h2>
                    <StatusCampanhaBadge status={campanha.status} />
                  </div>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-muted">
                    <span className="flex items-center gap-1">
                      <CalendarDays className="h-3.5 w-3.5" />
                      Prazo: {formatData(campanha.dataFim)}
                    </span>
                    <span>Criada em {formatData(campanha.criadoEm)}</span>
                  </p>
                  <div className="mt-2 flex items-center gap-3">
                    <ProgressBar valor={campanha.percentual} tamanho="sm" className="max-w-[260px]" />
                    <span className="shrink-0 text-[11.5px] font-semibold text-muted">
                      {formatPercent(campanha.percentual, 0)}
                    </span>
                  </div>
                  <p className="mt-1 text-[11.5px] font-medium text-ink">
                    {formatBRL(campanha.saldoInformado)}{" "}
                    <span className="font-normal text-muted">de {formatBRL(campanha.meta)}</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 sm:flex-col sm:items-stretch">
                  <Link to={`/painel/campanhas/${campanha.id}`} className={buttonClasses("primario", "sm")}>
                    <Eye className="h-4 w-4" />
                    Abrir painel
                  </Link>
                  {campanha.status !== "RASCUNHO" && (
                    <Link to={`/c/${campanha.slug}`} className={buttonClasses("fantasma", "sm")}>
                      <ExternalLink className="h-4 w-4" />
                      Página pública
                    </Link>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-line bg-canvas/60 px-4 py-2.5">
                {campanha.status === "RASCUNHO" && (
                  <>
                    <Button
                      variante="suave"
                      tamanho="sm"
                      onClick={() => publicar(campanha)}
                      carregando={processando === campanha.id}
                      disabled={!organizacao?.verificada}
                      title={!organizacao?.verificada ? "Aguarde a verificação para publicar" : undefined}
                      icone={<Send className="h-3.5 w-3.5" />}
                    >
                      Publicar
                    </Button>
                    <Link to={`/painel/campanhas/${campanha.id}/editar`} className={buttonClasses("contorno", "sm")}>
                      <Pencil className="h-3.5 w-3.5" />
                      Editar
                    </Link>
                    <Button
                      variante="fantasma"
                      tamanho="sm"
                      className="ml-auto text-danger hover:bg-danger-soft"
                      onClick={() => setConfirmacao({ tipo: "excluir", campanha })}
                      icone={<Trash2 className="h-3.5 w-3.5" />}
                    >
                      Excluir
                    </Button>
                  </>
                )}

                {campanha.status === "ATIVA" && (
                  <>
                    <Link to={`/painel/campanhas/${campanha.id}/editar`} className={buttonClasses("contorno", "sm")}>
                      <Pencil className="h-3.5 w-3.5" />
                      Editar
                    </Link>
                    <Button
                      variante="fantasma"
                      tamanho="sm"
                      className="ml-auto text-danger hover:bg-danger-soft"
                      onClick={() => setConfirmacao({ tipo: "encerrar", campanha })}
                      icone={<XCircle className="h-3.5 w-3.5" />}
                    >
                      Encerrar campanha
                    </Button>
                  </>
                )}

                {campanha.status === "SUSPENSA" && (
                  <p className="text-[11.5px] font-medium text-danger">
                    {campanha.motivoSuspensao ?? "Campanha suspensa pela administração."}
                  </p>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <Dialog
        aberto={Boolean(confirmacao)}
        aoFechar={() => setConfirmacao(null)}
        titulo={confirmacao?.tipo === "excluir" ? "Excluir rascunho?" : "Encerrar campanha?"}
        descricao={confirmacao?.campanha.titulo}
        largura="sm"
      >
        <p className="text-[13.5px] leading-relaxed text-muted">
          {confirmacao?.tipo === "excluir"
            ? "O rascunho será removido definitivamente. Esta ação não pode ser desfeita."
            : "A campanha deixará de aparecer nas buscas e não poderá mais receber Pix. Você poderá consultar o histórico no painel."}
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variante="contorno" onClick={() => setConfirmacao(null)} disabled={Boolean(processando)}>
            Cancelar
          </Button>
          <Button
            variante={confirmacao?.tipo === "excluir" ? "perigo" : "primario"}
            carregando={Boolean(processando)}
            onClick={() => {
              if (!confirmacao) return;
              if (confirmacao.tipo === "excluir") {
                void executar(
                  confirmacao.campanha.id,
                  () => api.delete(`/campanhas/${confirmacao.campanha.id}`),
                  "Rascunho excluído.",
                );
              } else {
                void executar(
                  confirmacao.campanha.id,
                  () => api.post(`/campanhas/${confirmacao.campanha.id}/encerrar`),
                  "Campanha encerrada.",
                );
              }
            }}
          >
            {confirmacao?.tipo === "excluir" ? "Excluir" : "Encerrar"}
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
