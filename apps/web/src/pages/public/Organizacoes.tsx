import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  MapPin,
  Search,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import {
  type CampanhaCard,
  type ListaPaginada,
  type OrganizacaoPublica,
} from "@elosocial/shared";
import { api, ApiError, montarQuery } from "../../lib/api";
import { useTitulo } from "../../hooks/useTitulo";
import { Avatar } from "../../components/ui/Avatar";
import { Badge } from "../../components/ui/Badge";
import { Button, buttonClasses } from "../../components/ui/Button";
import { EmptyState, ErrorState } from "../../components/ui/States";
import { Skeleton } from "../../components/ui/Skeleton";
import { CampanhaCardItem } from "../../components/campanha/CampanhaCard";

interface OrganizacaoDetalhe extends OrganizacaoPublica {
  campanhas: CampanhaCard[];
}

export function Organizacoes() {
  useTitulo("Organizações", "Conheça as instituições verificadas que publicam campanhas no EloSocial.");
  const [busca, setBusca] = useState("");

  const orgsQuery = useQuery({
    queryKey: ["organizacoes", busca],
    queryFn: () =>
      api.get<ListaPaginada<OrganizacaoPublica>>(
        `/organizacoes${montarQuery({ q: busca.trim() || undefined, limite: 30 })}`,
      ),
  });

  const total = orgsQuery.data?.meta.total ?? 0;

  return (
    <div>
      <section className="border-b border-line bg-white pattern-mints">
        <div className="shell py-10 sm:py-12">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-100 px-3 py-1 text-[11.5px] font-bold text-brand-700">
                <Users className="h-3.5 w-3.5" /> Instituições parceiras
              </span>
              <h1 className="mt-3 text-[30px] font-extrabold tracking-tight text-ink sm:text-[36px]">
                Organizações que fazem o elo
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
                Instituições reais, com cadastro conferido pela equipe EloSocial. Conheça o trabalho
                de cada uma e apoie as campanhas ativas.
              </p>
            </div>
            <div className="w-full md:w-72">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  className="field h-11 pl-9 pr-8 text-[13px]"
                  placeholder="Buscar organização"
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  aria-label="Buscar organizações"
                />
                {busca && (
                  <button
                    type="button"
                    onClick={() => setBusca("")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted hover:bg-canvas"
                    aria-label="Limpar busca"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="shell py-10">
        {orgsQuery.isLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-48 w-full rounded-2xl" />
            ))}
          </div>
        ) : orgsQuery.isError ? (
          <ErrorState aoTentar={() => void orgsQuery.refetch()} />
        ) : (orgsQuery.data?.dados.length ?? 0) === 0 ? (
          <EmptyState
            titulo="Nenhuma organização encontrada"
            descricao={busca ? "Tente outro nome ou limpe a busca." : "Novas instituições aparecerão aqui em breve."}
            icone={<Building2 className="h-7 w-7" />}
            acao={
              busca ? (
                <Button variante="contorno" onClick={() => setBusca("")}>
                  Limpar busca
                </Button>
              ) : (
                <Link to="/cadastrar?perfil=ORGANIZACAO" className={buttonClasses("primario", "md")}>
                  Cadastrar organização
                </Link>
              )
            }
          />
        ) : (
          <>
            <p className="mb-4 text-[12px] text-muted" aria-live="polite">
              {total} {total === 1 ? "organização" : "organizações"}
            </p>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {orgsQuery.data!.dados.map((org) => (
                <Link
                  key={org.id}
                  to={`/organizacoes/${org.id}`}
                  className="group card flex flex-col p-5 transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lift"
                >
                  <div className="flex items-start justify-between gap-3">
                    <Avatar nome={org.nome} tamanho="lg" />
                    {org.verificada ? (
                      <Badge tom="brand">
                        <BadgeCheck className="h-3.5 w-3.5" /> Verificada
                      </Badge>
                    ) : (
                      <Badge tom="aviso">Em verificação</Badge>
                    )}
                  </div>
                  <h2 className="mt-3 line-clamp-2 text-[16px] font-bold leading-snug text-ink transition group-hover:text-brand-700">
                    {org.nome}
                  </h2>
                  <p className="mt-1 flex items-center gap-1 text-[12px] text-muted">
                    <MapPin className="h-3.5 w-3.5" />
                    {org.cidade}/{org.uf}
                  </p>
                  <p className="mt-2 line-clamp-3 flex-1 text-[12.5px] leading-relaxed text-muted">
                    {org.descricao ?? "Organização parceira do EloSocial."}
                  </p>
                  <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
                    <span className="text-[11.5px] font-semibold text-brand-700">
                      {org.campanhasAtivas} {org.campanhasAtivas === 1 ? "campanha ativa" : "campanhas ativas"}
                    </span>
                    <ArrowRight className="h-4 w-4 text-line-strong transition group-hover:translate-x-0.5 group-hover:text-brand-600" />
                  </div>
                </Link>
              ))}
            </div>
          </>
        )}

        <div className="mt-10 flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line-strong bg-white/60 px-6 py-8 text-center">
          <p className="text-sm font-semibold text-ink">Sua instituição ainda não está aqui?</p>
          <p className="max-w-md text-[13px] text-muted">
            Cadastre-se gratuitamente, passe pela verificação e comece a publicar campanhas.
          </p>
          <Link to="/cadastrar?perfil=ORGANIZACAO" className={buttonClasses("primario", "md", "mt-1")}>
            Quero participar
          </Link>
        </div>
      </div>
    </div>
  );
}

export function OrganizacaoPerfil() {
  const { id = "" } = useParams();

  const orgQuery = useQuery({
    queryKey: ["organizacao", id],
    queryFn: () => api.get<OrganizacaoDetalhe>(`/organizacoes/${id}`),
    enabled: Boolean(id),
    retry: false,
  });

  const org = orgQuery.data;
  useTitulo(org?.nome ?? "Organização", org?.descricao ?? undefined);

  if (orgQuery.isLoading) {
    return (
      <div className="shell py-10">
        <Skeleton className="h-48 w-full rounded-3xl" />
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-72 w-full rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (orgQuery.isError || !org) {
    const naoEncontrada = orgQuery.error instanceof ApiError && orgQuery.error.status === 404;
    return (
      <div className="shell py-16">
        <EmptyState
          titulo={naoEncontrada ? "Organização não encontrada" : "Não foi possível abrir a organização"}
          descricao={naoEncontrada ? "O link pode estar incorreto ou a instituição foi removida." : "Tente novamente em alguns instantes."}
          acao={
            <Link to="/organizacoes" className={buttonClasses("primario", "md")}>
              Ver organizações
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="shell py-8">
      <Link
        to="/organizacoes"
        className="mb-4 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-muted transition hover:text-brand-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Voltar para organizações
      </Link>

      <div className="overflow-hidden rounded-3xl border border-line bg-white shadow-soft">
        <div className="h-20 bg-brand-950 pattern-hero" />
        <div className="px-5 pb-6 sm:px-8">
          <div className="-mt-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="flex items-end gap-4">
              <div className="rounded-2xl border-4 border-white bg-white">
                <Avatar nome={org.nome} tamanho="lg" className="h-20 w-20 text-xl" />
              </div>
              <div className="pb-1">
                <h1 className="flex items-center gap-1.5 text-[24px] font-extrabold leading-tight tracking-tight text-ink sm:text-[28px]">
                  {org.nome}
                  {org.verificada && <BadgeCheck className="h-6 w-6 text-brand-600" />}
                </h1>
                <p className="mt-0.5 flex items-center gap-1 text-[13px] text-muted">
                  <MapPin className="h-4 w-4" />
                  {org.cidade}/{org.uf}
                  <span className="mx-1 text-line-strong">•</span>
                  {org.campanhasAtivas} {org.campanhasAtivas === 1 ? "campanha ativa" : "campanhas ativas"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {org.verificada ? (
                <Badge tom="brand">
                  <ShieldCheck className="h-3.5 w-3.5" /> Cadastro verificado
                </Badge>
              ) : (
                <Badge tom="aviso">Verificação em andamento</Badge>
              )}
            </div>
          </div>

          <p className="mt-5 max-w-3xl whitespace-pre-line text-[14px] leading-relaxed text-muted">
            {org.descricao ?? "Organização parceira do EloSocial, comprometida com causas sociais no Espírito Santo."}
          </p>
        </div>
      </div>

      <div className="mt-10">
        <h2 className="text-[22px] font-extrabold tracking-tight text-ink">Campanhas ativas</h2>
        <p className="mt-1 text-sm text-muted">Escolha uma causa desta instituição para apoiar.</p>

        {org.campanhas.length === 0 ? (
          <div className="mt-5">
            <EmptyState
              titulo="Nenhuma campanha ativa no momento"
              descricao="Volte em breve ou conheça outras organizações parceiras."
              acao={
                <Link to="/" className={buttonClasses("contorno", "md")}>
                  Ver todas as campanhas
                </Link>
              }
            />
          </div>
        ) : (
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {org.campanhas.map((campanha) => (
              <CampanhaCardItem key={campanha.id} campanha={campanha} />
            ))}
          </div>
        )}
      </div>

      <div className="mt-10 flex items-start gap-3 rounded-2xl border border-brand-200 bg-brand-50 p-5">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" />
        <p className="text-[12.5px] leading-relaxed text-brand-900/85">
          A verificação do EloSocial confere os documentos da instituição, mas não audita cada
          campanha. Leia as atualizações e, em caso de dúvida, entre em contato diretamente com a
          organização antes de doar.
        </p>
      </div>
    </div>
  );
}
