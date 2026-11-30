import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, type Path } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  Clock,
  MapPin,
  MapPinned,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import {
  ITENS_DOACAO,
  ITEM_DOACAO_LABEL,
  pontoSchema,
  tempoRelativo,
  UF_LIST,
  type ItemDoacao,
  type PontoDoacaoDTO,
  type PontoInput,
} from "@elosocial/shared";
import { api, ApiError, mensagemDeErro, montarQuery } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import { useTitulo } from "../../hooks/useTitulo";
import { useToast } from "../../components/ui/Toast";
import { PageHeader } from "../../components/layout/PageHeader";
import { Button, buttonClasses } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import { Chip } from "../../components/ui/Chip";
import { Dialog } from "../../components/ui/Dialog";
import { Campo, Input } from "../../components/ui/Form";
import { EmptyState, ErrorState } from "../../components/ui/States";
import { Skeleton } from "../../components/ui/Skeleton";

type UF = (typeof UF_LIST)[number];

interface GeocodificacaoItem {
  rotulo: string;
  latitude: number;
  longitude: number;
}

export function Pontos() {
  useTitulo("Pontos de doação");
  const { organizacao } = useAuth();
  const { mostrar } = useToast();
  const queryClient = useQueryClient();

  const [aberto, setAberto] = useState(false);
  const [editando, setEditando] = useState<PontoDoacaoDTO | null>(null);
  const [excluir, setExcluir] = useState<PontoDoacaoDTO | null>(null);
  const [removendo, setRemovendo] = useState(false);

  const pontosQuery = useQuery({
    queryKey: ["meus-pontos"],
    queryFn: () => api.get<PontoDoacaoDTO[]>("/organizacoes/me/pontos-doacao"),
    enabled: Boolean(organizacao),
  });

  const pontos = pontosQuery.data ?? [];

  function abrirNovo() {
    setEditando(null);
    setAberto(true);
  }

  function abrirEdicao(ponto: PontoDoacaoDTO) {
    setEditando(ponto);
    setAberto(true);
  }

  async function removerPonto() {
    if (!excluir) return;
    setRemovendo(true);
    try {
      await api.delete(`/pontos-doacao/${excluir.id}`);
      await queryClient.invalidateQueries({ queryKey: ["meus-pontos"] });
      mostrar("Ponto removido.", "sucesso");
      setExcluir(null);
    } catch (e) {
      mostrar(mensagemDeErro(e), "erro");
    } finally {
      setRemovendo(false);
    }
  }

  if (!organizacao) {
    return (
      <div>
        <PageHeader titulo="Pontos de doação" subtitulo="Cadastre locais onde a comunidade pode entregar doações." />
        <EmptyState
          titulo="Cadastro da organização pendente"
          descricao="Preencha os dados da instituição antes de cadastrar pontos de coleta."
          icone={<MapPinned className="h-7 w-7" />}
          acao={
            <Link to="/painel/organizacao" className={buttonClasses("primario", "md")}>
              Preencher dados
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        titulo="Pontos de doação"
        subtitulo="Cadastre os locais de coleta que aparecem no mapa público."
        acoes={
          <Button onClick={abrirNovo} icone={<Plus className="h-4 w-4" />}>
            Novo ponto
          </Button>
        }
      />

      {pontosQuery.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-44 w-full rounded-2xl" />
          ))}
        </div>
      ) : pontosQuery.isError ? (
        <ErrorState aoTentar={() => void pontosQuery.refetch()} />
      ) : pontos.length === 0 ? (
        <EmptyState
          titulo="Nenhum ponto cadastrado"
          descricao="Adicione locais de coleta para que doadores encontrem a instituição no mapa."
          icone={<MapPinned className="h-7 w-7" />}
          acao={
            <Button variante="primario" onClick={abrirNovo} icone={<Plus className="h-4 w-4" />}>
              Cadastrar ponto
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {pontos.map((ponto) => (
            <article key={ponto.id} className="card flex flex-col p-4">
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-[14.5px] font-bold leading-snug text-ink">{ponto.nome}</h2>
                <Badge tom="neutro">{ponto.itensAceitos.length} itens</Badge>
              </div>
              <p className="mt-1.5 flex items-start gap-1.5 text-[12px] leading-relaxed text-muted">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" />
                {ponto.endereco} — {ponto.cidade}/{ponto.uf}
              </p>
              <p className="mt-1 flex items-start gap-1.5 text-[12px] leading-relaxed text-muted">
                <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" />
                {ponto.horario}
              </p>
              <div className="mt-2 flex flex-wrap gap-1">
                {ponto.itensAceitos.map((item) => (
                  <span key={item} className="rounded-full bg-canvas px-2 py-0.5 text-[10.5px] font-medium text-muted">
                    {ITEM_DOACAO_LABEL[item]}
                  </span>
                ))}
              </div>
              <p className="mt-2 text-[10.5px] text-muted">Atualizado {tempoRelativo(ponto.atualizadoEm)}</p>
              <div className="mt-auto flex gap-2 pt-3">
                <Button variante="contorno" tamanho="sm" onClick={() => abrirEdicao(ponto)} icone={<Pencil className="h-3.5 w-3.5" />}>
                  Editar
                </Button>
                <Button
                  variante="fantasma"
                  tamanho="sm"
                  className="text-danger hover:bg-danger-soft"
                  onClick={() => setExcluir(ponto)}
                  icone={<Trash2 className="h-3.5 w-3.5" />}
                >
                  Remover
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}

      <Dialog
        aberto={aberto}
        aoFechar={() => setAberto(false)}
        titulo={editando ? "Editar ponto de doação" : "Novo ponto de doação"}
        descricao="Os dados aparecem no mapa público do EloSocial."
        largura="lg"
      >
        {aberto && (
          <FormularioPonto
            key={editando?.id ?? "novo"}
            inicial={editando}
            aoConcluir={() => setAberto(false)}
          />
        )}
      </Dialog>

      <Dialog
        aberto={Boolean(excluir)}
        aoFechar={() => setExcluir(null)}
        titulo="Remover ponto de doação?"
        descricao={excluir?.nome}
        largura="sm"
      >
        <p className="text-[13.5px] leading-relaxed text-muted">
          O local deixará de aparecer no mapa público. Essa ação não pode ser desfeita.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variante="contorno" onClick={() => setExcluir(null)} disabled={removendo}>
            Cancelar
          </Button>
          <Button variante="perigo" onClick={() => void removerPonto()} carregando={removendo}>
            Remover
          </Button>
        </div>
      </Dialog>
    </div>
  );
}

function FormularioPonto({
  inicial,
  aoConcluir,
}: {
  inicial: PontoDoacaoDTO | null;
  aoConcluir: () => void;
}) {
  const { organizacao } = useAuth();
  const { mostrar } = useToast();
  const queryClient = useQueryClient();

  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [resultados, setResultados] = useState<GeocodificacaoItem[]>([]);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<PontoInput>({
    resolver: zodResolver(pontoSchema),
    defaultValues: {
      nome: inicial?.nome ?? "",
      endereco: inicial?.endereco ?? "",
      cidade: inicial?.cidade ?? organizacao?.cidade ?? "",
      uf: (inicial?.uf as UF) ?? (organizacao?.uf as UF) ?? "ES",
      latitude: inicial?.latitude ?? -20.3155,
      longitude: inicial?.longitude ?? -40.3128,
      itensAceitos: inicial?.itensAceitos ?? ["ALIMENTOS"],
      horario: inicial?.horario ?? "",
    },
  });

  const valores = watch();
  const selecionados = valores.itensAceitos ?? [];

  function alternarItem(item: ItemDoacao) {
    const conjunto = new Set(selecionados);
    if (conjunto.has(item)) conjunto.delete(item);
    else conjunto.add(item);
    setValue("itensAceitos", Array.from(conjunto), { shouldValidate: true });
  }

  async function buscarCoordenadas() {
    const consulta = [valores.endereco, valores.cidade, valores.uf].filter(Boolean).join(", ");
    if (consulta.trim().length < 4) {
      mostrar("Preencha o endereço antes de buscar.", "erro");
      return;
    }
    setBuscando(true);
    try {
      const encontrados = await api.get<GeocodificacaoItem[]>(`/geocodificacao${montarQuery({ q: consulta })}`);
      setResultados(encontrados);
      if (encontrados.length === 0) mostrar("Nenhum local encontrado. Ajuste o endereço.", "erro");
    } catch (e) {
      mostrar(mensagemDeErro(e), "erro");
    } finally {
      setBuscando(false);
    }
  }

  function usarCoordenadas(item: GeocodificacaoItem) {
    setValue("latitude", item.latitude, { shouldValidate: true });
    setValue("longitude", item.longitude, { shouldValidate: true });
    if (!valores.endereco?.trim()) setValue("endereco", item.rotulo, { shouldValidate: true });
    setResultados([]);
    mostrar("Coordenadas aplicadas.", "sucesso");
  }

  const aoEnviar = handleSubmit(async (dados) => {
    setErroGeral(null);
    try {
      if (inicial) {
        await api.patch(`/pontos-doacao/${inicial.id}`, dados);
        mostrar("Ponto atualizado.", "sucesso");
      } else {
        await api.post("/pontos-doacao", dados);
        mostrar("Ponto cadastrado.", "sucesso");
      }
      await queryClient.invalidateQueries({ queryKey: ["meus-pontos"] });
      aoConcluir();
    } catch (e) {
      if (e instanceof ApiError && e.detalhes?.length) {
        e.detalhes.forEach((detalhe) => {
          setError(detalhe.campo as Path<PontoInput>, { message: detalhe.mensagem });
        });
        setErroGeral(e.message);
      } else {
        setErroGeral(mensagemDeErro(e));
      }
    }
  });

  return (
    <form onSubmit={aoEnviar} className="space-y-4" noValidate>
      {erroGeral && (
        <div className="flex items-start gap-2 rounded-xl border border-red-100 bg-danger-soft px-3.5 py-3 text-[13px] font-medium text-danger" role="alert">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {erroGeral}
        </div>
      )}

      <Campo label="Nome do local" htmlFor="nome" erro={errors.nome?.message} obrigatorio>
        <Input id="nome" placeholder="Ex.: Sede da instituição" {...register("nome")} aria-invalid={Boolean(errors.nome)} />
      </Campo>

      <Campo
        label="Endereço"
        htmlFor="endereco"
        erro={errors.endereco?.message}
        dica="Rua, número e bairro."
        obrigatorio
      >
        <Input id="endereco" placeholder="Ex.: Rua das Flores, 123 — Centro" {...register("endereco")} aria-invalid={Boolean(errors.endereco)} />
      </Campo>

      <div className="grid gap-3 sm:grid-cols-[1fr_100px]">
        <Campo label="Cidade" htmlFor="cidade" erro={errors.cidade?.message} obrigatorio>
          <Input id="cidade" {...register("cidade")} aria-invalid={Boolean(errors.cidade)} />
        </Campo>
        <Campo label="UF" htmlFor="uf" erro={errors.uf?.message} obrigatorio>
          <select id="uf" className="field" {...register("uf")} aria-invalid={Boolean(errors.uf)}>
            {UF_LIST.map((uf) => (
              <option key={uf} value={uf}>
                {uf}
              </option>
            ))}
          </select>
        </Campo>
      </div>

      <Campo label="Horário de funcionamento" htmlFor="horario" erro={errors.horario?.message} obrigatorio>
        <Input id="horario" placeholder="Ex.: Seg a sex, 9h às 17h" {...register("horario")} aria-invalid={Boolean(errors.horario)} />
      </Campo>

      <div>
        <p className="field-label">Itens aceitos</p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {ITENS_DOACAO.map((item) => (
            <Chip key={item} ativo={selecionados.includes(item)} onClick={() => alternarItem(item)}>
              {ITEM_DOACAO_LABEL[item]}
            </Chip>
          ))}
        </div>
        {errors.itensAceitos && <p className="mt-1 text-[12.5px] font-medium text-danger">{errors.itensAceitos.message}</p>}
      </div>

      <div className="rounded-xl border border-line bg-canvas/50 p-3.5">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <p className="text-[12.5px] font-bold text-ink">Localização no mapa</p>
            <p className="text-[11.5px] text-muted">Busque pelo endereço para preencher as coordenadas.</p>
          </div>
          <Button
            type="button"
            variante="contorno"
            tamanho="sm"
            onClick={() => void buscarCoordenadas()}
            carregando={buscando}
            icone={<Search className="h-3.5 w-3.5" />}
          >
            Buscar endereço
          </Button>
        </div>

        {resultados.length > 0 && (
          <ul className="mt-2.5 space-y-1.5">
            {resultados.map((item, indice) => (
              <li key={`${item.latitude}-${item.longitude}-${indice}`}>
                <button
                  type="button"
                  onClick={() => usarCoordenadas(item)}
                  className="w-full rounded-lg border border-line bg-white px-2.5 py-2 text-left text-[11.5px] text-muted transition hover:border-brand-300 hover:text-ink"
                >
                  {item.rotulo}
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Campo label="Latitude" htmlFor="latitude" erro={errors.latitude?.message} obrigatorio>
            <Input
              id="latitude"
              type="number"
              step="any"
              {...register("latitude", { valueAsNumber: true })}
              aria-invalid={Boolean(errors.latitude)}
            />
          </Campo>
          <Campo label="Longitude" htmlFor="longitude" erro={errors.longitude?.message} obrigatorio>
            <Input
              id="longitude"
              type="number"
              step="any"
              {...register("longitude", { valueAsNumber: true })}
              aria-invalid={Boolean(errors.longitude)}
            />
          </Campo>
        </div>
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-end">
        <Button type="button" variante="contorno" onClick={aoConcluir} disabled={isSubmitting}>
          Cancelar
        </Button>
        <Button type="submit" carregando={isSubmitting}>
          {inicial ? "Salvar alterações" : "Cadastrar ponto"}
        </Button>
      </div>
    </form>
  );
}
