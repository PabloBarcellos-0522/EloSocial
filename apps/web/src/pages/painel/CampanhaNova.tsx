import { Link, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Building2, ShieldAlert } from "lucide-react";
import type { CampanhaDetalhe, CampanhaInput } from "@elosocial/shared";
import { api } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import { useTitulo } from "../../hooks/useTitulo";
import { useToast } from "../../components/ui/Toast";
import { PageHeader } from "../../components/layout/PageHeader";
import { CampanhaForm } from "../../components/painel/CampanhaForm";
import { EmptyState } from "../../components/ui/States";
import { buttonClasses } from "../../components/ui/Button";

export function CampanhaNova() {
  useTitulo("Nova campanha");
  const { organizacao } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { mostrar } = useToast();

  if (!organizacao) {
    return (
      <div>
        <PageHeader titulo="Nova campanha" subtitulo="Antes de criar campanhas, preencha os dados da instituição." />
        <EmptyState
          titulo="Cadastro da organização pendente"
          descricao="Informe documento, cidade e chave Pix para liberar a criação de campanhas."
          icone={<Building2 className="h-7 w-7" />}
          acao={
            <Link to="/painel/organizacao" className={buttonClasses("primario", "md")}>
              Preencher dados
            </Link>
          }
        />
      </div>
    );
  }

  async function salvar(dados: CampanhaInput) {
    const campanha = await api.post<CampanhaDetalhe>("/campanhas", dados);
    await queryClient.invalidateQueries({ queryKey: ["minhas-campanhas"] });
    mostrar("Rascunho criado com sucesso.", "sucesso");
    navigate(`/painel/campanhas/${campanha.id}`, { replace: true });
  }

  return (
    <div>
      <PageHeader
        titulo="Criar nova campanha"
        subtitulo="A campanha começa como rascunho. Você pode revisar e publicar quando estiver pronta."
        voltar={{ para: "/painel/campanhas", rotulo: "Minhas campanhas" }}
      />

      {!organizacao.verificada && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-[12.5px] leading-relaxed text-amber-900">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Sua organização ainda não foi verificada. Você pode criar o rascunho agora, mas a
            publicação só será permitida após a verificação dos documentos.
          </p>
        </div>
      )}

      <CampanhaForm modo="criar" aoSalvar={salvar} />
    </div>
  );
}
