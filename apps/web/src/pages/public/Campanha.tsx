import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Ban,
  CalendarDays,
  CheckCircle2,
  Flag,
  Heart,
  MapPin,
  Package,
  QrCode,
  Share2,
  ShieldCheck,
  Target,
  Users,
} from "lucide-react";
import {
  formatBRL,
  formatDataLonga,
  formatPercent,
  tempoRelativo,
  type CampanhaCard,
  type CampanhaPublica,
  type OrganizacaoPublica,
} from "@elosocial/shared";
import { api, ApiError } from "../../lib/api";
import { useTitulo } from "../../hooks/useTitulo";
import { useToast } from "../../components/ui/Toast";
import { CategoryBadge } from "../../components/ui/Badge";
import { ProgressBar } from "../../components/ui/ProgressBar";
import { Button, buttonClasses } from "../../components/ui/Button";
import { Avatar } from "../../components/ui/Avatar";
import { TelaCarregando } from "../../components/ui/Spinner";
import { EmptyState } from "../../components/ui/States";
import { CampanhaImagem } from "../../components/campanha/CampanhaImagem";
import { PixDialog } from "../../components/campanha/PixDialog";
import { DenunciaDialog } from "../../components/campanha/DenunciaDialog";
import { cn, copiarTexto, textoPrazo } from "../../lib/utils";

interface OrganizacaoDetalhe extends OrganizacaoPublica {
  campanhas: CampanhaCard[];
}

const VALORES = [25, 50, 100, 200];

export function Campanha() {
  const { slug = "" } = useParams();
  const [searchParams] = useSearchParams();
  const src = searchParams.get("src");
  const { mostrar } = useToast();

  const [valor, setValor] = useState(50);
  const [pixAberto, setPixAberto] = useState(false);
  const [denunciaAberto, setDenunciaAberto] = useState(false);

  const campanhaQuery = useQuery({
    queryKey: ["campanha", slug],
    queryFn: () => api.get<CampanhaPublica>(`/campanhas/${slug}`),
    retry: false,
  });

  const campanha = campanhaQuery.data;

  const orgQuery = useQuery({
    queryKey: ["organizacao", campanha?.organizacao.id],
    queryFn: () => api.get<OrganizacaoDetalhe>(`/organizacoes/${campanha!.organizacao.id}`),
    enabled: Boolean(campanha?.organizacao.id),
  });

  useTitulo(
    campanha?.titulo ?? "Campanha",
    campanha?.descricao ? campanha.descricao.slice(0, 155) : undefined,
  );

  useEffect(() => {
    if (!campanha) return;
    const chave = `elo:visita:${campanha.slug}:${src ?? "dir"}`;
    try {
      if (sessionStorage.getItem(chave)) return;
      sessionStorage.setItem(chave, "1");
    } catch {
      // sessão indisponível — segue com o registro
    }
    void api.post(`/public/campanhas/${campanha.slug}/visitas`, { src }).catch(() => undefined);
  }, [campanha, src]);

  async function compartilhar() {
    if (!campanha) return;
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: campanha.titulo, text: campanha.descricao.slice(0, 120), url });
        return;
      } catch {
        // usuário cancelou ou API indisponível
      }
    }
    const ok = await copiarTexto(url);
    mostrar(ok ? "Link da campanha copiado." : "Não foi possível copiar o link.", ok ? "sucesso" : "erro");
  }

  if (campanhaQuery.isLoading) {
    return (
      <div className="shell py-16">
        <TelaCarregando mensagem="Carregando campanha…" />
      </div>
    );
  }

  if (campanhaQuery.isError || !campanha) {
    const naoEncontrada = campanhaQuery.error instanceof ApiError && campanhaQuery.error.status === 404;
    return (
      <div className="shell py-16">
        <EmptyState
          titulo={naoEncontrada ? "Campanha não encontrada" : "Não foi possível abrir a campanha"}
          descricao={
            naoEncontrada
              ? "Ela pode ter sido encerrada ou removida. Veja outras causas ativas."
              : "Tente novamente em alguns instantes."
          }
          acao={
            <div className="flex gap-2">
              <Link to="/" className={buttonClasses("primario", "md")}>
                Ver campanhas
              </Link>
              {!naoEncontrada && (
                <Button variante="contorno" onClick={() => void campanhaQuery.refetch()}>
                  Tentar novamente
                </Button>
              )}
            </div>
          }
        />
      </div>
    );
  }

  const saldo = Number(campanha.saldoInformado);
  const meta = Number(campanha.meta);
  const faltam = Math.max(0, meta - saldo);
  const prazo = textoPrazo(campanha.dataFim);
  const valorValido = valor >= 1 && valor <= 50_000;
  const org = orgQuery.data;

  return (
    <div className="pb-16">
      <div className="border-b border-line bg-white">
        <div className="shell flex items-center gap-1.5 py-3 text-[12px] text-muted">
          <Link to="/" className="transition hover:text-brand-700">Campanhas</Link>
          <span className="text-line-strong">/</span>
          <span className="truncate">{campanha.titulo}</span>
        </div>
      </div>

      <div className="shell pt-6">
        <Link
          to="/"
          className="mb-4 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-muted transition hover:text-brand-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar para campanhas
        </Link>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="min-w-0">
            <div className="relative overflow-hidden rounded-3xl">
              <CampanhaImagem campanha={campanha} className="h-60 w-full sm:h-80" />
              <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                <CategoryBadge categoria={campanha.categoria} />
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/92 px-2.5 py-1 text-[11.5px] font-semibold text-ink backdrop-blur">
                  <CalendarDays className="h-3.5 w-3.5 text-accent-600" />
                  {prazo}
                </span>
              </div>
            </div>

            <div className="mt-6">
              <h1 className="text-[30px] font-extrabold leading-[1.12] tracking-tight text-ink sm:text-[38px]">
                {campanha.titulo}
              </h1>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <Link
                  to={`/organizacoes/${campanha.organizacao.id}`}
                  className="group flex min-w-0 items-center gap-3"
                >
                  <Avatar nome={campanha.organizacao?.nome ?? "Organização"} />
                  <div className="min-w-0">
                    <p className="flex items-center gap-1 text-[14px] font-bold text-ink group-hover:text-brand-700">
                      <span className="truncate">{campanha.organizacao?.nome ?? "Organização"}</span>
                      {campanha.organizacao.verificada && (
                        <BadgeCheck className="h-4 w-4 shrink-0 text-brand-600" />
                      )}
                    </p>
                    <p className="flex items-center gap-1 text-[12.5px] text-muted">
                      <MapPin className="h-3.5 w-3.5" />
                      {campanha.organizacao.cidade}/{campanha.organizacao.uf}
                      {campanha.organizacao.verificada && <span className="ml-1 text-brand-700">· verificada</span>}
                    </p>
                  </div>
                </Link>

                <div className="flex items-center gap-2">
                  <Button
                    variante="contorno"
                    tamanho="sm"
                    onClick={() => void compartilhar()}
                    icone={<Share2 className="h-4 w-4" />}
                  >
                    Compartilhar
                  </Button>
                  <Button
                    variante="fantasma"
                    tamanho="sm"
                    onClick={() => setDenunciaAberto(true)}
                    icone={<Flag className="h-4 w-4" />}
                  >
                    Denunciar
                  </Button>
                </div>
              </div>

              <section className="mt-8 rounded-2xl border border-line bg-white p-6">
                <h2 className="text-[18px] font-bold text-ink">Sobre a campanha</h2>
                <div className="mt-3 space-y-3 whitespace-pre-line text-[14.5px] leading-relaxed text-ink/90">
                  {campanha.descricao}
                </div>

                <div className="mt-6 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-xl bg-canvas p-3.5">
                    <p className="flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-wide text-muted">
                      <Target className="h-3.5 w-3.5" /> Meta
                    </p>
                    <p className="mt-1 text-[15px] font-extrabold text-ink">{formatBRL(campanha.meta)}</p>
                  </div>
                  <div className="rounded-xl bg-canvas p-3.5">
                    <p className="flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-wide text-muted">
                      <Heart className="h-3.5 w-3.5" /> Arrecadado
                    </p>
                    <p className="mt-1 text-[15px] font-extrabold text-ink">{formatBRL(campanha.saldoInformado)}</p>
                  </div>
                  <div className="rounded-xl bg-canvas p-3.5">
                    <p className="flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-wide text-muted">
                      <CalendarDays className="h-3.5 w-3.5" /> Prazo final
                    </p>
                    <p className="mt-1 text-[15px] font-extrabold text-ink">{formatDataLonga(campanha.dataFim)}</p>
                  </div>
                </div>
              </section>

              <section className="mt-6 rounded-2xl border border-line bg-white p-6">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-[18px] font-bold text-ink">Atualizações</h2>
                  <span className="text-[12px] text-muted">{campanha.atualizacoes.length} publicadas</span>
                </div>

                {campanha.atualizacoes.length === 0 ? (
                  <div className="mt-4 rounded-xl border border-dashed border-line bg-canvas/60 px-4 py-8 text-center">
                    <p className="text-sm font-semibold text-ink">Ainda não há atualizações</p>
                    <p className="mt-1 text-[12.5px] text-muted">
                      A instituição publica novidades e prestações de contas por aqui.
                    </p>
                  </div>
                ) : (
                  <ol className="mt-5 space-y-5 border-l border-line pl-5">
                    {campanha.atualizacoes.map((atualizacao) => (
                      <li key={atualizacao.id} className="relative">
                        <span className="absolute -left-[27px] top-1 grid h-3.5 w-3.5 place-items-center rounded-full border-2 border-white bg-brand-500 ring-1 ring-brand-200" />
                        <p className="text-[11.5px] font-medium text-muted">{tempoRelativo(atualizacao.publicadaEm)}</p>
                        <h3 className="mt-0.5 text-[14.5px] font-bold text-ink">{atualizacao.titulo}</h3>
                        <p className="mt-1 whitespace-pre-line text-[13.5px] leading-relaxed text-muted">
                          {atualizacao.texto}
                        </p>
                        {atualizacao.valorRecebido && (
                          <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-brand-100 px-2.5 py-1 text-[11.5px] font-bold text-brand-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {formatBRL(atualizacao.valorRecebido)} recebidos
                          </p>
                        )}
                        {atualizacao.fotoUrl && (
                          <img
                            src={atualizacao.fotoUrl}
                            alt={`Foto da atualização: ${atualizacao.titulo}`}
                            loading="lazy"
                            className="mt-3 max-h-72 w-full rounded-xl object-cover"
                          />
                        )}
                      </li>
                    ))}
                  </ol>
                )}
              </section>

              <section className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-line bg-white p-5">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-100 text-brand-700">
                    <QrCode className="h-5 w-5" />
                  </span>
                  <h3 className="mt-3 text-[15px] font-bold text-ink">Doar com Pix</h3>
                  <p className="mt-1 text-[13px] leading-relaxed text-muted">
                    O código é gerado na hora, em nome da instituição. Sem taxas e sem intermediários.
                  </p>
                  <button
                    type="button"
                    onClick={() => setPixAberto(true)}
                    className="mt-3 inline-flex items-center gap-1 text-[12.5px] font-bold text-brand-700 hover:text-brand-800"
                  >
                    Gerar Pix agora <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="rounded-2xl border border-line bg-white p-5">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-accent-100 text-accent-800">
                    <Package className="h-5 w-5" />
                  </span>
                  <h3 className="mt-3 text-[15px] font-bold text-ink">Doar itens</h3>
                  <p className="mt-1 text-[13px] leading-relaxed text-muted">
                    Encontre um ponto de coleta próximo e veja quais itens a instituição está recebendo.
                  </p>
                  <Link
                    to={`/mapa?cidade=${encodeURIComponent(campanha.organizacao.cidade)}`}
                    className="mt-3 inline-flex items-center gap-1 text-[12.5px] font-bold text-brand-700 hover:text-brand-800"
                  >
                    Ver pontos próximos <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </section>

              <section className="mt-6 flex items-start gap-3 rounded-2xl border border-brand-200 bg-brand-50 p-5">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" />
                <div>
                  <h3 className="text-[13.5px] font-bold text-brand-900">Transparência EloSocial</h3>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-brand-900/80">
                    O EloSocial não recebe, não guarda e não movimenta doações. O Pix é gerado diretamente
                    para a conta da instituição. O saldo exibido é informado pela própria organização —
                    em caso de dúvida, entre em contato com ela antes de doar.
                  </p>
                </div>
              </section>

              {org && (
                <section className="mt-6 rounded-2xl border border-line bg-white p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Avatar nome={org.nome} tamanho="lg" />
                      <div>
                        <p className="flex items-center gap-1 text-[14.5px] font-bold text-ink">
                          {org.nome}
                          {org.verificada && <BadgeCheck className="h-4 w-4 text-brand-600" />}
                        </p>
                        <p className="text-[12px] text-muted">
                          {org.cidade}/{org.uf} · {org.campanhasAtivas}{" "}
                          {org.campanhasAtivas === 1 ? "campanha ativa" : "campanhas ativas"}
                        </p>
                      </div>
                    </div>
                    <Link to={`/organizacoes/${org.id}`} className={buttonClasses("contorno", "sm")}>
                      <Users className="h-4 w-4" />
                      Ver instituição
                    </Link>
                  </div>
                  {org.descricao && (
                    <p className="mt-3 line-clamp-3 text-[13px] leading-relaxed text-muted">{org.descricao}</p>
                  )}
                </section>
              )}
            </div>
          </div>

          <aside>
            <div className="sticky top-24 space-y-4">
              <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-soft">
                <div className="h-1.5 bg-gradient-to-r from-accent-400 to-accent-600" />
                <div className="p-5">
                  <p className="text-[11.5px] font-bold uppercase tracking-wider text-accent-700">Apoie esta campanha</p>
                  <div className="mt-2 flex items-end justify-between gap-2">
                    <p className="text-[26px] font-extrabold leading-none text-ink">{formatBRL(campanha.saldoInformado)}</p>
                    <span className="text-[13px] font-bold text-brand-700">{formatPercent(campanha.percentual, 0)}</span>
                  </div>
                  <p className="mt-1 text-[12px] text-muted">arrecadados de {formatBRL(campanha.meta)}</p>
                  <ProgressBar valor={campanha.percentual} className="mt-3" />
                  <div className="mt-1.5 flex justify-between text-[11.5px] text-muted">
                    <span>{faltam > 0 ? `Faltam ${formatBRL(faltam)}` : "Meta alcançada!"}</span>
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="h-3.5 w-3.5" />
                      {prazo}
                    </span>
                  </div>

                  <div className="my-5 h-px bg-line" />

                  <p className="mb-2 text-[12.5px] font-semibold text-ink">Escolha o valor da doação</p>
                  <div className="grid grid-cols-4 gap-2">
                    {VALORES.map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setValor(v)}
                        className={cn(
                          "h-9 rounded-lg border text-[12.5px] font-bold transition",
                          valor === v
                            ? "border-brand-600 bg-brand-600 text-white"
                            : "border-line-strong bg-white text-ink hover:border-brand-300",
                        )}
                        aria-pressed={valor === v}
                      >
                        R$ {v}
                      </button>
                    ))}
                  </div>

                  <div className="mt-2.5">
                    <label htmlFor="valor-doacao" className="sr-only">Outro valor</label>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] font-semibold text-muted">
                        R$
                      </span>
                      <input
                        id="valor-doacao"
                        type="number"
                        min={1}
                        max={50000}
                        step={1}
                        value={Number.isFinite(valor) ? valor : ""}
                        onChange={(e) => setValor(Number(e.target.value))}
                        className="field pl-9 text-[14px] font-semibold"
                        aria-invalid={!valorValido}
                      />
                    </div>
                    {!valorValido && (
                      <p className="mt-1 text-[11.5px] font-medium text-danger">
                        O valor deve estar entre R$ 1,00 e R$ 50.000,00.
                      </p>
                    )}
                  </div>

                  {campanha.status === "SUSPENSA" ? (
                    <div className="mt-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
                      <p className="flex items-center gap-2 font-bold"><Ban className="h-4 w-4" />Campanha suspensa</p>
                      <p className="mt-1 text-[13px] leading-relaxed">Esta campanha foi suspensa para análise. A doação via Pix está temporariamente indisponível.</p>
                      {campanha.motivoSuspensao && <p className="mt-2 text-[12px] text-red-800">Motivo: {campanha.motivoSuspensao}</p>}
                    </div>
                  ) : (
                    <Button
                      variante="acento"
                      tamanho="lg"
                      className="mt-3 w-full"
                      disabled={!valorValido}
                      onClick={() => setPixAberto(true)}
                      icone={<QrCode className="h-4 w-4" />}
                    >
                      {valorValido ? `Doar ${formatBRL(valor)} com Pix` : "Doar com Pix"}
                    </Button>
                  )}

                  <Link
                    to={`/mapa?cidade=${encodeURIComponent(campanha.organizacao.cidade)}`}
                    className={buttonClasses("contorno", "md", "mt-2 w-full")}
                  >
                    <Package className="h-4 w-4" />
                    Quero doar itens
                  </Link>

                  <button
                    type="button"
                    onClick={() => void compartilhar()}
                    className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-[12px] font-semibold text-muted transition hover:bg-canvas hover:text-ink"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    Compartilhar campanha
                  </button>

                  <ul className="mt-3 space-y-1.5 border-t border-line pt-3 text-[11.5px] text-muted">
                    <li className="flex items-center gap-1.5">
                      <ShieldCheck className="h-3.5 w-3.5 text-brand-600" /> Pix direto para a instituição
                    </li>
                    <li className="flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 text-brand-600" /> Nenhuma taxa para quem doa
                    </li>
                    <li className="flex items-center gap-1.5">
                      <BadgeCheck className="h-3.5 w-3.5 text-brand-600" /> Organização verificada
                    </li>
                  </ul>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setDenunciaAberto(true)}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-line bg-white/60 px-3 py-2.5 text-[11.5px] font-semibold text-muted transition hover:border-red-200 hover:text-danger"
              >
                <Flag className="h-3.5 w-3.5" />
                Denunciar esta campanha
              </button>
            </div>
          </aside>
        </div>
      </div>

      <PixDialog
        aberto={pixAberto}
        aoFechar={() => setPixAberto(false)}
        slug={campanha.slug}
        valor={valor}
        src={src}
      />
      <DenunciaDialog
        aberto={denunciaAberto}
        aoFechar={() => setDenunciaAberto(false)}
        slug={campanha.slug}
        tituloCampanha={campanha.titulo}
      />
    </div>
  );
}
