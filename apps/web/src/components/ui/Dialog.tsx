import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "../../lib/utils";

interface DialogProps {
  aberto: boolean;
  aoFechar: () => void;
  titulo: string;
  descricao?: string;
  children: ReactNode;
  largura?: "sm" | "md" | "lg";
  esconderCabecalho?: boolean;
}

const LARGURAS = { sm: "max-w-md", md: "max-w-lg", lg: "max-w-2xl" };

export function Dialog({
  aberto,
  aoFechar,
  titulo,
  descricao,
  children,
  largura = "md",
  esconderCabecalho = false,
}: DialogProps) {
  const tituloId = useId();
  const descricaoId = useId();
  const painelRef = useRef<HTMLDivElement>(null);
  const anteriorRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!aberto) return;
    anteriorRef.current = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focarInicial = window.setTimeout(() => {
      const foco = painelRef.current?.querySelector<HTMLElement>(
        "[data-autofocus], input, textarea, select, button, a[href]",
      );
      (foco ?? painelRef.current)?.focus();
    }, 30);

    const aoTeclar = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") {
        evento.preventDefault();
        aoFechar();
        return;
      }
      if (evento.key !== "Tab" || !painelRef.current) return;
      const focaveis = Array.from(
        painelRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => el.offsetParent !== null);
      if (focaveis.length === 0) return;
      const primeiro = focaveis[0];
      const ultimo = focaveis[focaveis.length - 1];
      if (evento.shiftKey && document.activeElement === primeiro) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault();
        primeiro.focus();
      }
    };

    document.addEventListener("keydown", aoTeclar);
    return () => {
      window.clearTimeout(focarInicial);
      document.removeEventListener("keydown", aoTeclar);
      document.body.style.overflow = overflow;
      anteriorRef.current?.focus?.();
    };
  }, [aberto, aoFechar]);

  if (!aberto) return null;

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center">
      <div
        className="absolute inset-0 bg-brand-950/45 backdrop-blur-[2px] animate-fade-in"
        onClick={aoFechar}
        aria-hidden="true"
      />
      <div
        ref={painelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={esconderCabecalho ? undefined : tituloId}
        aria-describedby={descricao ? descricaoId : undefined}
        tabIndex={-1}
        className={cn(
          "relative z-10 max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white shadow-[0_30px_80px_-30px_rgba(6,38,34,0.55)] animate-pop sm:rounded-3xl",
          LARGURAS[largura],
        )}
      >
        {!esconderCabecalho && (
          <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
            <div>
              <h2 id={tituloId} className="text-lg font-bold text-ink">
                {titulo}
              </h2>
              {descricao && (
                <p id={descricaoId} className="mt-1 text-sm text-muted">
                  {descricao}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={aoFechar}
              className="rounded-lg p-1.5 text-muted transition hover:bg-canvas hover:text-ink"
              aria-label="Fechar"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        )}
        <div className={esconderCabecalho ? "" : "px-5 py-5 sm:px-6"}>{children}</div>
      </div>
    </div>,
    document.body,
  );
}
