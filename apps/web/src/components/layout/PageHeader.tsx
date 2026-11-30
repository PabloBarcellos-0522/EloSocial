import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { cn } from "../../lib/utils";

export function PageHeader({
  titulo,
  subtitulo,
  acoes,
  voltar,
  className,
}: {
  titulo: string;
  subtitulo?: string;
  acoes?: ReactNode;
  voltar?: { para: string; rotulo: string };
  className?: string;
}) {
  return (
    <div className={cn("mb-6", className)}>
      {voltar && (
        <Link
          to={voltar.para}
          className="mb-3 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-muted transition hover:text-brand-700"
        >
          <ArrowLeft className="h-4 w-4" />
          {voltar.rotulo}
        </Link>
      )}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div className="min-w-0">
          <h1 className="text-[26px] font-extrabold leading-tight tracking-tight text-ink sm:text-[30px]">{titulo}</h1>
          {subtitulo && <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">{subtitulo}</p>}
        </div>
        {acoes && <div className="flex shrink-0 flex-wrap items-center gap-2">{acoes}</div>}
      </div>
    </div>
  );
}
