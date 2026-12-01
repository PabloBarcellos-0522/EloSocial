import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Heart,
  MapPin,
  QrCode,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  X,
} from "lucide-react";
import {
  CATEGORIAS,
  CATEGORIA_LABEL,
  formatBRL,
  formatNumero,
  formatPercent,
  type CampanhaCard,
  type EstatisticasDTO,
  type ListaPaginada,
  type OrganizacaoPublica,
} from "@elosocial/shared";
import { api, montarQuery } from "../../lib/api";
import { useTitulo } from "../../hooks/useTitulo";
import { CategoryBadge } from "../../components/ui/Badge";
import { Chip } from "../../components/ui/Chip";
import { ProgressBar } from "../../components/ui/ProgressBar";
import { Button, buttonClasses } from "../../components/ui/Button";
import { CampanhaCardItem } from "../../components/campanha/CampanhaCard";
import { CampanhaImagem } from "../../components/campanha/CampanhaImagem";
import { CATEGORIA_ICONE } from "../../components/campanha/categorias";
import { SkeletonGrid, Skeleton } from "../../components/ui/Skeleton";
import { EmptyState, ErrorState } from "../../components/ui/States";
import { Avatar } from "../../components/ui/Avatar";
import { textoPrazo } from "../../lib/utils";

type Ordem = "recentes" | "progresso" | "encerrando";

export function Home() {
  useTitulo("Doação direta para quem precisa", "Encontre campanhas sociais verificadas no Espírito Santo e doe via Pix direto para a instituição, sem intermediários e sem taxas.");
  const [searchParams, setSearchParams] = useSearchParams();
  const categoria = (searchParams.get("categoria") as any) || null;
  const ordem = (searchParams.get("ordem") as Ordem) || "recentes";
  const busca = searchParams.get("q") || "";
  const [pagina, setPagina] = useState(1);
  const [acumuladas, setAcumuladas] = useState<CampanhaCard[]>([]);

  function atualizarParams(patch: Record<string, string | null>) {
    const next = new URLSearchParams(searchParams);
    Object.entries(patch).forEach(([k, v]) => { if (!v) next.delete(k); else next.set(k, v); });
    setSearchParams(next);
    setPagina(1);
    setAcumuladas([]);
  }

  const campanhasQuery = useQuery({
    queryKey: ["campanhas", categoria, ordem, busca, pagina],
    queryFn: () =>
      api.get<ListaPaginada<CampanhaCard>>(
        `/campanhas${montarQuery({ categoria: categoria ?? undefined, ordem, q: busca || undefined, pagina, limite: 12 })}`,
      ),
  });

  const destaqueQuery = useQuery({
    queryKey: ["campanha-destaque"],
    queryFn: () => api.get<ListaPaginada<CampanhaCard>>("/campanhas?limite=1&ordem=progresso"),
  });

  const statsQuery = useQuery({
    queryKey: ["estatisticas"],
    queryFn: () => api.get<EstatisticasDTO>("/public/estatisticas"),
  });

  const orgsQuery = useQuery({
    queryKey: ["organizacoes-home"],
    queryFn: () => api.get<ListaPaginada<OrganizacaoPublica>>("/organizacoes?limite=6"),
  });

  const destaque = destaqueQuery.data?.dados[0];
  const estatisticas = statsQuery.data;

  useEffect(() => {
    const dados = campanhasQuery.data?.dados ?? [];
    setAcumuladas((prev) => (pagina === 1 ? dados : [...prev.filter((p) => !dados.some((d) => d.id === p.id)), ...dados]));
  }, [campanhasQuery.data, pagina]);

  const filtradas = acumuladas;
  const temFiltro = Boolean(categoria || busca);
  const total = campanhasQuery.data?.meta.total ?? filtradas.length;
  const temMais = filtradas.length < total;

  return (
    <>
      <section className="pattern-hero relative overflow-hidden text-white">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage: "radial-gradient(circle, #fff 1px, transparent 1px)",
            backgroundSize: "26px 26px",
          }}
        />
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full border-[40px] border-white/5" />
        <div className="pointer-events-none absolute -bottom-32 left-1/4 h-72 w-72 rounded-full bg-accent-500/20 blur-3xl" />

        <div className="shell relative grid items-center gap-12 py-14 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-[12px] font-semibold backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-accent-300" />
              Doação direta, transparente e sem taxas
            </span>
            <h1 className="mt-5 max-w-xl text-[38px] font-extrabold leading-[1.06] tracking-tight sm:text-[52px]">
              Toda ajuda <span className="text-accent-300">encontra seu caminho.</span>
            </h1>
            <p className="mt-5 max-w-lg text-[15.5px] leading-relaxed text-brand-100/90 sm:text-base">
              O EloSocial conecta você a campanhas de instituições verificadas no Espírito Santo.
              Escolha uma causa, gere o Pix e acompanhe o impacto — direto para quem precisa.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <a href="#campanhas" className={buttonClasses("acento", "lg", "w-full sm:w-auto")}>
                Encontrar campanhas
                <ArrowRight className="h-4 w-4" />
              </a>
              <Link to="/mapa" className={buttonClasses("contorno", "lg", "w-full border-white/25 bg-white/10 text-white hover:border-white/40 hover:bg-white/20 active:bg-white/25 sm:w-auto")}>
                <MapPin className="h-4 w-4" />
                Ver mapa de doação
              </Link>
            </div>

            <div className="mt-8 grid max-w-md grid-cols-3 divide-x divide-white/15">
              <div className="pr-4">
                <p className="text-2xl font-extrabold">{estatisticas ? formatNumero(estatisticas.campanhasAtivas) : "—"}</p>
                <p className="mt-0.5 text-[11.5px] leading-tight text-brand-200/80">campanhas ativas</p>
              </div>
              <div className="px-4">
                <p className="text-2xl font-extrabold">{estatisticas ? formatNumero(estatisticas.instituicoes) : "—"}</p>
                <p className="mt-0.5 text-[11.5px] leading-tight text-brand-200/80">instituições verificadas</p>
              </div>
              <div className="pl-4">
                <p className="text-2xl font-extrabold">{estatisticas ? formatNumero(estatisticas.pontosNoMapa) : "—"}</p>
                <p className="mt-0.5 text-[11.5px] leading-tight text-brand-200/80">pontos de coleta</p>
              </div>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-md animate-fade-up [animation-delay:120ms]">
            {destaque ? (
              <div className="overflow-hidden rounded-3xl bg-white p-3 text-ink shadow-[0_30px_70px_-30px_rgba(3,20,18,0.7)]">
                <div className="relative">
                  <CampanhaImagem campanha={destaque} className="h-44 w-full rounded-2xl" />
                  <div className="absolute left-3 top-3">
                    <CategoryBadge categoria={destaque.categoria} />
                  </div>
                  <div className="absolute right-3 top-3 rounded-full bg-white/92 px-2.5 py-1 text-[11px] font-bold text-brand-700 backdrop-blur">
                    Em destaque
                  </div>
                </div>
                <div className="p-4">
                  <p className="flex items-center gap-1.5 text-[12px] font-medium text-muted">
                    <span className="truncate">{destaque.organizacao?.nome ?? "Organização"}</span>
                    {destaque.organizacao.verificada && (
                      <BadgeCheck className="h-4 w-4 shrink-0 text-brand-600" />
                    )}
                  </p>
                  <h2 className="mt-1 line-clamp-2 text-[17px] font-bold leading-snug">{destaque.titulo}</h2>
                  <div className="mt-3">
                    <div className="mb-1.5 flex items-end justify-between">
                      <p className="text-sm font-extrabold">{formatBRL(destaque.saldoInformado)}</p>
                      <span className="text-[12px] font-bold text-accent-700">{formatPercent(destaque.percentual, 0)}</span>
                    </div>
                    <ProgressBar valor={destaque.percentual} tamanho="sm" />
                    <p className="mt-1.5 text-[11.5px] text-muted">
                      de {formatBRL(destaque.meta)} · {textoPrazo(destaque.dataFim)}
                    </p>
                  </div>
                  <Link
                    to={`/c/${destaque.slug}`}
                    className={buttonClasses("primario", "md", "mt-4 w-full")}
                  >
                    <Heart className="h-4 w-4" />
                    Apoiar esta campanha
                  </Link>
                </div>
              </div>
            ) : (
              <div className="rounded-3xl bg-white p-3 shadow-2xl">
                <Skeleton className="h-44 w-full rounded-2xl" />
                <div className="space-y-3 p-4">
                  <Skeleton className="h-3 w-32" />
                  <Skeleton className="h-5 w-full" />
                  <Skeleton className="h-2 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
              </div>
            )}

            <div className="absolute -bottom-5 -left-4 hidden items-center gap-2 rounded-2xl border border-line bg-white px-3.5 py-2.5 text-ink shadow-lift sm:flex">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-100 text-brand-700">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div className="leading-tight">
                <p className="text-[12px] font-bold">Pix direto</p>
                <p className="text-[10.5px] text-muted">Sem intermediários</p>
              </div>
            </div>
            <div className="absolute -right-3 -top-4 hidden items-center gap-1.5 rounded-full bg-accent-500 px-3 py-1.5 text-[11px] font-bold text-white shadow-lg sm:flex">
              <QrCode className="h-3.5 w-3.5" />
              0% de taxa
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-line bg-white">
        <div className="shell grid gap-4 py-6 sm:grid-cols-3">
          {[
            { icone: ShieldCheck, titulo: "Instituições verificadas", texto: "Cadastro conferido antes da publicação." },
            { icone: QrCode, titulo: "Pix direto para a causa", texto: "O valor vai para a conta da instituição." },
            { icone: Heart, titulo: "Transparência de verdade", texto: "Atualizações e saldo informados pela organização." },
          ].map((item) => (
            <div key={item.titulo} className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-100 text-brand-700">
                <item.icone className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[13.5px] font-bold text-ink">{item.titulo}</p>
                <p className="text-[12.5px] leading-snug text-muted">{item.texto}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="campanhas" className="shell scroll-mt-24 py-14">
        <div className="flex flex-col gap-5">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-[12px] font-bold uppercase tracking-wider text-accent-700">Campanhas ativas</p>
              <h2 className="mt-1 text-[28px] font-extrabold tracking-tight text-ink sm:text-[32px]">
                Escolha uma causa para apoiar
              </h2>
              <p className="mt-1.5 max-w-xl text-sm text-muted">
                Cada campanha é publicada por uma instituição real. Você escolhe o valor e doa com Pix.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1 md:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  className="field h-10 py-0 pl-9 text-[13px]"
                  placeholder="Buscar campanha ou cidade"
                  value={busca}
                  onChange={(e) => atualizarParams({ q: e.target.value || null })}
                  aria-label="Buscar campanhas"
                />
                {busca && (
                  <button
                    type="button"
                    onClick={() => atualizarParams({ q: null })}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted hover:bg-canvas"
                    aria-label="Limpar busca"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <select
                value={ordem}
                onChange={(e) => atualizarParams({ ordem: e.target.value })}
                className="field h-10 w-auto py-0 pr-8 text-[13px] font-semibold"
                aria-label="Ordenar campanhas"
              >
                <option value="recentes">Mais recentes</option>
                <option value="progresso">Mais próximas da meta</option>
                <option value="encerrando">Encerrando primeiro</option>
              </select>
            </div>
          </div>

          <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            <Chip ativo={!categoria} onClick={() => atualizarParams({ categoria: null })}>
              Todas
            </Chip>
            {CATEGORIAS.map((cat) => {
              const Icone = CATEGORIA_ICONE[cat];
              return (
                <Chip key={cat} ativo={categoria === cat} onClick={() => atualizarParams({ categoria: cat })}>
                  <Icone className="h-3.5 w-3.5" />
                  {CATEGORIA_LABEL[cat]}
                </Chip>
              );
            })}
          </div>
        </div>

        <div className="mt-7">
          {campanhasQuery.isLoading ? (
            <SkeletonGrid quantidade={6} />
          ) : campanhasQuery.isError ? (
            <ErrorState aoTentar={() => void campanhasQuery.refetch()} />
          ) : filtradas.length === 0 ? (
            <EmptyState
              titulo={temFiltro ? "Nenhuma campanha com esses filtros" : "Nenhuma campanha ativa agora"}
              descricao={
                temFiltro
                  ? "Tente outra categoria ou limpe a busca para ver todas as causas."
                  : "Assim que novas campanhas forem publicadas, elas aparecerão aqui."
              }
              acao={
                temFiltro ? (
                  <Button
                    variante="contorno"
                    onClick={() => atualizarParams({ categoria: null, q: null, ordem: "recentes" })}
                  >
                    Limpar filtros
                  </Button>
                ) : (
                  <Link to="/organizacoes" className={buttonClasses("contorno", "md")}>
                    Conhecer organizações
                  </Link>
                )
              }
            />
          ) : (
            <>
              <p className="mb-3 text-[12px] text-muted" aria-live="polite">
                {filtradas.length} {filtradas.length === 1 ? "campanha encontrada" : "campanhas encontradas"}
              </p>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {filtradas.map((campanha) => (
                  <CampanhaCardItem key={campanha.id} campanha={campanha} />
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      <section className="bg-white py-16">
        <div className="shell">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-[12px] font-bold uppercase tracking-wider text-accent-700">Simples assim</p>
            <h2 className="mt-1 text-[28px] font-extrabold tracking-tight text-ink sm:text-[32px]">
              Como funciona a doação
            </h2>
            <p className="mt-2 text-sm text-muted">
              Sem cadastro complicado, sem taxa e sem dinheiro passando pela plataforma.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {[
              {
                passo: "01",
                icone: Search,
                titulo: "Encontre uma causa",
                texto: "Navegue por campanhas verificadas, filtre por categoria e conheça a história de cada instituição.",
              },
              {
                passo: "02",
                icone: QrCode,
                titulo: "Gere o Pix e doe",
                texto: "Escolha o valor, copie o código Pix ou leia o QR Code. O dinheiro cai direto na conta da organização.",
              },
              {
                passo: "03",
                icone: TrendingUp,
                titulo: "Acompanhe o impacto",
                texto: "Veja atualizações, fotos e o saldo informado pela instituição. Transparência do início ao fim.",
              },
            ].map((item) => (
              <div key={item.passo} className="relative rounded-2xl border border-line bg-canvas/60 p-6">
                <span className="absolute right-5 top-4 text-[40px] font-extrabold leading-none text-brand-100">
                  {item.passo}
                </span>
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-600 text-white">
                  <item.icone className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-[16px] font-bold text-ink">{item.titulo}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{item.texto}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 text-center">
            <Link to="/como-funciona" className="inline-flex items-center gap-1.5 text-[13px] font-bold text-brand-700 hover:text-brand-800">
              Entenda todos os detalhes
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <section className="shell py-14">
        <div className="overflow-hidden rounded-3xl border border-line bg-white shadow-soft">
          <div className="grid items-center gap-0 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="p-7 sm:p-10">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-100 px-3 py-1 text-[11.5px] font-bold text-brand-700">
                <MapPin className="h-3.5 w-3.5" /> Doação de itens
              </span>
              <h2 className="mt-4 text-[26px] font-extrabold tracking-tight text-ink sm:text-[30px]">
                Prefere doar pessoalmente?
              </h2>
              <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted">
                Encontre pontos de coleta perto de você, veja quais itens cada local aceita e trace
                a rota até a instituição. São {estatisticas ? formatNumero(estatisticas.pontosNoMapa) : "dezenas de"} pontos espalhados pelo Espírito Santo.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {["Alimentos", "Higiene", "Roupas", "Cobertores", "Brinquedos", "Ração"].map((item) => (
                  <span key={item} className="rounded-full border border-line bg-canvas px-2.5 py-1 text-[11.5px] font-semibold text-muted">
                    {item}
                  </span>
                ))}
              </div>
              <Link to="/mapa" className={buttonClasses("primario", "md", "mt-6")}>
                <MapPin className="h-4 w-4" />
                Abrir mapa de doação
              </Link>
            </div>

            <div className="relative min-h-[280px] overflow-hidden bg-brand-950 p-6 pattern-mints">
              <div
                className="absolute inset-0 opacity-20"
                style={{
                  backgroundImage:
                    "linear-gradient(rgba(255,255,255,0.18) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.18) 1px, transparent 1px)",
                  backgroundSize: "38px 38px",
                }}
              />
              {[
                { cidade: "Vitória", top: "18%", left: "20%" },
                { cidade: "Vila Velha", top: "52%", left: "48%" },
                { cidade: "Serra", top: "30%", left: "66%" },
                { cidade: "Cariacica", top: "72%", left: "26%" },
              ].map((pino, i) => (
                <div
                  key={pino.cidade}
                  className="absolute flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1.5 text-[11px] font-bold text-brand-800 shadow-lg"
                  style={{ top: pino.top, left: pino.left, animationDelay: `${i * 120}ms` }}
                >
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-accent-500 text-white">
                    <MapPin className="h-3 w-3" />
                  </span>
                  {pino.cidade}
                </div>
              ))}
              <div className="absolute bottom-5 left-6 right-6 rounded-2xl bg-white/10 p-3 text-white backdrop-blur">
                <p className="text-[12px] font-semibold">+ {estatisticas ? formatNumero(estatisticas.pontosNoMapa) : "20"} pontos ativos</p>
                <p className="text-[11px] text-brand-100/80">Distância calculada a partir do seu CEP.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="shell pb-14">
        <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-[12px] font-bold uppercase tracking-wider text-accent-700">Quem faz acontecer</p>
            <h2 className="mt-1 text-[26px] font-extrabold tracking-tight text-ink sm:text-[30px]">
              Instituições verificadas
            </h2>
            <p className="mt-1 text-sm text-muted">Organizações reais, com cadastro conferido pela equipe EloSocial.</p>
          </div>
          <Link to="/organizacoes" className={buttonClasses("contorno", "md")}>
            Ver todas
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {orgsQuery.isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-full rounded-2xl" />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(orgsQuery.data?.dados ?? []).map((org) => (
              <Link
                key={org.id}
                to={`/organizacoes/${org.id}`}
                className="group flex items-center gap-3 rounded-2xl border border-line bg-white p-4 transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-soft"
              >
                <Avatar nome={org.nome} tamanho="lg" />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1 truncate text-[14px] font-bold text-ink">
                    <span className="truncate">{org.nome}</span>
                    {org.verificada && <BadgeCheck className="h-4 w-4 shrink-0 text-brand-600" />}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-[12px] text-muted">
                    <MapPin className="h-3.5 w-3.5" />
                    {org.cidade}/{org.uf}
                  </p>
                  <p className="mt-1 text-[11.5px] font-semibold text-brand-700">
                    {org.campanhasAtivas} {org.campanhasAtivas === 1 ? "campanha ativa" : "campanhas ativas"}
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-line-strong transition group-hover:translate-x-0.5 group-hover:text-brand-600" />
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="shell pb-16">
        <div className="relative overflow-hidden rounded-3xl bg-brand-950 px-7 py-10 text-white sm:px-12">
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full border-[36px] border-white/5" />
          <div className="pointer-events-none absolute bottom-0 right-1/3 h-40 w-40 rounded-full bg-accent-500/20 blur-3xl" />
          <div className="relative grid items-center gap-6 lg:grid-cols-[1fr_auto]">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11.5px] font-bold text-brand-100">
                <CheckCircle2 className="h-3.5 w-3.5 text-accent-300" /> Gratuito para instituições
              </span>
              <h2 className="mt-3 max-w-xl text-[26px] font-extrabold leading-tight tracking-tight sm:text-[32px]">
                Sua instituição também pode fazer parte do Elo.
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-brand-100/85">
                Crie sua página, publique campanhas, receba Pix direto e acompanhe as métricas dos
                seus links de divulgação. Sem mensalidade e sem comissão.
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row lg:flex-col">
              <Link to="/cadastrar?perfil=ORGANIZACAO" className={buttonClasses("acento", "lg")}>
                Cadastrar organização
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/como-funciona" className={buttonClasses("contorno", "lg", "border-white/25 bg-white/5 text-white hover:border-white/40 hover:bg-white/10")}>
                Saber mais
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
