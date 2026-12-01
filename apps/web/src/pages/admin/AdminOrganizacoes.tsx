import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, Building2, CalendarDays, KeyRound, Mail, ShieldOff, ShieldCheck, UserRound } from "lucide-react";
import {
  formatData,
  type ListaPaginada,
  type VerificacaoOrganizacaoDTO,
} from "@elosocial/shared";
import { api, mensagemDeErro, montarQuery } from "../../lib/api";
import { useTitulo } from "../../hooks/useTitulo";
import { useToast } from "../../components/ui/Toast";
import { PageHeader } from "../../components/layout/PageHeader";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Chip } from "../../components/ui/Chip";
import { CopyButton } from "../../components/ui/CopyButton";
import { Dialog } from "../../components/ui/Dialog";
import { Campo, Input } from "../../components/ui/Form";
import { EmptyState, ErrorState } from "../../components/ui/States";
import { Skeleton } from "../../components/ui/Skeleton";

type Filtro = "TODAS" | "PENDENTES" | "VERIFICADAS";

interface UsuarioBusca {
  id: string;
  nome: string;
  email: string;
  perfil: string;
}

interface SenhaRedefinida {
  email: string;
  senhaTemporaria: string;
  aviso: string;
}

function formatarDocumento(valor: string): string {
  const digitos = valor.replace(/\D/g, "");
  if (digitos.length === 11) return digitos.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
  if (digitos.length === 14) return digitos.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, "$1.$2.$3/$4-$5");
  return valor;
}

export function AdminOrganizacoes() {
  useTitulo("Organizações · Administração");
  const { mostrar } = useToast();
  const queryClient = useQueryClient();

  const [filtro, setFiltro] = useState<Filtro>("TODAS");
  const [processando, setProcessando] = useState<string | null>(null);
  const [resetar, setResetar] = useState<VerificacaoOrganizacaoDTO | null>(null);
  const [emailBusca, setEmailBusca] = useState("");
  const [buscando, setBuscando] = useState(false);
  const [senha, setSenha] = useState<SenhaRedefinida | null>(null);

  const verificadaParam = filtro === "PENDENTES" ? "false" : filtro === "VERIFICADAS" ? "true" : undefined;

  const orgsQuery = useQuery({
    queryKey: ["admin-organizacoes", filtro],
    queryFn: () =>
      api.get<ListaPaginada<VerificacaoOrganizacaoDTO>>(
        `/admin/organizacoes${montarQuery({ limite: 50, verificada: verificadaParam })}`,
      ),
  });

  const orgs = orgsQuery.data?.dados ?? [];

  async function recarregar() {
    await queryClient.invalidateQueries({ queryKey: ["admin-organizacoes"] });
  }

  async function verificar(org: VerificacaoOrganizacaoDTO, acao: "verificar" | "remover") {
    setProcessando(org.id);
    try {
      await api.post(
        `/admin/organizacoes/${org.id}/${acao === "verificar" ? "verificar" : "remover-verificacao"}`,
      );
      await recarregar();
      mostrar(acao === "verificar" ? "Organização verificada." : "Verificação removida.", "sucesso");
    } catch (e) {
      mostrar(mensagemDeErro(e), "erro");
    } finally {
      setProcessando(null);
    }
  }

  async function abrirReset(org: VerificacaoOrganizacaoDTO) {
    setResetar(org);
    setEmailBusca(org.responsavel.email === "—" ? "" : org.responsavel.email);
    setSenha(null);
  }

  async function redefinirSenha() {
    if (!emailBusca.trim()) {
      mostrar("Informe o e-mail do responsável.", "erro");
      return;
    }
    setBuscando(true);
    try {
      const usuarios = await api.get<UsuarioBusca[]>(
        `/admin/usuarios/busca${montarQuery({ email: emailBusca.trim() })}`,
      );
      if (usuarios.length === 0) {
        mostrar("Nenhum usuário encontrado com este e-mail.", "erro");
        return;
      }
      const resultado = await api.post<{ senhaTemporaria: string; aviso: string }>(
        `/admin/usuarios/${usuarios[0].id}/redefinir-senha`,
      );
      setSenha({
        email: usuarios[0].email,
        senhaTemporaria: resultado.senhaTemporaria,
        aviso: resultado.aviso,
      });
      mostrar("Senha temporária gerada.", "sucesso");
    } catch (e) {
      mostrar(mensagemDeErro(e), "erro");
    } finally {
      setBuscando(false);
    }
  }

  const pendentes = orgs.filter((o) => !o.verificada).length;

  return (
    <div>
      <PageHeader
        titulo="Organizações"
        subtitulo="Verifique instituições e gerencie o acesso ao painel."
        acoes={
          pendentes > 0 ? (
            <Badge tom="aviso">
              <ShieldCheck className="h-3.5 w-3.5" /> {pendentes} pendente{pendentes === 1 ? "" : "s"}
            </Badge>
          ) : undefined
        }
      />

      <div className="mb-5 flex flex-wrap gap-2">
        {(["TODAS", "PENDENTES", "VERIFICADAS"] as Filtro[]).map((f) => (
          <Chip key={f} ativo={filtro === f} onClick={() => setFiltro(f)}>
            {f === "TODAS" ? "Todas" : f === "PENDENTES" ? "Pendentes" : "Verificadas"}
          </Chip>
        ))}
      </div>

      {orgsQuery.isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-44 w-full rounded-2xl" />
          ))}
        </div>
      ) : orgsQuery.isError ? (
        <ErrorState aoTentar={() => void orgsQuery.refetch()} />
      ) : orgs.length === 0 ? (
        <EmptyState
          titulo="Nenhuma organização neste filtro"
          descricao="Instituições cadastradas aparecerão aqui para verificação."
          icone={<Building2 className="h-7 w-7" />}
        />
      ) : (
        <div className="space-y-3">
          {orgs.map((org) => (
            <article key={org.id} className="card p-4 sm:p-5">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-[14.5px] font-bold text-ink">{org.nome}</h2>
                    {org.verificada ? (
                      <Badge tom="sucesso">
                        <BadgeCheck className="h-3.5 w-3.5" /> Verificada
                      </Badge>
                    ) : (
                      <Badge tom="aviso">
                        <ShieldCheck className="h-3.5 w-3.5" /> Pendente
                      </Badge>
                    )}
                  </div>
                  <p className="mt-1 text-[12px] text-muted">
                    {org.cidade}/{org.uf} · {formatarDocumento(org.documento)}
                  </p>
                  {org.descricao && (
                    <p className="mt-1.5 max-w-2xl text-[12px] leading-relaxed text-muted">{org.descricao}</p>
                  )}
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11.5px] text-muted">
                    <span className="flex items-center gap-1">
                      <UserRound className="h-3.5 w-3.5" /> {org.responsavel.nome}
                    </span>
                    <span className="flex items-center gap-1">
                      <Mail className="h-3.5 w-3.5" /> {org.responsavel.email}
                    </span>
                    <span className="flex items-center gap-1">
                      <CalendarDays className="h-3.5 w-3.5" /> Cadastro em {formatData(org.criadaEm)}
                    </span>
                    <span>
                      {org.campanhas} campanha{org.campanhas === 1 ? "" : "s"}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap gap-1.5">
                  {org.verificada ? (
                    <Button
                      variante="contorno"
                      tamanho="sm"
                      onClick={() => void verificar(org, "remover")}
                      carregando={processando === org.id}
                      icone={<ShieldOff className="h-3.5 w-3.5" />}
                    >
                      Remover verificação
                    </Button>
                  ) : (
                    <Button
                      variante="primario"
                      tamanho="sm"
                      onClick={() => void verificar(org, "verificar")}
                      carregando={processando === org.id}
                      icone={<ShieldCheck className="h-3.5 w-3.5" />}
                    >
                      Verificar
                    </Button>
                  )}
                  <Button
                    variante="fantasma"
                    tamanho="sm"
                    onClick={() => void abrirReset(org)}
                    icone={<KeyRound className="h-3.5 w-3.5" />}
                  >
                    Redefinir senha
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Dialog
        aberto={Boolean(resetar)}
        aoFechar={() => {
          setResetar(null);
          setSenha(null);
        }}
        titulo="Redefinir senha do responsável"
        descricao={resetar?.nome}
      >
        {senha ? (
          <div>
            <p className="text-[13px] leading-relaxed text-muted">{senha.aviso} Troca obrigatória no próximo acesso.</p>
            <div className="mt-3 rounded-xl border border-brand-200 bg-brand-50 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-800">Senha temporária</p>
              <p className="mt-1 select-all font-mono text-[18px] font-bold tracking-wider text-brand-900">
                {senha.senhaTemporaria}
              </p>
              <p className="mt-1 text-[11px] text-brand-900/70">{senha.email}</p>
            </div>
            <div className="mt-4 flex flex-wrap justify-end gap-2">
              <CopyButton texto={senha.senhaTemporaria} rotulo="Copiar senha" variante="contorno" />
              <Button
                onClick={() => {
                  setResetar(null);
                  setSenha(null);
                }}
              >
                Concluir
              </Button>
            </div>
          </div>
        ) : (
          <div>
            <p className="text-[13px] leading-relaxed text-muted">
              Informe o e-mail do usuário responsável. Uma senha temporária será gerada e exibida
              apenas uma vez.
            </p>
            <div className="mt-4">
              <Campo label="E-mail do responsável" htmlFor="emailBusca" obrigatorio>
                <Input
                  id="emailBusca"
                  type="email"
                  placeholder="responsavel@instituicao.org"
                  value={emailBusca}
                  onChange={(e) => setEmailBusca(e.target.value)}
                />
              </Campo>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <Button
                variante="contorno"
                onClick={() => {
                  setResetar(null);
                  setSenha(null);
                }}
                disabled={buscando}
              >
                Cancelar
              </Button>
              <Button onClick={() => void redefinirSenha()} carregando={buscando} icone={<KeyRound className="h-4 w-4" />}>
                Gerar senha temporária
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
