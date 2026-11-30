import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import {
  ArrowRight,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  ShieldCheck,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import { Logo } from "../ui/Logo";
import { Avatar } from "../ui/Avatar";
import { Button, buttonClasses } from "../ui/Button";
import { useAuth } from "../../context/AuthContext";
import { cn } from "../../lib/utils";

const LINKS = [
  { para: "/", rotulo: "Campanhas", fim: true },
  { para: "/mapa", rotulo: "Mapa de doação" },
  { para: "/como-funciona", rotulo: "Como funciona" },
  { para: "/organizacoes", rotulo: "Organizações" },
];

export function PublicLayout() {
  const [menuAberto, setMenuAberto] = useState(false);
  const { usuario, organizacao, sair } = useAuth();
  const location = useLocation();

  useEffect(() => {
    setMenuAberto(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (!menuAberto) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, [menuAberto]);

  const linkPainel = usuario?.perfil === "ADMIN" ? "/admin/denuncias" : "/painel";

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:shadow-lg"
      >
        Pular para o conteúdo
      </a>

      <header className="sticky top-0 z-50 border-b border-line/80 bg-white/85 backdrop-blur-xl">
        <div className="shell flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-7">
            <Logo />
            <nav className="hidden items-center gap-1 lg:flex" aria-label="Navegação principal">
              {LINKS.map((link) => (
                <NavLink
                  key={link.para}
                  to={link.para}
                  end={link.fim}
                  className={({ isActive }) =>
                    cn(
                      "rounded-lg px-3 py-2 text-[13.5px] font-semibold transition",
                      isActive || (link.para === "/" && location.pathname === "/")
                        ? "bg-brand-100/70 text-brand-700"
                        : "text-muted hover:bg-canvas hover:text-ink",
                    )
                  }
                >
                  {link.rotulo}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="hidden items-center gap-2 lg:flex">
            {usuario ? (
              <>
                <Link to={linkPainel} className={buttonClasses("fantasma", "sm")}>
                  {usuario.perfil === "ADMIN" ? (
                    <ShieldCheck className="h-4 w-4" />
                  ) : (
                    <LayoutDashboard className="h-4 w-4" />
                  )}
                  {usuario.perfil === "ADMIN" ? "Administração" : "Painel"}
                </Link>
                <div className="mx-1 h-6 w-px bg-line" />
                <Link
                  to={linkPainel}
                  className="flex items-center gap-2 rounded-full py-1 pl-1 pr-3 transition hover:bg-canvas"
                >
                  <Avatar nome={organizacao?.nome ?? usuario.nome} tamanho="sm" />
                  <span className="max-w-[140px] truncate text-[13px] font-semibold text-ink">
                    {organizacao?.nome ?? usuario.nome}
                  </span>
                </Link>
                <Button variante="fantasma" tamanho="sm" onClick={() => void sair()} icone={<LogOut className="h-4 w-4" />}>
                  Sair
                </Button>
              </>
            ) : (
              <>
                <Link to="/entrar" className={buttonClasses("fantasma", "sm")}>
                  <UserRound className="h-4 w-4" />
                  Entrar
                </Link>
                <Link to="/cadastrar?perfil=ORGANIZACAO" className={buttonClasses("primario", "sm")}>
                  <HeartHandshake className="h-4 w-4" />
                  Cadastrar organização
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line text-ink lg:hidden"
            onClick={() => setMenuAberto((v) => !v)}
            aria-expanded={menuAberto}
            aria-controls="menu-mobile"
            aria-label={menuAberto ? "Fechar menu" : "Abrir menu"}
          >
            {menuAberto ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {menuAberto && (
          <div id="menu-mobile" className="border-t border-line bg-white lg:hidden">
            <nav className="shell flex flex-col gap-1 py-3" aria-label="Navegação mobile">
              {LINKS.map((link) => (
                <NavLink
                  key={link.para}
                  to={link.para}
                  end={link.fim}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-semibold",
                      isActive ? "bg-brand-100 text-brand-700" : "text-ink hover:bg-canvas",
                    )
                  }
                >
                  {link.rotulo}
                  <ArrowRight className="h-4 w-4 opacity-40" />
                </NavLink>
              ))}
              <div className="mt-2 grid gap-2 border-t border-line pt-3">
                {usuario ? (
                  <>
                    <Link to={linkPainel} className={buttonClasses("contorno", "md")}>
                      <LayoutDashboard className="h-4 w-4" />
                      {usuario.perfil === "ADMIN" ? "Administração" : "Meu painel"}
                    </Link>
                    <Button variante="fantasma" onClick={() => void sair()} icone={<LogOut className="h-4 w-4" />}>
                      Sair da conta
                    </Button>
                  </>
                ) : (
                  <>
                    <Link to="/entrar" className={buttonClasses("contorno", "md")}>
                      Entrar
                    </Link>
                    <Link to="/cadastrar?perfil=ORGANIZACAO" className={buttonClasses("primario", "md")}>
                      <HeartHandshake className="h-4 w-4" />
                      Cadastrar organização
                    </Link>
                  </>
                )}
              </div>
            </nav>
          </div>
        )}
      </header>

      <main id="conteudo" className="flex-1">
        <Outlet />
      </main>

      <Footer />
    </div>
  );
}

function Footer() {
  return (
    <footer className="mt-16 bg-brand-950 text-brand-100">
      <div className="shell grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-4">
          <Logo claro />
          <p className="max-w-xs text-sm leading-relaxed text-brand-200/80">
            Um elo direto entre quem quer ajudar e quem precisa. Campanhas verificadas, Pix direto
            para a instituição e nenhuma taxa.
          </p>
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-semibold text-white">
            <Sparkles className="h-3.5 w-3.5 text-accent-400" />
            Projeto social sem fins lucrativos
          </div>
        </div>

        <div>
          <h3 className="mb-3 text-[13px] font-bold uppercase tracking-wider text-white">Plataforma</h3>
          <ul className="space-y-2 text-sm text-brand-200/80">
            <li><Link className="transition hover:text-white" to="/">Campanhas</Link></li>
            <li><Link className="transition hover:text-white" to="/mapa">Mapa de doação</Link></li>
            <li><Link className="transition hover:text-white" to="/organizacoes">Organizações</Link></li>
            <li><Link className="transition hover:text-white" to="/como-funciona">Como funciona</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="mb-3 text-[13px] font-bold uppercase tracking-wider text-white">Instituições</h3>
          <ul className="space-y-2 text-sm text-brand-200/80">
            <li><Link className="transition hover:text-white" to="/cadastrar?perfil=ORGANIZACAO">Cadastrar organização</Link></li>
            <li><Link className="transition hover:text-white" to="/entrar">Entrar no painel</Link></li>
            <li><Link className="transition hover:text-white" to="/como-funciona#links">Links rastreáveis</Link></li>
            <li className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" /> Espírito Santo</li>
          </ul>
        </div>

        <div>
          <h3 className="mb-3 text-[13px] font-bold uppercase tracking-wider text-white">Transparência</h3>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-[12.5px] leading-relaxed text-brand-100/85">
            O EloSocial <strong className="text-white">não recebe nem movimenta o dinheiro</strong>.
            O Pix é gerado direto para a conta da instituição. Clique no Pix indica intenção de doar,
            não confirmação de pagamento.
          </div>
          <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[12.5px] text-brand-200/80">
            <li><Link className="transition hover:text-white" to="/termos">Termos de uso</Link></li>
            <li><Link className="transition hover:text-white" to="/privacidade">Privacidade</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="shell flex flex-col items-center justify-between gap-2 py-5 text-[12px] text-brand-300/70 sm:flex-row">
          <p>© {new Date().getFullYear()} EloSocial. Todos os direitos reservados.</p>
          <p>Feito com cuidado para conectar doações a quem precisa.</p>
        </div>
      </div>
    </footer>
  );
}
