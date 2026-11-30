import type { ReactNode } from "react";
import { AlertTriangle, Inbox, RotateCcw } from "lucide-react";
import { Button } from "./Button";
import { cn } from "../../lib/utils";

export function EmptyState({
  titulo,
  descricao,
  acao,
  icone,
  className,
}: {
  titulo: string;
  descricao?: string;
  acao?: ReactNode;
  icone?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong bg-white/60 px-6 py-14 text-center", className)}>
      <div className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-brand-100 text-brand-600">
        {icone ?? <Inbox className="h-7 w-7" />}
      </div>
      <h3 className="text-lg font-semibold text-ink">{titulo}</h3>
      {descricao && <p className="mt-1.5 max-w-sm text-sm text-muted">{descricao}</p>}
      {acao && <div className="mt-5">{acao}</div>}
    </div>
  );
}

export function ErrorState({
  titulo = "Não foi possível carregar",
  descricao = "Tente novamente em alguns instantes.",
  aoTentar,
  className,
}: {
  titulo?: string;
  descricao?: string;
  aoTentar?: () => void;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center rounded-2xl border border-red-100 bg-danger-soft/60 px-6 py-14 text-center", className)}>
      <div className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-white text-danger">
        <AlertTriangle className="h-7 w-7" />
      </div>
      <h3 className="text-lg font-semibold text-ink">{titulo}</h3>
      <p className="mt-1.5 max-w-sm text-sm text-muted">{descricao}</p>
      {aoTentar && (
        <Button variante="contorno" className="mt-5" onClick={aoTentar} icone={<RotateCcw className="h-4 w-4" />}>
          Tentar novamente
        </Button>
      )}
    </div>
  );
}
