import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { cn } from "../../lib/utils";

type TipoToast = "sucesso" | "erro" | "info";

interface ToastItem {
  id: number;
  tipo: TipoToast;
  mensagem: string;
}

interface ToastContexto {
  sucesso: (mensagem: string) => void;
  erro: (mensagem: string) => void;
  info: (mensagem: string) => void;
  mostrar: (mensagem: string, tipo?: TipoToast) => void;
  remover: (id: number) => void;
}

const Contexto = createContext<ToastContexto | null>(null);

const ESTILOS: Record<TipoToast, { icone: ReactNode; classe: string }> = {
  sucesso: { icone: <CheckCircle2 className="h-5 w-5 text-brand-600" />, classe: "border-brand-200" },
  erro: { icone: <AlertTriangle className="h-5 w-5 text-danger" />, classe: "border-red-200" },
  info: { icone: <Info className="h-5 w-5 text-accent-600" />, classe: "border-accent-200" },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [itens, setItens] = useState<ToastItem[]>([]);
  const proximoId = useRef(1);

  const remover = useCallback((id: number) => {
    setItens((atual) => atual.filter((t) => t.id !== id));
  }, []);

  const adicionar = useCallback(
    (tipo: TipoToast, mensagem: string) => {
      const id = proximoId.current++;
      setItens((atual) => [...atual.slice(-3), { id, tipo, mensagem }]);
      window.setTimeout(() => remover(id), 5200);
    },
    [remover],
  );

  const valor = useMemo<ToastContexto>(
    () => ({
      sucesso: (m) => adicionar("sucesso", m),
      erro: (m) => adicionar("erro", m),
      info: (m) => adicionar("info", m),
      mostrar: (m, tipo = "info") => adicionar(tipo, m),
      remover,
    }),
    [adicionar, remover],
  );

  return (
    <Contexto.Provider value={valor}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed inset-x-0 bottom-4 z-[80] flex flex-col items-center gap-2 px-4 sm:bottom-6 sm:right-6 sm:left-auto sm:items-end"
      >
        {itens.map((item) => (
          <div
            key={item.id}
            className={cn(
              "pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border bg-white p-3.5 shadow-[0_18px_40px_-18px_rgba(16,40,34,0.35)] animate-pop",
              ESTILOS[item.tipo].classe,
            )}
            role="status"
          >
            <span className="mt-0.5 shrink-0">{ESTILOS[item.tipo].icone}</span>
            <p className="flex-1 text-sm leading-snug text-ink">{item.mensagem}</p>
            <button
              type="button"
              onClick={() => remover(item.id)}
              className="rounded-md p-1 text-muted transition hover:bg-canvas hover:text-ink"
              aria-label="Fechar aviso"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </Contexto.Provider>
  );
}

export function useToast(): ToastContexto {
  const contexto = useContext(Contexto);
  if (!contexto) throw new Error("useToast deve ser usado dentro de ToastProvider");
  return contexto;
}
