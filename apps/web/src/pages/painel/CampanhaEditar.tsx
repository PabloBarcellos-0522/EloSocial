import { useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { CampanhaDetalhe, CampanhaInput } from "@elosocial/shared";
import { api } from "../../lib/api";
import { useTitulo } from "../../hooks/useTitulo";
import { useToast } from "../../components/ui/Toast";
import { PageHeader } from "../../components/layout/PageHeader";
import { CampanhaForm } from "../../components/painel/CampanhaForm";
import { Skeleton } from "../../components/ui/Skeleton";
import { ErrorState } from "../../components/ui/States";

export function CampanhaEditar() {
  const { id = "" } = useParams();
  useTitulo("Editar campanha");
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { mostrar } = useToast();

  const campanhaQuery = useQuery({
    queryKey: ["campanha-painel", id],
    queryFn: () => api.get<CampanhaDetalhe>(`/organizacoes/me/campanhas/${id}`),
    enabled: Boolean(id),
    retry: false,
  });

  const campanha = campanhaQuery.data;

  async function salvar(dados: CampanhaInput) {
    await api.patch<CampanhaDetalhe>(`/campanhas/${id}`, dados);
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["campanha-painel", id] }),
      queryClient.invalidateQueries({ queryKey: ["minhas-campanhas"] }),
    ]);
    mostrar("Campanha atualizada.", "sucesso");
    navigate(`/painel/campanhas/${id}`);
  }

  return (
    <div>
      <PageHeader
        titulo="Editar campanha"
        subtitulo="Revise as informações. Alterações ficam visíveis imediatamente na página pública."
        voltar={{ para: `/painel/campanhas/${id}`, rotulo: "Voltar para a campanha" }}
      />

      {campanhaQuery.isLoading ? (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-5">
            <Skeleton className="h-80 w-full rounded-2xl" />
            <Skeleton className="h-48 w-full rounded-2xl" />
          </div>
          <Skeleton className="h-80 w-full rounded-2xl" />
        </div>
      ) : campanhaQuery.isError || !campanha ? (
        <ErrorState
          titulo="Campanha não encontrada"
          descricao="Ela pode ter sido removida ou pertence a outra instituição."
          aoTentar={() => void campanhaQuery.refetch()}
        />
      ) : (
        <CampanhaForm modo="editar" inicial={campanha} aoSalvar={salvar} />
      )}
    </div>
  );
}
