import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  CheckCircle2,
  Link2,
  MapPin,
  Megaphone,
  MousePointerClick,
  Plus,
  Settings,
  ShieldAlert,
  Target,
  Wallet,
} from "lucide-react";
import {
  formatBRL,
  formatNumero,
  formatPercent,
  primeiroNome,
  type CampanhaPainel,
} from "@elosocial/shared";
import { api } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import { useTitulo } from "../../hooks/useTitulo";
import { PageHeader } from "../../components/layout/PageHeader";
import { StatCard } from "../../components/ui/StatCard";
import { StatusCampanhaBadge } from "../../components/painel/StatusCampanhaBadge";
import { ProgressBar } from "../../components/ui/ProgressBar";
import { EmptyState, ErrorState } from "../../components/ui/States";
import { Skeleton } from "../../components/ui/Skeleton";
import { buttonClasses } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import { horaAgoraSaudacao } from "../../lib/utils";

export function Painel() {
  useTitulo("Painel");
  const { organizacao } = useAuth();

  const campanhasQuery = useQuery({
    queryKey: ["minhas-campanhas"],
    queryFn: () => api.get<CampanhaPainel[]>("/organizacoes/me/campanhas"),
    enabled: Boolean(organizacao),
  });

  if (!organizacao) {
    return (
      <div>
        <PageHeader
          titulo="Vamos configurar sua organização"
          subtitulo="Antes de criar campanhas, precisamos dos dados da instituição e da chave Pix que receberá as doações."
        />
        <EmptyState
          titulo="Cadastro da organização pendente"
          descricao="Informe documento, cidade e chave Pix para liberar o painel completo."
          icone={<Building2 className="h-7 w-7" />}
          acao={
            <Link to="/painel/organizacao" className={buttonClasses("primario", "md")}>
              Preencher dados da organização
              <ArrowRight className="h-4 w-4" />
            </Link>
          }
        />
      </div>
    );
  }

  const campanhas = campanhasQuery.data ?? [];
  const ativas = campanhas.filter((c) => c.status === "ATIVA");
  const arrecadado = campanhas.reduce((soma, c) => soma + Number(c.saldoInformado), 0);
  const meta = ativas.reduce((soma, c) => soma + Number(c.meta), 0);
  const visitas = campanhas.reduce((soma, c) => soma + c.links.reduce((s, l) => s + l.totalVisitas, 0), 0);
  const recentes = [...campanhas].sort((a, b) => b.criadoEm.localeCompare(a.criadoEm)).slice(0, 4);

  return (
    <div>
      <PageHeader
        titulo={`${horaAgoraSaudacao()}, ${primeiroNome(organizacao.nome)}`}
        subtitulo="Aqui está o resumo das suas campanhas e do impacto gerado até agora."
        acoes={
          <>
            <Link to="/painel/campanhas" className={buttonClasses("contorno", "md")}>
              Minhas campanhas
            </Link>
            <Link to="/painel/campanhas/nova" className={buttonClasses("primario", "md")}>
              <Plus className="h-4 w-4" />
              Nova campanha
            </Link>
          </>
        }
      />

      {!organizacao.verificada && (
        <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-amber-700">
              <ShieldAlert className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[13.5px] font-bold text-amber-900">Sua organização está em verificação</p>
              <p className="text-[12.5px] leading-snug text-amber-900/80">
                Você pode preparar campanhas, mas a publicação será liberada após a verificação dos documentos.
              </p>
            </div>
          </div>
          <Link to="/painel/organizacao" className={buttonClasses("contorno", "sm", "shrink-0")}>
            Revisar dados
          </Link>
        </div>
      )}

      {campanhasQuery.isError ? (
        <ErrorState aoTentar={() => void campanhasQuery.refetch()} />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {campanhasQuery.isLoading ? (
              Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 w-full rounded-2xl" />)
            ) : (
              <>
                <StatCard
                  rotulo="Campanhas ativas"
                  valor={formatNumero(ativas.length)}
                  detalhe={`${campanhas.length} campanhas no total`}
                  icone={<Megaphone className="h-5 w-5" />}
                />
                <StatCard
                  rotulo="Arrecadação informada"
                  valor={formatBRL(arrecadado)}
                  detalhe="Somatório do saldo informado por você"
                  icone={<Wallet className="h-5 w-5" />}
                  tom="acento"
                />
                <StatCard
                  rotulo="Meta das ativas"
                  valor={formatBRL(meta)}
                  detalhe="Soma das metas das campanhas ativas"
                  icone={<Target className="h-5 w-5" />}
                />
                <StatCard
                  rotulo="Visitas nos links"
                  valor={formatNumero(visitas)}
                  detalhe="Acessos registrados nas campanhas"
                  icone={<MousePointerClick className="h-5 w-5" />}
                  tom="neutro"
                />
              </>
            )}
          </div>

          <div className="mt-6 grid gap-5 lg:grid-cols-[1.55fr_1fr]">
            <div className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-line px-5 py-4">
                <div>
                  <h2 className="text-[15px] font-bold text-ink">Suas campanhas</h2>
                  <p className="text-[12px] text-muted">Acompanhe o andamento e a arrecadação.</p>
                </div>
                <Link to="/painel/campanhas" className="text-[12px] font-bold text-brand-700 hover:text-brand-800">
                  Ver todas
                </Link>
              </div>

              {campanhasQuery.isLoading ? (
                <div className="space-y-3 p-5">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className="h-20 w-full rounded-xl" />
                  ))}
                </div>
              ) : recentes.length === 0 ? (
                <div className="p-5">
                  <EmptyState
                    titulo="Nenhuma campanha ainda"
                    descricao="Crie sua primeira campanha e comece a receber doações via Pix."
                    icone={<Megaphone className="h-7 w-7" />}
                    acao={
                      <Link to="/painel/campanhas/nova" className={buttonClasses("primario", "md")}>
                        <Plus className="h-4 w-4" /> Criar campanha
                      </Link>
                    }
                  />
                </div>
              ) : (
                <ul className="divide-y divide-line">
                  {recentes.map((campanha) => (
                    <li key={campanha.id}>
                      <Link
                        to={`/painel/campanhas/${campanha.id}`}
                        className="group flex flex-col gap-2 px-5 py-4 transition hover:bg-canvas/60 sm:flex-row sm:items-center sm:gap-4"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="truncate text-[13.5px] font-bold text-ink group-hover:text-brand-700">
                              {campanha.titulo}
                            </p>
                            <StatusCampanhaBadge status={campanha.status} />
                          </div>
                          <div className="mt-2 flex items-center gap-3">
                            <ProgressBar valor={campanha.percentual} tamanho="sm" className="max-w-[220px]" />
                            <span className="shrink-0 text-[11.5px] font-semibold text-muted">
                              {formatPercent(campanha.percentual, 0)}
                            </span>
                          </div>
                          <p className="mt-1 text-[11.5px] text-muted">
                            {formatBRL(campanha.saldoInformado)} de {formatBRL(campanha.meta)}
                          </p>
                        </div>
                        <ArrowRight className="hidden h-4 w-4 shrink-0 text-line-strong transition group-hover:translate-x-0.5 group-hover:text-brand-600 sm:block" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="space-y-5">
              <div className="card p-5">
                <div className="flex items-start gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-100 text-brand-700">
                    {organizacao.verificada ? <BadgeCheck className="h-5 w-5" /> : <ShieldAlert className="h-5 w-5" />}
                  </span>
                  <div>
                    <p className="text-[13.5px] font-bold text-ink">
                      {organizacao.verificada ? "Organização verificada" : "Verificação pendente"}
                    </p>
                    <p className="mt-0.5 text-[12px] leading-snug text-muted">
                      {organizacao.verificada
                        ? "Sua instituição pode publicar campanhas normalmente."
                        : "Nossa equipe está conferindo os dados da instituição."}
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Badge tom={organizacao.verificada ? "sucesso" : "aviso"}>
                    {organizacao.verificada ? <CheckCircle2 className="h-3.5 w-3.5" /> : <ShieldAlert className="h-3.5 w-3.5" />}
                    {organizacao.verificada ? "Verificada" : "Em análise"}
                  </Badge>
                  <Badge tom="neutro">
                    <MapPin className="h-3.5 w-3.5" /> {organizacao.cidade}/{organizacao.uf}
                  </Badge>
                </div>
                <Link
                  to="/painel/organizacao"
                  className="mt-3 inline-flex items-center gap-1 text-[12px] font-bold text-brand-700 hover:text-brand-800"
                >
                  Gerenciar dados <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="card p-5">
                <h2 className="text-[14px] font-bold text-ink">Ações rápidas</h2>
                <div className="mt-3 grid gap-1.5">
                  {[
                    { para: "/painel/campanhas/nova", rotulo: "Criar nova campanha", icone: Plus },
                    { para: "/painel/campanhas", rotulo: "Atualizar saldo", icone: Wallet },
                    { para: "/painel/links", rotulo: "Links rastreáveis", icone: Link2 },
                    { para: "/painel/pontos", rotulo: "Pontos de doação", icone: MapPin },
                    { para: "/painel/organizacao", rotulo: "Dados da organização", icone: Settings },
                  ].map((acao) => (
                    <Link
                      key={acao.para}
                      to={acao.para}
                      className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12.5px] font-semibold text-muted transition hover:bg-canvas hover:text-ink"
                    >
                      <acao.icone className="h-4 w-4 text-brand-600" />
                      {acao.rotulo}
                      <ArrowRight className="ml-auto h-3.5 w-3.5 opacity-40" />
                    </Link>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-brand-200 bg-brand-50 p-4">
                <p className="text-[12.5px] font-bold text-brand-900">Dica de transparência</p>
                <p className="mt-1 text-[12px] leading-relaxed text-brand-900/80">
                  Campanhas com saldo atualizado e atualizações recentes recebem mais confiança de
                  quem doa. Publique fotos e preste contas sempre que possível.
                </p>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
