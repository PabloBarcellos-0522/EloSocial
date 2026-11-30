import { cn } from "../../lib/utils";

interface ProgressBarProps {
  valor: number;
  rotulo?: string;
  className?: string;
  tamanho?: "sm" | "md";
  tom?: "acento" | "brand";
}

export function ProgressBar({ valor, rotulo = "Progresso da campanha", className, tamanho = "md", tom = "acento" }: ProgressBarProps) {
  const seguro = Number.isFinite(valor) ? valor : 0;
  const visivel = Math.max(0, Math.min(100, seguro));
  return (
    <div
      className={cn("w-full overflow-hidden rounded-full bg-line/70", tamanho === "sm" ? "h-1.5" : "h-2.5", className)}
      role="progressbar"
      aria-valuenow={Math.round(seguro)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`${rotulo}: ${Math.round(seguro)}%`}
    >
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-700 ease-out",
          tom === "acento"
            ? "bg-gradient-to-r from-accent-400 to-accent-600"
            : "bg-gradient-to-r from-brand-400 to-brand-600",
        )}
        style={{ width: `${visivel}%` }}
      />
    </div>
  );
}
