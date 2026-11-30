import { Link } from "react-router-dom";
import { BadgeCheck, Clock, MapPin } from "lucide-react";
import { formatBRL, formatBRLCompacto, formatPercent, type CampanhaCard } from "@elosocial/shared";
import { CategoryBadge } from "../ui/Badge";
import { ProgressBar } from "../ui/ProgressBar";
import { CampanhaImagem } from "./CampanhaImagem";
import { cn, textoPrazo } from "../../lib/utils";

export function CampanhaCardItem({
  campanha,
  className,
  prioridade = false,
}: {
  campanha: CampanhaCard;
  className?: string;
  prioridade?: boolean;
}) {
  const encerrando = textoPrazo(campanha.dataFim);
  return (
    <article
      className={cn(
        "group card flex flex-col overflow-hidden transition duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lift",
        className,
      )}
    >
      <Link to={`/c/${campanha.slug}`} className="flex h-full flex-col" aria-label={`Ver campanha ${campanha.titulo}`}>
        <div className="relative">
          <CampanhaImagem
            campanha={campanha}
            className={cn("w-full", prioridade ? "h-52" : "h-44")}
          />
          <div className="absolute left-3 top-3">
            <CategoryBadge categoria={campanha.categoria} />
          </div>
          <div className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/92 px-2.5 py-1 text-[11.5px] font-semibold text-ink shadow-sm backdrop-blur">
            <Clock className="h-3.5 w-3.5 text-accent-600" />
            {encerrando}
          </div>
        </div>

        <div className="flex flex-1 flex-col p-5">
          <p className="flex items-center gap-1.5 text-[12px] font-medium text-muted">
            <span className="truncate">{campanha.organizacao?.nome ?? "Organização"}</span>
            {campanha.organizacao.verificada && (
              <BadgeCheck className="h-4 w-4 shrink-0 text-brand-600" aria-label="Organização verificada" />
            )}
            <span className="text-line-strong">•</span>
            <span className="inline-flex shrink-0 items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              {campanha.organizacao.cidade}/{campanha.organizacao.uf}
            </span>
          </p>

          <h3 className="mt-2 line-clamp-2 text-[17px] font-bold leading-snug text-ink transition group-hover:text-brand-700">
            {campanha.titulo}
          </h3>
          <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-muted">{campanha.descricao}</p>

          <div className="mt-auto pt-4">
            <div className="mb-2 flex items-end justify-between gap-2">
              <div>
                <p className="text-[15px] font-extrabold text-ink">{formatBRL(campanha.saldoInformado)}</p>
                <p className="text-[11.5px] text-muted">de {formatBRLCompacto(campanha.meta)}</p>
              </div>
              <span className="text-[13px] font-bold text-accent-700">{formatPercent(campanha.percentual, 0)}</span>
            </div>
            <ProgressBar valor={campanha.percentual} tamanho="sm" />
          </div>
        </div>
      </Link>
    </article>
  );
}
