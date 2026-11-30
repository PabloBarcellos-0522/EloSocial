import type { ButtonHTMLAttributes } from "react";
import { cn } from "../../lib/utils";

interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  ativo?: boolean;
}

export function Chip({ ativo, className, children, ...props }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={ativo}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-[13px] font-semibold transition-all duration-150",
        ativo
          ? "border-brand-600 bg-brand-600 text-white shadow-[0_8px_16px_-10px_rgba(15,107,94,0.9)]"
          : "border-line bg-white text-muted hover:border-brand-300 hover:text-brand-700",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
