import type { ReactNode } from "react";
import { BadgeCheck } from "lucide-react";
import { CATEGORIA_LABEL, type Categoria } from "@elosocial/shared";
import { cn } from "../../lib/utils";

export const CATEGORIA_CLASSES: Record<Categoria, string> = {
  FOME: "bg-accent-100 text-accent-800",
  SAUDE: "bg-rose-50 text-rose-700",
  CRIANCA: "bg-amber-50 text-amber-800",
  EMERGENCIA: "bg-red-50 text-red-700",
  ANIMAIS: "bg-emerald-50 text-emerald-800",
  OUTRA: "bg-indigo-50 text-indigo-700",
};

const CATEGORIA_DOT: Record<Categoria, string> = {
  FOME: "bg-accent-500",
  SAUDE: "bg-rose-500",
  CRIANCA: "bg-amber-500",
  EMERGENCIA: "bg-red-500",
  ANIMAIS: "bg-emerald-500",
  OUTRA: "bg-indigo-500",
};

export function CategoryBadge({ categoria, className }: { categoria: Categoria; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide",
        CATEGORIA_CLASSES[categoria],
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", CATEGORIA_DOT[categoria])} aria-hidden="true" />
      {CATEGORIA_LABEL[categoria]}
    </span>
  );
}

export function VerifiedBadge({ children = "Verificada" }: { children?: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-brand-700">
      <BadgeCheck className="h-4 w-4 text-brand-600" aria-hidden="true" />
      <span className="sr-only">Organização verificada: </span>
      {children}
    </span>
  );
}

type Tom = "brand" | "accent" | "neutro" | "perigo" | "sucesso" | "aviso";

const TONS: Record<Tom, string> = {
  brand: "bg-brand-100 text-brand-700",
  accent: "bg-accent-100 text-accent-800",
  neutro: "bg-canvas text-muted border border-line",
  perigo: "bg-danger-soft text-danger",
  sucesso: "bg-emerald-50 text-emerald-700",
  aviso: "bg-amber-50 text-amber-800",
};

export function Badge({
  children,
  tom = "neutro",
  className,
}: {
  children: ReactNode;
  tom?: Tom;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-semibold",
        TONS[tom],
        className,
      )}
    >
      {children}
    </span>
  );
}
