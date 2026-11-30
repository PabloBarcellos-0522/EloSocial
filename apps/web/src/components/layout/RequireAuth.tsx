import type { ReactNode } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { ShieldAlert } from "lucide-react";
import type { Perfil } from "@elosocial/shared";
import { useAuth } from "../../context/AuthContext";
import { TelaCarregando } from "../ui/Spinner";
import { buttonClasses } from "../ui/Button";

export function RequireAuth({ perfis, children }: { perfis?: Perfil[]; children: ReactNode }) {
  const { usuario, carregando } = useAuth();
  const location = useLocation();

  if (carregando) {
    return (
      <div className="shell py-16">
        <TelaCarregando mensagem="Verificando seu acesso…" />
      </div>
    );
  }

  if (!usuario) {
    return <Navigate to="/entrar" replace state={{ de: location.pathname + location.search }} />;
  }

  if (usuario.senhaTemporaria) {
    return <Navigate to="/trocar-senha" replace state={{ de: location.pathname + location.search }} />;
  }

  if (perfis && !perfis.includes(usuario.perfil)) {
    return (
      <div className="shell flex min-h-[60vh] items-center justify-center py-16">
        <div className="card max-w-md p-8 text-center">
          <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-amber-50 text-amber-700">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-bold text-ink">Acesso restrito</h1>
          <p className="mt-2 text-sm text-muted">
            Esta área é exclusiva para {perfis.includes("ADMIN") ? "administradores do EloSocial" : "organizações cadastradas"}.
          </p>
          <div className="mt-6 flex justify-center gap-2">
            <Link to="/" className={buttonClasses("contorno", "md")}>
              Voltar ao site
            </Link>
            {usuario.perfil === "ADMIN" && (
              <Link to="/admin/denuncias" className={buttonClasses("primario", "md")}>
                Ir para administração
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
