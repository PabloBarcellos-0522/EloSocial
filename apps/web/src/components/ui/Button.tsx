import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "../../lib/utils";

export type Variante = "primario" | "acento" | "contorno" | "fantasma" | "suave" | "perigo";
export type Tamanho = "sm" | "md" | "lg" | "icone";

const VARIANTES: Record<Variante, string> = {
  primario:
    "bg-brand-600 text-white shadow-[0_10px_20px_-10px_rgba(15,107,94,0.7)] hover:bg-brand-700 active:bg-brand-800",
  acento:
    "bg-accent-700 text-white shadow-[0_10px_20px_-10px_rgba(169,78,16,0.8)] hover:bg-accent-800 active:bg-accent-900",
  contorno:
    "border border-line-strong bg-white text-ink hover:border-brand-300 hover:bg-brand-50 active:bg-brand-100",
  fantasma: "text-ink hover:bg-canvas active:bg-line/60",
  suave: "bg-brand-100 text-brand-700 hover:bg-brand-200 active:bg-brand-300",
  perigo: "bg-danger text-white hover:bg-red-800",
};

const TAMANHOS: Record<Tamanho, string> = {
  sm: "h-9 px-3 text-[13px] gap-1.5 rounded-lg",
  md: "h-11 px-4 text-sm gap-2 rounded-[10px]",
  lg: "h-12 px-6 text-[15px] gap-2 rounded-xl",
  icone: "h-10 w-10 justify-center rounded-[10px]",
};

export function buttonClasses(variante: Variante = "primario", tamanho: Tamanho = "md", extra?: string) {
  return cn(
    "inline-flex select-none items-center justify-center font-semibold transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-55",
    VARIANTES[variante],
    TAMANHOS[tamanho],
    extra,
  );
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante;
  tamanho?: Tamanho;
  carregando?: boolean;
  icone?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variante = "primario", tamanho = "md", carregando, icone, className, children, disabled, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      className={buttonClasses(variante, tamanho, className)}
      disabled={disabled || carregando}
      {...props}
    >
      {carregando ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : icone}
      {children}
    </button>
  );
});
