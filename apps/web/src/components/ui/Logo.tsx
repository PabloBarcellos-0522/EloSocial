import { Link } from "react-router-dom";
import { cn } from "../../lib/utils";

export function LogoMarca({ className }: { className?: string }) {
  return (
    <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-600 text-white shadow-[0_8px_16px_-10px_rgba(15,107,94,0.9)]", className)}>
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
        <path d="M7 15.5a4.5 4.5 0 0 1 0-9 4.5 4.5 0 0 1 4.4 3.6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M17 8.5a4.5 4.5 0 0 1 0 9 4.5 4.5 0 0 1-4.4-3.6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <circle cx="17" cy="8.5" r="2.1" fill="#E07A2F" />
        <circle cx="7" cy="15.5" r="2.1" fill="#E07A2F" />
      </svg>
    </span>
  );
}

export function Logo({ claro = false, compacto = false }: { claro?: boolean; compacto?: boolean }) {
  return (
    <Link to="/" className="inline-flex items-center gap-2.5 rounded-lg" aria-label="EloSocial — página inicial">
      <LogoMarca />
      {!compacto && (
        <span className="text-[21px] font-extrabold tracking-tight">
          <span className={claro ? "text-white" : "text-ink"}>Elo</span>
          <span className="text-accent-500">Social</span>
        </span>
      )}
    </Link>
  );
}
