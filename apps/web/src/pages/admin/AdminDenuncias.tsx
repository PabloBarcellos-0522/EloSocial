import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, Clock, ExternalLink, Eye, ShieldAlert, ShieldCheck, XCircle } from "lucide-react";
import {
  formatDataHora,
  MOTIVO_DENUNCIA_LABEL,
  STATUS_DENUNCIA_LABEL,
  type DenunciaDTO,
  type ListaPaginada,
  type StatusDenuncia,
} from "@elosocial/shared";
import { api, mensagemDeErro, montarQuery } from "../../lib/api";
import { useTitulo } from "../../hooks/useTitulo";
import { useToast } from "../../components/ui/Toast";
import { PageHeader } from "../../components/layout/PageHeader";
import { Badge } from "../../components/ui/Badge";
import { Button, buttonClasses } from "../../components/ui/Button";
import { Chip } from "../../components/ui/Chip";
import { Dialog } from "../../components/ui/Dialog";
import { Campo, Textarea } from "../../components/ui/Form";
import { EmptyState, ErrorState } from "../../components/ui/States";
import { Skeleton } from "../../components/ui/Skeleton";

type Filtro = "TODAS" | StatusDenuncia;

const FILTROS: Filtro[] = ["TODAS", "ABERTA", "EM_ANALISE", "PROCEDENTE", "IMPROCEDENTE"];

const TOM_STATUS: Record<StatusDenuncia, "aviso" | "brand" | "perigo" | "neutro"> = {
  ABERTA: "aviso",
  EM_ANALISE: "brand",
  PROCEDENTE: "perigo",
  IMPROCEDENTE: "neutro",
};

export function AdminDenuncias() {
  useTitulo("Denúncias · Administração");
  const { mostrar } = useToast();
  const queryClient = useQueryClient();

  const [filtro, setFiltro] = useState<Filtro>("TODAS");
  const [processando, setProcessando] = useState<string | null>(null);
  const [analise, setAnalise] = useState<{ denuncia: DenunciaDTO; status: "PROCEDENTE" | "IMPROCEDENTE" } | null>(null);
  const [observacao, setObservacao] = useState("");
  const [suspensao, setSuspensao] = useState<DenunciaDTO | null>(null);
  const [motivo, setMotivo] = useState("");

  const denunciasQuery = useQuery({
    queryKey: ["admin-denuncias", filtro],
    queryFn: () =>
      api.get<ListaPaginada<DenunciaDTO>>(
        `/admin/denuncias${montarQuery({ status: filtro === "TODAS" ? undefined : filtro, limite: 50 })}`,
      ),
  });

  const denuncias = denunciasQuery.data?.dados ?? [];

  async function recarregar() {
    await queryClient.invalidateQueries({ queryKey: ["admin-denuncias"] });
  }

  async function analisar(denuncia: DenunciaDTO, status: StatusDenuncia, texto = "") {
    setProcessando(denuncia.id);
    try {
      await api.patch(`/admin/denuncias/${denuncia.id}`, {
        status,
        observacao: texto.trim() ? texto.trim() : undefined,
      });
      await recarregar();
      mostrar(
        status === "EM_ANALISE" ? "Denúncia marcada em análise." : "Análise registrada.",
        "sucesso",
      );
      setAnalise(null);
      setObservacao("");
    } catch (e) {
      mostrar(mensagemDeErro(e), "erro");
    } finally {
      setProcessando(null);
    }
  }

  async function suspenderCampanha() {
    if (!suspensao) return;
    if (motivo.trim().length < 5) {
      mostrar("Descreva o motivo da suspensão (mínimo de 5 caracteres).", "erro");
      return;
    }
    setProcessando(suspensao.id);
    try {
      await api.post(`/admin/campanhas/${suspensao.campanha.id}/suspender`, { motivo: motivo.trim() });
      await recarregar();
      mostrar("Campanha suspensa.", "sucesso");
      setSuspensao(null);
      setMotivo("");
    } catch (e) {
      mostrar(mensagemDeErro(e), "erro");
    } finally {
      setProcessando(null);
    }
  }

  async function reativarCampanha(denuncia: DenunciaDTO) {
    setProcessando(denuncia.id);
    try {
      await api.post(`/admin/campanhas/${denuncia.campanha.id}/reativar`);
      await recarregar();
      mostrar("Campanha reativada.", "sucesso");
    } catch (e) {
      mostrar(mensagemDeErro(e), "erro");
    } finally {
      setProcessando(null);
    }
  }

  const abertas = denuncias.filter((d) => d.status === "ABERTA").length;

  return (
    <div>
      <PageHeader
        titulo="Denúncias"
        subtitulo="Analise relatos da comunidade e tome providências com registro."
        acoes={
          abertas > 0 ? (
            <Badge tom="aviso">
              <AlertTriangle className="h-3.5 w-3.5" /> {abertas} aberta{abertas === 1 ? "" : "s"}
            </Badge>
          ) : undefined
        }
      />

      <div className="no-scrollbar mb-5 flex gap-2 overflow-x-auto pb-1">
        {FILTROS.map((f) => (
          <Chip key={f} ativo={filtro === f} onClick={() => setFiltro(f)}>
            {f === "TODAS" ? "Todas" : STATUS_DENUNCIA_LABEL[f]}
          </Chip>
        ))}
      </div>

      {denunciasQuery.isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-40 w-full rounded-2xl" />
          ))}
        </div>
      ) : denunciasQuery.isError ? (
        <ErrorState aoTentar={() => void denunciasQuery.refetch()} />
      ) : denuncias.length === 0 ? (
        <EmptyState
          titulo="Nenhuma denúncia neste filtro"
          descricao="Quando a comunidade relatar algo suspeito, a denúncia aparecerá aqui."
          icone={<ShieldCheck className="h-7 w-7" />}
        />
      ) : (
        <div className="space-y-3">
          {denuncias.map((denuncia) => (
            <article
              key={denuncia.id}
              className={`card border-l-4 p-4 sm:p-5 ${
                denuncia.status === "ABERTA"
                  ? "border-l-amber-400"
                  : denuncia.status === "PROCEDENTE"
                    ? "border-l-red-400"
                    : denuncia.status === "EM_ANALISE"
                      ? "border-l-brand-500"
                      : "border-l-line"
              }`}
            >
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-[14px] font-bold text-ink">{MOTIVO_DENUNCIA_LABEL[denuncia.motivo]}</h2>
                    <Badge tom={TOM_STATUS[denuncia.status]}>{STATUS_DENUNCIA_LABEL[denuncia.status]}</Badge>
                  </div>
                  <p className="mt-1 text-[12px] text-muted">
                    <Link to={`/c/${denuncia.campanha.slug}`} className="font-semibold text-brand-700 hover:underline">
                      {denuncia.campanha.titulo}
                    </Link>{" "}
                    · Denúncia de {formatDataHora(denuncia.criadaEm)}
                  </p>
                  <p className="mt-1 text-[11.5px] text-muted">
                    {denuncia.usuario ? `${denuncia.usuario.nome} (${denuncia.usuario.email})` : "Usuário não autenticado"}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-1.5">
                  <Link to={`/c/${denuncia.campanha.slug}`} className={buttonClasses("fantasma", "sm")}>
                    <ExternalLink className="h-3.5 w-3.5" /> Ver campanha
                  </Link>
                  {denuncia.campanha.status !== "SUSPENSA" ? (
                    <Button
                      variante="fantasma"
                      tamanho="sm"
                      className="text-danger hover:bg-danger-soft"
                      onClick={() => {
                        setSuspensao(denuncia);
                        setMotivo("");
                      }}
                      icone={<ShieldAlert className="h-3.5 w-3.5" />}
                    >
                      Suspender
                    </Button>
                  ) : (
                    <Button
                      variante="fantasma"
                      tamanho="sm"
                      onClick={() => void reativarCampanha(denuncia)}
                      carregando={processando === denuncia.id}
                      icone={<ShieldCheck className="h-3.5 w-3.5" />}
                    >
                      Reativar
                    </Button>
                  )}
                </div>
              </div>

              {denuncia.descricao && (
                <p className="mt-3 rounded-xl bg-canvas/70 px-3 py-2.5 text-[12.5px] leading-relaxed text-muted">
                  “{denuncia.descricao}”
                </p>
              )}

              {denuncia.observacaoAdmin && (
                <p className="mt-2 text-[11.5px] text-muted">
                  <strong className="text-ink">Observação interna:</strong> {denuncia.observacaoAdmin}
                </p>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                {denuncia.campanha.status === "SUSPENSA" && (
                  <Badge tom="perigo">Campanha suspensa</Badge>
                )}
                {denuncia.status === "ABERTA" && (
                  <Button
                    variante="contorno"
                    tamanho="sm"
                    onClick={() => void analisar(denuncia, "EM_ANALISE")}
                    carregando={processando === denuncia.id}
                    icone={<Eye className="h-3.5 w-3.5" />}
                  >
                    Iniciar análise
                  </Button>
                )}
                <Button
                  variante="fantasma"
                  tamanho="sm"
                  className="text-emerald-700 hover:bg-emerald-50"
                  onClick={() => {
                    setAnalise({ denuncia, status: "IMPROCEDENTE" });
                    setObservacao("");
                  }}
                  icone={<CheckCircle2 className="h-3.5 w-3.5" />}
                >
                  Improcedente
                </Button>
                <Button
                  variante="fantasma"
                  tamanho="sm"
                  className="text-danger hover:bg-danger-soft"
                  onClick={() => {
                    setAnalise({ denuncia, status: "PROCEDENTE" });
                    setObservacao("");
                  }}
                  icone={<XCircle className="h-3.5 w-3.5" />}
                >
                  Procedente
                </Button>
                <span className="ml-auto flex items-center gap-1 text-[11px] text-muted">
                  <Clock className="h-3.5 w-3.5" />
                  {denuncia.analisadaEm ? `Analisada em ${formatDataHora(denuncia.analisadaEm)}` : "Aguardando análise"}
                </span>
              </div>
            </article>
          ))}
        </div>
      )}

      <Dialog
        aberto={Boolean(analise)}
        aoFechar={() => setAnalise(null)}
        titulo={analise?.status === "PROCEDENTE" ? "Marcar como procedente" : "Marcar como improcedente"}
        descricao={analise?.denuncia.campanha.titulo}
      >
        <p className="text-[13px] leading-relaxed text-muted">
          {analise?.status === "PROCEDENTE"
            ? "A denúncia será registrada como procedente. Considere suspender a campanha se houver risco aos doadores."
            : "A denúncia será encerrada como improcedente. A campanha continuará normalmente."}
        </p>
        <div className="mt-4">
          <Campo label="Observação interna" htmlFor="observacao" dica="Opcional, visível apenas para a administração.">
            <Textarea
              id="observacao"
              rows={3}
              maxLength={1000}
              placeholder="Registre o que foi verificado."
              value={observacao}
              onChange={(e) => setObservacao(e.target.value)}
            />
          </Campo>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variante="contorno" onClick={() => setAnalise(null)} disabled={Boolean(processando)}>
            Cancelar
          </Button>
          <Button
            variante={analise?.status === "PROCEDENTE" ? "perigo" : "primario"}
            carregando={Boolean(processando)}
            onClick={() => {
              if (analise) void analisar(analise.denuncia, analise.status, observacao);
            }}
          >
            Confirmar
          </Button>
        </div>
      </Dialog>

      <Dialog
        aberto={Boolean(suspensao)}
        aoFechar={() => setSuspensao(null)}
        titulo="Suspender campanha"
        descricao={suspensao?.campanha.titulo}
      >
        <p className="text-[13px] leading-relaxed text-muted">
          A campanha deixa de aparecer nas buscas e de aceitar doações imediatamente. A organização
          verá o motivo no painel.
        </p>
        <div className="mt-4">
          <Campo label="Motivo da suspensão" htmlFor="motivo" obrigatorio dica="Visível para a organização.">
            <Textarea
              id="motivo"
              rows={3}
              maxLength={500}
              placeholder="Ex.: indícios de fraude nos comprovantes apresentados."
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
            />
          </Campo>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variante="contorno" onClick={() => setSuspensao(null)} disabled={Boolean(processando)}>
            Cancelar
          </Button>
          <Button variante="perigo" carregando={Boolean(processando)} onClick={() => void suspenderCampanha()}>
            Suspender campanha
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
