import { iniciais } from "@elosocial/shared";
import { cn } from "../../lib/utils";

export function Avatar({
  nome,
  className,
  tamanho = "md",
}: {
  nome?: string | null;
  className?: string;
  tamanho?: "sm" | "md" | "lg";
}) {
  const dimensao = tamanho === "sm" ? "h-8 w-8 text-[11px]" : tamanho === "lg" ? "h-12 w-12 text-base" : "h-10 w-10 text-sm";
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-100 to-brand-200 font-bold text-brand-700 ring-1 ring-brand-200",
        dimensao,
        className,
      )}
      aria-hidden="true"
    >
      {iniciais(nome)}
    </span>
  );
}
