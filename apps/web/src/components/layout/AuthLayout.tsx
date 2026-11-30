import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, BadgeCheck, PiggyBank, ShieldCheck, Sparkles } from "lucide-react";
import { Logo } from "../ui/Logo";

export function AuthLayout({
  children,
  titulo,
  subtitulo,
}: {
  children: ReactNode;
  titulo: string;
  subtitulo: string;
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.02fr_1fr]">
      <aside className="pattern-hero relative hidden overflow-hidden p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage: "radial-gradient(circle, #fff 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}
        />
        <div className="pointer-events-none absolute -right-20 top-1/4 h-72 w-72 rounded-full border-[40px] border-white/5" />
        <div className="relative">
          <Logo claro />
        </div>

        <div className="relative max-w-md">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11.5px] font-bold backdrop-blur">
            <Sparkles className="h-3.5 w-3.5 text-accent-300" /> Doação direta e sem taxas
          </span>
          <h2 className="mt-5 text-[34px] font-extrabold leading-[1.1] tracking-tight">
            Cada doação começa com um elo.
          </h2>
          <p className="mt-3 text-[14.5px] leading-relaxed text-brand-100/85">
            O EloSocial conecta instituições sérias a pessoas que querem ajudar. Pix direto,
            transparência e nenhuma comissão.
          </p>

          <ul className="mt-7 space-y-3">
            {[
              { icone: ShieldCheck, texto: "Instituições verificadas antes de publicar" },
              { icone: PiggyBank, texto: "Pix vai direto para a conta da organização" },
              { icone: BadgeCheck, texto: "Métricas claras dos links de divulgação" },
            ].map((item) => (
              <li key={item.texto} className="flex items-center gap-2.5 text-[13px] text-brand-100/90">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-white/10">
                  <item.icone className="h-4 w-4 text-accent-300" />
                </span>
                {item.texto}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative flex items-center gap-4 border-t border-white/10 pt-5 text-[11.5px] text-brand-200/75">
          <span className="font-semibold text-white">0% de taxa</span>
          <span className="h-3 w-px bg-white/20" />
          <span>Projeto social sem fins lucrativos</span>
        </div>
      </aside>

      <main className="flex flex-col bg-canvas">
        <div className="flex items-center justify-between px-5 py-5 sm:px-8">
          <div className="lg:hidden">
            <Logo />
          </div>
          <Link
            to="/"
            className="ml-auto inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[12.5px] font-semibold text-muted transition hover:bg-white hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar ao site
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center px-5 pb-10 sm:px-8">
          <div className="w-full max-w-[420px]">
            <div className="mb-6">
              <h1 className="text-[28px] font-extrabold tracking-tight text-ink">{titulo}</h1>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{subtitulo}</p>
            </div>
            <div className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">{children}</div>
          </div>
        </div>
      </main>
    </div>
  );
}
