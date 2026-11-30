import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Building2,
  ChevronRight,
  ExternalLink,
  LayoutDashboard,
  Link2,
  LogOut,
  MapPinned,
  Megaphone,
  Menu,
  MessageSquareText,
  ShieldAlert,
  X,
} from "lucide-react";
import { Logo } from "../ui/Logo";
import { Avatar } from "../ui/Avatar";
import { Badge, VerifiedBadge } from "../ui/Badge";
import { Button, buttonClasses } from "../ui/Button";
import { useAuth } from "../../context/AuthContext";
import { cn } from "../../lib/utils";

const ITENS = [
  { para: "/painel", rotulo: "Painel", icone: LayoutDashboard, fim: true },
  { para: "/painel/campanhas", rotulo: "Minhas campanhas", icone: Megaphone },
  { para: "/painel/links", rotulo: "Links rastreáveis", icone: Link2 },
  { para: "/painel/atualizacoes", rotulo: "Atualizações", icone: MessageSquareText },
  { para: "/painel/pontos", rotulo: "Pontos de doação", icone: MapPinned },
  { para: "/painel/organizacao", rotulo: "Dados da organização", icone: Building2 },
];

export function DashboardLayout() {
  const { usuario, organizacao, sair } = useAuth();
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

  const nome = organizacao?.nome ?? usuario?.nome ?? "Minha organização";

  return (
    <div className="min-h-screen bg-canvas">
      <header className="sticky top-0 z-40 border-b border-line bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 md:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line text-ink lg:hidden"
              onClick={() => setMenuAberto(true)}
              aria-label="Abrir menu do painel"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Logo compacto />
            <div className="hidden h-7 w-px bg-line sm:block" />
            <div className="hidden min-w-0 sm:block">
              <p className="truncate text-[13px] font-bold text-ink">{nome}</p>
              <p className="text-[11.5px] text-muted">Painel da organização</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {organizacao &&
              (organizacao.verificada ? (
                <span className="hidden md:inline-flex">
                  <VerifiedBadge />
                </span>
              ) : (
                <span className="hidden md:inline-flex">
                  <Badge tom="aviso">
                    <ShieldAlert className="h-3.5 w-3.5" /> Aguardando verificação
                  </Badge>
                </span>
              ))}
            <Link to="/" className={buttonClasses("fantasma", "sm")}>
              <ExternalLink className="h-4 w-4" />
              <span className="hidden sm:inline">Ver site</span>
            </Link>
            <div className="flex items-center gap-2 rounded-full py-1 pl-1 pr-1.5">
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
        {organizacao && !organizacao.verificada && (
          <div className="border-t border-amber-200 bg-amber-50">
            <div className="mx-auto flex max-w-[1440px] items-center gap-2 px-4 py-2 text-[12.5px] text-amber-900 md:px-6">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <p>
                Sua organização ainda não foi verificada. Você pode criar campanhas, mas{" "}
                <strong>somente organizações verificadas podem publicar</strong>.
              </p>
            </div>
          </div>
        )}
      </header>

      <div className="mx-auto flex max-w-[1440px] gap-6 px-4 py-6 md:px-6 lg:py-8">
        <aside className="hidden w-60 shrink-0 lg:block">
          <div className="sticky top-24 space-y-1">
            <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-wider text-muted">Gestão</p>
            {ITENS.map((item) => (
              <NavLink
                key={item.para}
                to={item.para}
                end={item.fim}
                className={({ isActive }) =>
                  cn(
                    "group flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13.5px] font-semibold transition",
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
              <p className="text-[12px] font-bold text-ink">Transparência sempre</p>
              <p className="mt-1 text-[12px] leading-relaxed text-muted">
                Mantenha o saldo e as atualizações em dia. Doadores confiam mais em campanhas com
                prestação de contas recente.
              </p>
              <Link
                to="/painel/organizacao"
                className="mt-3 inline-flex items-center gap-1 text-[12px] font-bold text-brand-700 hover:text-brand-800"
              >
                Revisar dados <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <Outlet />
        </div>
      </div>

      {menuAberto && (
        <div className="fixed inset-0 z-50 lg:hidden">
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
            <div className="mb-3 flex items-center gap-2 rounded-xl bg-canvas p-2.5">
              <Avatar nome={nome} />
              <div className="min-w-0">
                <p className="truncate text-[13px] font-bold text-ink">{nome}</p>
                <p className="truncate text-[11.5px] text-muted">{usuario?.email}</p>
              </div>
            </div>
            <nav className="space-y-1">
              {ITENS.map((item) => (
                <NavLink
                  key={item.para}
                  to={item.para}
                  end={item.fim}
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
