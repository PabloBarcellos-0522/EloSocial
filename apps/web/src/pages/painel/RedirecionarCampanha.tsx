import { Link, Navigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Link2, MessageSquareText } from "lucide-react";
import type { CampanhaPainel } from "@elosocial/shared";
import { api } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import { useTitulo } from "../../hooks/useTitulo";
import { EmptyState, ErrorState } from "../../components/ui/States";
import { Skeleton } from "../../components/ui/Skeleton";
import { Button, buttonClasses } from "../../components/ui/Button";
import { PageHeader } from "../../components/layout/PageHeader";

export function RedirecionarCampanha({ ancora }: { ancora: "links" | "atualizacoes" }) {
  useTitulo(ancora === "links" ? "Links rastreáveis" : "Atualizações");
  const { organizacao } = useAuth();

  const campanhasQuery = useQuery({
    queryKey: ["minhas-campanhas"],
    queryFn: () => api.get<CampanhaPainel[]>("/organizacoes/me/campanhas"),
    enabled: Boolean(organizacao),
  });

  const campanhas = campanhasQuery.data ?? [];
  const destino = campanhas[0];

  if (destino) {
    return <Navigate to={`/painel/campanhas/${destino.id}#${ancora}`} replace />;
  }

  return (
    <div>
      <PageHeader
        titulo={ancora === "links" ? "Links rastreáveis" : "Atualizações"}
        subtitulo="Estes recursos ficam dentro de cada campanha."
      />
      {campanhasQuery.isLoading ? (
        <Skeleton className="h-48 w-full rounded-2xl" />
      ) : campanhasQuery.isError ? (
        <ErrorState aoTentar={() => void campanhasQuery.refetch()} />
      ) : (
        <EmptyState
          titulo="Crie uma campanha primeiro"
          descricao={
            ancora === "links"
              ? "Os links de rastreamento são gerados automaticamente para cada campanha publicada."
              : "As atualizações de prestação de contas são publicadas dentro de cada campanha."
          }
          icone={ancora === "links" ? <Link2 className="h-7 w-7" /> : <MessageSquareText className="h-7 w-7" />}
          acao={
            <div className="flex flex-wrap justify-center gap-2">
              <Link to="/painel/campanhas/nova" className={buttonClasses("primario", "md")}>
                Criar campanha
              </Link>
              <Button variante="contorno" onClick={() => void campanhasQuery.refetch()}>
                Atualizar
              </Button>
            </div>
          }
        />
      )}
    </div>
  );
}
