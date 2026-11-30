import { Link } from "react-router-dom";
import { ArrowLeft, Compass, MapPin, Search } from "lucide-react";
import { useTitulo } from "../../hooks/useTitulo";
import { buttonClasses } from "../../components/ui/Button";

export function NaoEncontrado() {
  useTitulo("Página não encontrada");
  return (
    <div className="shell flex min-h-[70vh] items-center justify-center py-16">
      <div className="w-full max-w-lg text-center">
        <div className="relative mx-auto mb-6 grid h-24 w-24 place-items-center">
          <span className="absolute inset-0 rounded-3xl bg-brand-100" />
          <span className="absolute inset-2 rounded-2xl border-2 border-dashed border-brand-300" />
          <Compass className="relative h-10 w-10 text-brand-600" />
        </div>
        <p className="text-[13px] font-bold uppercase tracking-[0.2em] text-accent-700">Erro 404</p>
        <h1 className="mt-2 text-[32px] font-extrabold tracking-tight text-ink sm:text-[40px]">
          Esse elo não foi encontrado
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted">
          A página pode ter sido movida, removida ou o endereço está incorreto. Mas há muitas causas
          esperando por você.
        </p>
        <div className="mt-7 flex flex-col justify-center gap-2 sm:flex-row">
          <Link to="/" className={buttonClasses("primario", "md")}>
            <ArrowLeft className="h-4 w-4" />
            Voltar ao início
          </Link>
          <Link to="/" className={buttonClasses("contorno", "md")}>
            <Search className="h-4 w-4" />
            Ver campanhas
          </Link>
          <Link to="/mapa" className={buttonClasses("fantasma", "md")}>
            <MapPin className="h-4 w-4" />
            Mapa de doação
          </Link>
        </div>
      </div>
    </div>
  );
}
