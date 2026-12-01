import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Crosshair,
  MapPin,
  Navigation,
  Package,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  ITENS_DOACAO,
  ITEM_DOACAO_LABEL,
  formatNumero,
  type ItemDoacao,
  type PontoDoacaoDTO,
} from "@elosocial/shared";
import { api } from "../../lib/api";
import { useTitulo } from "../../hooks/useTitulo";
import { useToast } from "../../components/ui/Toast";
import { Chip } from "../../components/ui/Chip";
import { Button } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import { EmptyState, ErrorState } from "../../components/ui/States";
import { Skeleton } from "../../components/ui/Skeleton";
import { MapaPontos } from "../../components/mapa/MapaPontos";
import { cn, distanciaKm, formatarDistancia } from "../../lib/utils";

export function Mapa() {
  useTitulo("Mapa de doação", "Encontre pontos de coleta de alimentos, roupas, higiene e outros itens perto de você no Espírito Santo.");
  const { mostrar } = useToast();
  const [searchParams] = useSearchParams();

  const [busca, setBusca] = useState(searchParams.get("cidade") ?? "");
  const [item, setItem] = useState<ItemDoacao | null>(null);
  const [selecionado, setSelecionado] = useState<string | null>(null);
  const [localizacao, setLocalizacao] = useState<{ latitude: number; longitude: number } | null>(null);
  const [buscandoLocal, setBuscandoLocal] = useState(false);
  const [abaMobile, setAbaMobile] = useState<"mapa"|"lista">("mapa");

  const pontosQuery = useQuery({
    queryKey: ["pontos-doacao"],
    queryFn: () => api.get<PontoDoacaoDTO[]>("/pontos-doacao"),
  });

  const pontos = useMemo(() => {
    let lista = pontosQuery.data ?? [];
    const termo = busca.trim().toLowerCase();

    if (termo) {
      lista = lista.filter(
        (p) =>
          p.nome.toLowerCase().includes(termo) ||
          p.endereco.toLowerCase().includes(termo) ||
          p.cidade.toLowerCase().includes(termo) ||
          (p.organizacao?.nome ?? "").toLowerCase().includes(termo),
      );
    }

    if (item) {
      lista = lista.filter(
        (p) =>
          p.itensAceitos.includes(item) ||
          (item === "ROUPAS" && p.itensAceitos.includes("COBERTORES")),
      );
    }

    if (localizacao) {
      lista = [...lista].sort(
        (a, b) =>
          distanciaKm(localizacao.latitude, localizacao.longitude, a.latitude, a.longitude) -
          distanciaKm(localizacao.latitude, localizacao.longitude, b.latitude, b.longitude),
      );
    }

    return lista;
  }, [pontosQuery.data, busca, item, localizacao]);

  function obterLocalizacao() {
    if (!("geolocation" in navigator)) {
      mostrar("Seu navegador não permite localização.", "erro");
      return;
    }
    setBuscandoLocal(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocalizacao({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
        setBuscandoLocal(false);
        mostrar("Pontos ordenados pela distância até você.", "sucesso");
      },
      () => {
        setBuscandoLocal(false);
        mostrar("Não foi possível obter sua localização. Verifique a permissão.", "erro");
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300_000 },
    );
  }

  const total = pontosQuery.data?.length ?? 0;
  const cidades = new Set((pontosQuery.data ?? []).map((p) => p.cidade)).size;

  return (
    <div>
      <section className="border-b border-line bg-white pattern-mints">
        <div className="shell py-9">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-100 px-3 py-1 text-[11.5px] font-bold text-brand-700">
                <MapPin className="h-3.5 w-3.5" /> Doação de itens
              </span>
              <h1 className="mt-3 text-[30px] font-extrabold tracking-tight text-ink sm:text-[36px]">
                Encontre um ponto perto de você
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
                Veja os locais que recebem doações, os itens aceitos em cada um e trace a rota.
                Os dados são mantidos pelas próprias instituições.
              </p>
            </div>
            <div className="flex gap-6">
              <div>
                <p className="text-2xl font-extrabold text-ink">{formatNumero(total)}</p>
                <p className="text-[11.5px] text-muted">pontos de coleta</p>
              </div>
              <div className="border-l border-line pl-6">
                <p className="text-2xl font-extrabold text-ink">{formatNumero(cidades)}</p>
                <p className="text-[11.5px] text-muted">cidades atendidas</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="shell py-6">
        <div className="grid gap-5 lg:grid-cols-[390px_minmax(0,1fr)]">
          <div className="order-2 lg:order-1">
            <div className="card p-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  className="field h-10 py-0 pl-9 pr-8 text-[13px]"
                  placeholder="Cidade, endereço ou instituição"
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  aria-label="Filtrar pontos de doação"
                />
                {busca && (
                  <button
                    type="button"
                    onClick={() => setBusca("")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted hover:bg-canvas"
                    aria-label="Limpar filtro"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <Button
                variante={localizacao ? "suave" : "contorno"}
                tamanho="sm"
                className="mt-2.5 w-full"
                onClick={obterLocalizacao}
                carregando={buscandoLocal}
                icone={localizacao ? <ShieldCheck className="h-4 w-4" /> : <Crosshair className="h-4 w-4" />}
              >
                {localizacao ? "Ordenado pela sua localização" : "Usar minha localização"}
              </Button>

              <div className="mt-3.5">
                <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-muted">Itens aceitos</p>
                <div className="flex flex-wrap gap-1.5">
                  <Chip
                    ativo={!item}
                    onClick={() => setItem(null)}
                    className="px-2.5 py-1.5 text-[11.5px]"
                  >
                    Todos
                  </Chip>
                  {ITENS_DOACAO.map((it) => (
                    <Chip
                      key={it}
                      ativo={item === it}
                      onClick={() => setItem(item === it ? null : it)}
                      className="px-2.5 py-1.5 text-[11.5px]"
                    >
                      {ITEM_DOACAO_LABEL[it]}
                    </Chip>
                  ))}
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-[12px] text-muted">
                <span>
                  {pontos.length} {pontos.length === 1 ? "ponto encontrado" : "pontos encontrados"}
                </span>
                {(busca || item) && (
                  <button
                    type="button"
                    className="font-semibold text-brand-700 hover:text-brand-800"
                    onClick={() => {
                      setBusca("");
                      setItem(null);
                    }}
                  >
                    Limpar filtros
                  </button>
                )}
              </div>
            </div>

            <div className="mt-4 space-y-3 lg:max-h-[calc(100vh-21rem)] lg:overflow-y-auto lg:pr-1">
              {pontosQuery.isLoading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-36 w-full rounded-2xl" />
                ))
              ) : pontosQuery.isError ? (
                <ErrorState aoTentar={() => void pontosQuery.refetch()} />
              ) : pontos.length === 0 ? (
                <EmptyState
                  titulo="Nenhum ponto encontrado"
                  descricao="Ajuste os filtros ou tente outra cidade."
                  icone={<Package className="h-7 w-7" />}
                  acao={
                    <Button
                      variante="contorno"
                      onClick={() => {
                        setBusca("");
                        setItem(null);
                      }}
                    >
                      Limpar filtros
                    </Button>
                  }
                />
              ) : (
                pontos.map((ponto) => {
                  const distancia = localizacao
                    ? distanciaKm(localizacao.latitude, localizacao.longitude, ponto.latitude, ponto.longitude)
                    : null;
                  const ativo = selecionado === ponto.id;
                  return (
                    <article
                      key={ponto.id}
                      className={cn(
                        "overflow-hidden rounded-2xl border bg-white transition",
                        ativo
                          ? "border-brand-400 shadow-[0_0_0_3px_rgba(15,107,94,0.12)]"
                          : "border-line hover:border-brand-200 hover:shadow-soft",
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => setSelecionado(ponto.id)}
                        className="block w-full px-4 pb-3 pt-4 text-left"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h2 className="truncate text-[14.5px] font-bold text-ink">{ponto.nome}</h2>
                            <p className="mt-0.5 flex items-center gap-1 text-[11.5px] text-muted">
                              <span className="truncate">{ponto.organizacao?.nome ?? "Organização"}</span>
                              {ponto.organizacao?.verificada && (
                                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-brand-600" />
                              )}
                            </p>
                          </div>
                          {distancia !== null ? (
                            <span className="shrink-0 rounded-full bg-brand-100 px-2 py-0.5 text-[10.5px] font-bold text-brand-700">
                              {formatarDistancia(distancia)}
                            </span>
                          ) : (
                            <Badge tom="neutro" className="shrink-0 text-[10.5px]">
                              {ponto.cidade}/{ponto.uf}
                            </Badge>
                          )}
                        </div>

                        <p className="mt-2 flex items-start gap-1 text-[12px] leading-snug text-muted">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span className="line-clamp-2">
                            {ponto.endereco} — {ponto.cidade}/{ponto.uf}
                          </span>
                        </p>
                        <p className="mt-1 text-[11.5px] text-muted">{ponto.horario}</p>

                        <div className="mt-2 flex flex-wrap gap-1">
                          {ponto.itensAceitos.slice(0, 4).map((it) => (
                            <span
                              key={it}
                              className="rounded-full bg-canvas px-2 py-0.5 text-[10.5px] font-medium text-muted"
                            >
                              {ITEM_DOACAO_LABEL[it]}
                            </span>
                          ))}
                          {ponto.itensAceitos.length > 4 && (
                            <span className="rounded-full bg-canvas px-2 py-0.5 text-[10.5px] font-medium text-muted">
                              +{ponto.itensAceitos.length - 4}
                            </span>
                          )}
                        </div>
                      </button>

                      <div className="flex items-center gap-2 border-t border-line bg-canvas/60 px-4 py-2">
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${ponto.latitude},${ponto.longitude}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11.5px] font-bold text-brand-700 hover:text-brand-800"
                        >
                          <Navigation className="h-3.5 w-3.5" />
                          Traçar rota
                        </a>
                        {ponto.campanhaSlug && (
                          <Link
                            to={`/c/${ponto.campanhaSlug}`}
                            className="ml-auto inline-flex items-center gap-1 text-[11.5px] font-semibold text-muted hover:text-ink"
                          >
                            Campanha
                          </Link>
                        )}
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </div>

          <div className={cn("order-1 lg:order-2", abaMobile!=="mapa" && "hidden lg:block")}>
            <div className="sticky top-20 overflow-hidden rounded-3xl border border-line bg-white shadow-soft">
              <div className="h-[360px] sm:h-[440px] lg:h-[calc(100vh-7rem)]">
                {pontosQuery.isLoading ? (
                  <div className="flex h-full items-center justify-center bg-canvas">
                    <div className="flex flex-col items-center gap-2 text-muted">
                      <Skeleton className="h-14 w-14 rounded-full" />
                      <p className="text-sm">Carregando mapa…</p>
                    </div>
                  </div>
                ) : (
                  <MapaPontos pontos={pontos} selecionadoId={selecionado} aoSelecionar={setSelecionado} />
                )}
              </div>
              <div className="pointer-events-none absolute bottom-4 left-4 rounded-xl border border-line bg-white/95 px-3 py-2 text-[11px] text-muted shadow-soft backdrop-blur">
                <p className="flex items-center gap-1.5 font-semibold text-ink">
                  <span className="h-2.5 w-2.5 rounded-full bg-accent-500 ring-2 ring-white" />
                  Ponto de coleta
                </p>
                <p className="mt-0.5">Toque em um pino para ver os detalhes.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
