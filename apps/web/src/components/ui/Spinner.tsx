import { Loader2 } from "lucide-react";
import { cn } from "../../lib/utils";

export function Spinner({ className, rotulo = "Carregando" }: { className?: string; rotulo?: string }) {
  return (
    <span role="status" aria-label={rotulo} className="inline-flex">
      <Loader2 className={cn("h-5 w-5 animate-spin", className)} />
    </span>
  );
}

export function TelaCarregando({ mensagem = "Carregando…" }: { mensagem?: string }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-muted">
      <Spinner className="h-7 w-7 text-brand-600" />
      <p className="text-sm">{mensagem}</p>
    </div>
  );
}
