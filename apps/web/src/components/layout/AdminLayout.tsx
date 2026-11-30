import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Building2, ExternalLink, LayoutDashboard, LogOut, Menu, ShieldCheck, X } from "lucide-react";
import { Logo } from "../ui/Logo";
import { Avatar } from "../ui/Avatar";
import { Badge } from "../ui/Badge";
import { Button, buttonClasses } from "../ui/Button";
import { useAuth } from "../../context/AuthContext";
import { cn } from "../../lib/utils";

const ITENS = [
  { para: "/admin/denuncias", rotulo: "Denúncias", icone: ShieldCheck },
  { para: "/admin/organizacoes", rotulo: "Organizações", icone: Building2 },
];

export function AdminLayout() {
  const { usuario, sair } = useAuth();
  const [menuAberto, setMenuAberto] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setMenuAberto(false);
  }, [location.pathname]);

  async function terminarSessao() {
    await sair();
    navigate("/", { replace: true });
  }

  const nome = usuario?.nome ?? "Administração";

  return (
    <div className="min-h-screen bg-canvas">
      <header className="sticky top-0 z-40 border-b border-line bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-3 px-4 md:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line text-ink md:hidden"
              onClick={() => setMenuAberto(true)}
              aria-label="Abrir menu da administração"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Logo compacto />
            <div className="hidden h-7 w-px bg-line sm:block" />
            <div className="hidden sm:block">
              <p className="text-[13px] font-bold text-ink">Administração</p>
              <p className="text-[11.5px] text-muted">Moderação do EloSocial</p>
            </div>
            <Badge tom="perigo" className="hidden lg:inline-flex">
              Acesso restrito
            </Badge>
          </div>

          <div className="flex items-center gap-2">
            <Link to="/" className={buttonClasses("fantasma", "sm")}>
              <ExternalLink className="h-4 w-4" />
              <span className="hidden sm:inline">Ver site</span>
            </Link>
            <div className="flex items-center gap-2">
              <Avatar nome={nome} tamanho="sm" />
              <div className="hidden leading-tight md:block">
                <p className="max-w-[140px] truncate text-[12.5px] font-semibold text-ink">{nome}</p>
                <p className="text-[11px] text-muted">{usuario?.email}</p>
              </div>
            </div>
            <Button
              variante="contorno"
              tamanho="sm"
              onClick={() => void terminarSessao()}
              icone={<LogOut className="h-4 w-4" />}
              aria-label="Sair da conta"
            >
              <span className="hidden sm:inline">Sair</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1320px] gap-6 px-4 py-6 md:px-6 lg:py-8">
        <aside className="hidden w-56 shrink-0 md:block">
          <div className="sticky top-24 space-y-1">
            <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-wider text-muted">Moderação</p>
            {ITENS.map((item) => (
              <NavLink
                key={item.para}
                to={item.para}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13.5px] font-semibold transition",
                    isActive
                      ? "bg-brand-600 text-white shadow-[0_10px_20px_-14px_rgba(15,107,94,0.9)]"
                      : "text-muted hover:bg-white hover:text-ink",
                  )
                }
              >
                <item.icone className="h-[18px] w-[18px] shrink-0" />
                {item.rotulo}
              </NavLink>
            ))}

            <div className="mt-6 rounded-2xl border border-line bg-white p-4">
              <p className="flex items-center gap-1.5 text-[12px] font-bold text-ink">
                <LayoutDashboard className="h-3.5 w-3.5 text-brand-600" /> Diretrizes
              </p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
                Analise denúncias com cuidado e registre a observação. Suspenda campanhas apenas com
                indícios claros de fraude ou risco aos doadores.
              </p>
            </div>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <Outlet />
        </div>
      </div>

      {menuAberto && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-brand-950/40 backdrop-blur-[2px]" onClick={() => setMenuAberto(false)} />
          <div className="absolute left-0 top-0 h-full w-[82%] max-w-xs bg-white p-4 shadow-2xl animate-fade-in">
            <div className="mb-4 flex items-center justify-between">
              <Logo />
              <button
                type="button"
                className="rounded-lg p-2 text-muted hover:bg-canvas"
                onClick={() => setMenuAberto(false)}
                aria-label="Fechar menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="space-y-1">
              {ITENS.map((item) => (
                <NavLink
                  key={item.para}
                  to={item.para}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold",
                      isActive ? "bg-brand-100 text-brand-700" : "text-ink hover:bg-canvas",
                    )
                  }
                >
                  <item.icone className="h-[18px] w-[18px]" />
                  {item.rotulo}
                </NavLink>
              ))}
            </nav>
            <div className="mt-4 grid gap-2 border-t border-line pt-4">
              <Link to="/" className={buttonClasses("contorno", "md")}>
                <ExternalLink className="h-4 w-4" /> Ver site
              </Link>
              <Button variante="fantasma" onClick={() => void terminarSessao()} icone={<LogOut className="h-4 w-4" />}>
                Sair da conta
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
