import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useForm, type Path } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, BadgeCheck, Building2, Info, Lock, Save, ShieldAlert } from "lucide-react";
import {
  organizacaoSchema,
  TIPO_CHAVE_PIX_LABEL,
  TIPOS_CHAVE_PIX,
  UF_LIST,
  type OrganizacaoInput,
  type TipoChavePix,
} from "@elosocial/shared";
import { api, ApiError, mensagemDeErro } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import { useTitulo } from "../../hooks/useTitulo";
import { useToast } from "../../components/ui/Toast";
import { PageHeader } from "../../components/layout/PageHeader";
import { Button } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import { Campo, Input, Select, Textarea } from "../../components/ui/Form";

type UF = (typeof UF_LIST)[number];

export function OrganizacaoDados() {
  useTitulo("Dados da organização");
  const { organizacao, atualizar } = useAuth();
  const { mostrar } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [erroGeral, setErroGeral] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<OrganizacaoInput>({
    resolver: zodResolver(organizacaoSchema),
    defaultValues: {
      nome: organizacao?.nome ?? "",
      documento: organizacao?.documento ?? "",
      descricao: organizacao?.descricao ?? "",
      cidade: organizacao?.cidade ?? "",
      uf: (organizacao?.uf as UF) ?? "ES",
      tipoChavePix: (organizacao?.tipoChavePix as TipoChavePix) ?? "CNPJ",
      chavePix: organizacao?.chavePix ?? "",
      senhaAtual: "",
    },
  });

  const aoEnviar = handleSubmit(async (dados) => {
    setErroGeral(null);
    const payload: OrganizacaoInput = {
      ...dados,
      descricao: dados.descricao?.trim() ? dados.descricao.trim() : "",
      senhaAtual: dados.senhaAtual?.trim() ? dados.senhaAtual.trim() : undefined,
    };
    try {
      if (organizacao) {
        await api.patch("/organizacoes/me", payload);
        mostrar("Dados da organização atualizados.", "sucesso");
      } else {
        await api.post("/organizacoes", payload);
        mostrar("Organização cadastrada! Agora você pode criar campanhas.", "sucesso");
      }
      await atualizar();
      await queryClient.invalidateQueries({ queryKey: ["minhas-campanhas"] });
      if (!organizacao) navigate("/painel");
    } catch (e) {
      if (e instanceof ApiError && e.detalhes?.length) {
        e.detalhes.forEach((detalhe) => {
          setError(detalhe.campo as Path<OrganizacaoInput>, { message: detalhe.mensagem });
        });
        setErroGeral(e.message);
      } else {
        setErroGeral(mensagemDeErro(e));
      }
    }
  });

  return (
    <div>
      <PageHeader
        titulo={organizacao ? "Dados da organização" : "Cadastro da organização"}
        subtitulo={
          organizacao
            ? "Mantenha os dados atualizados. A chave Pix é usada para gerar os QR Codes das doações."
            : "Informe os dados da instituição e a chave Pix que receberá as doações."
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <form onSubmit={aoEnviar} className="space-y-5" noValidate>
          {erroGeral && (
            <div className="flex items-start gap-2 rounded-xl border border-red-100 bg-danger-soft px-3.5 py-3 text-[13px] font-medium text-danger" role="alert">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              {erroGeral}
            </div>
          )}

          <div className="card p-5 sm:p-6">
            <h2 className="text-[15px] font-bold text-ink">Informações públicas</h2>
            <p className="mt-0.5 text-[12.5px] text-muted">Aparecem no perfil da instituição e nas campanhas.</p>

            <div className="mt-4 space-y-4">
              <Campo label="Nome da instituição" htmlFor="nome" erro={errors.nome?.message} obrigatorio>
                <Input id="nome" placeholder="Ex.: Instituto Mãos Unidas" {...register("nome")} aria-invalid={Boolean(errors.nome)} />
              </Campo>

              <div className="grid gap-4 sm:grid-cols-[1fr_100px]">
                <Campo label="Cidade" htmlFor="cidade" erro={errors.cidade?.message} obrigatorio>
                  <Input id="cidade" {...register("cidade")} aria-invalid={Boolean(errors.cidade)} />
                </Campo>
                <Campo label="UF" htmlFor="uf" erro={errors.uf?.message} obrigatorio>
                  <Select id="uf" {...register("uf")} aria-invalid={Boolean(errors.uf)}>
                    {UF_LIST.map((uf) => (
                      <option key={uf} value={uf}>
                        {uf}
                      </option>
                    ))}
                  </Select>
                </Campo>
              </div>

              <Campo
                label="Descrição"
                htmlFor="descricao"
                erro={errors.descricao?.message}
                dica="Conte a missão da instituição em poucas linhas (opcional)."
              >
                <Textarea
                  id="descricao"
                  rows={4}
                  maxLength={1000}
                  placeholder="Quem vocês atendem, desde quando e qual é a missão."
                  {...register("descricao")}
                  aria-invalid={Boolean(errors.descricao)}
                />
              </Campo>

              <Campo
                label="CPF ou CNPJ"
                htmlFor="documento"
                erro={errors.documento?.message}
                dica="Usado na verificação da instituição. Não é exibido publicamente."
                obrigatorio
              >
                <Input
                  id="documento"
                  inputMode="numeric"
                  placeholder="Somente números"
                  {...register("documento")}
                  aria-invalid={Boolean(errors.documento)}
                />
              </Campo>
            </div>
          </div>

          <div className="card p-5 sm:p-6">
            <h2 className="flex items-center gap-1.5 text-[15px] font-bold text-ink">
              <Lock className="h-4 w-4 text-brand-600" /> Recebimento via Pix
            </h2>
            <p className="mt-0.5 text-[12.5px] text-muted">
              O EloSocial não intermedia valores: a doação vai direto para esta chave.
            </p>

            <div className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-[170px_1fr]">
                <Campo label="Tipo de chave" htmlFor="tipoChavePix" erro={errors.tipoChavePix?.message} obrigatorio>
                  <Select id="tipoChavePix" {...register("tipoChavePix")} aria-invalid={Boolean(errors.tipoChavePix)}>
                    {TIPOS_CHAVE_PIX.map((tipo) => (
                      <option key={tipo} value={tipo}>
                        {TIPO_CHAVE_PIX_LABEL[tipo]}
                      </option>
                    ))}
                  </Select>
                </Campo>
                <Campo label="Chave Pix" htmlFor="chavePix" erro={errors.chavePix?.message} obrigatorio>
                  <Input id="chavePix" placeholder="Chave Pix da instituição" {...register("chavePix")} aria-invalid={Boolean(errors.chavePix)} />
                </Campo>
              </div>

              {organizacao && (
                <Campo
                  label="Senha atual"
                  htmlFor="senhaAtual"
                  erro={errors.senhaAtual?.message}
                  dica="Obrigatória apenas se você alterar a chave ou o tipo de chave Pix."
                >
                  <Input
                    id="senhaAtual"
                    type="password"
                    autoComplete="current-password"
                    placeholder="Sua senha"
                    {...register("senhaAtual")}
                    aria-invalid={Boolean(errors.senhaAtual)}
                  />
                </Campo>
              )}

              <div className="flex items-start gap-2 rounded-xl bg-canvas p-3 text-[11.5px] leading-relaxed text-muted">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" />
                A chave é exibida de forma mascarada no site. O QR Code é gerado no momento da doação,
                com o valor escolhido pelo doador.
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" carregando={isSubmitting} icone={<Save className="h-4 w-4" />}>
              {organizacao ? "Salvar alterações" : "Cadastrar organização"}
            </Button>
          </div>
        </form>

        <aside className="space-y-4">
          <div className="card p-5">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-100 text-brand-700">
                <Building2 className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[13.5px] font-bold text-ink">{organizacao?.nome ?? "Nova organização"}</p>
                <p className="text-[11.5px] text-muted">
                  {organizacao ? `${organizacao.cidade}/${organizacao.uf}` : "Cadastro pendente"}
                </p>
              </div>
            </div>

            {organizacao && (
              <div className="mt-3">
                {organizacao.verificada ? (
                  <Badge tom="sucesso">
                    <BadgeCheck className="h-3.5 w-3.5" /> Verificada
                  </Badge>
                ) : (
                  <Badge tom="aviso">
                    <ShieldAlert className="h-3.5 w-3.5" /> Em análise
                  </Badge>
                )}
                <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
                  {organizacao.verificada
                    ? "Sua instituição pode publicar campanhas normalmente."
                    : "A verificação é feita pela equipe do EloSocial a partir dos documentos informados."}
                </p>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-brand-200 bg-brand-50 p-4">
            <p className="text-[12px] font-bold text-brand-900">Por que pedimos esses dados?</p>
            <ul className="mt-2 space-y-1.5 text-[11.5px] leading-relaxed text-brand-900/80">
              <li>• Nome e cidade aparecem no perfil público.</li>
              <li>• Documento e chave Pix garantem que a doação chegue à instituição certa.</li>
              <li>• A verificação protege doadores e reduz o risco de fraude.</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
