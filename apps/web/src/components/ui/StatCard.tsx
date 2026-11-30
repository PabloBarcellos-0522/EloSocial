import type { ReactNode } from "react";
import { cn } from "../../lib/utils";

export function StatCard({
  rotulo,
  valor,
  detalhe,
  icone,
  tom = "brand",
  className,
}: {
  rotulo: string;
  valor: ReactNode;
  detalhe?: ReactNode;
  icone?: ReactNode;
  tom?: "brand" | "acento" | "neutro";
  className?: string;
}) {
  const tons = {
    brand: "bg-brand-100 text-brand-700",
    acento: "bg-accent-100 text-accent-800",
    neutro: "bg-canvas text-muted",
  };

  return (
    <div className={cn("card p-4 sm:p-5", className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11.5px] font-semibold uppercase tracking-wide text-muted">{rotulo}</p>
        {icone && <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-xl", tons[tom])}>{icone}</span>}
      </div>
      <p className="mt-2 text-[22px] font-extrabold leading-tight tracking-tight text-ink sm:text-[26px]">{valor}</p>
      {detalhe && <div className="mt-1 text-[12px] leading-snug text-muted">{detalhe}</div>}
    </div>
  );
}
