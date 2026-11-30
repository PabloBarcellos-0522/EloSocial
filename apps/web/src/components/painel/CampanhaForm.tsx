import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm, type Path } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  CalendarDays,
  ImageIcon,
  Lightbulb,
  Save,
  Sparkles,
  Target,
} from "lucide-react";
import {
  CATEGORIAS,
  CATEGORIA_DESCRICAO,
  CATEGORIA_LABEL,
  campanhaSchema,
  inputDateHoje,
  type CampanhaDetalhe,
  type CampanhaInput,
} from "@elosocial/shared";
import { ApiError, mensagemDeErro, uploadImagemCloudinary } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import { Button, buttonClasses } from "../ui/Button";
import { Campo, Input, Select, Textarea } from "../ui/Form";
import { CategoryBadge } from "../ui/Badge";
import { CampanhaImagem } from "../campanha/CampanhaImagem";
import { BadgeCheck } from "lucide-react";

function dataPadrao(): string {
  const d = new Date();
  d.setDate(d.getDate() + 30);
  return d.toISOString().slice(0, 10);
}

async function redimensionarImagem(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  const img = await createImageBitmap(file);
  const max = 1600; const scale = Math.min(1, max / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas"); canvas.width = Math.round(img.width*scale); canvas.height = Math.round(img.height*scale);
  const ctx = canvas.getContext("2d"); if(!ctx) return file; ctx.drawImage(img,0,0,canvas.width,canvas.height);
  const blob: Blob = await new Promise((resolve)=>canvas.toBlob((b)=>resolve(b||file), "image/jpeg", 0.86));
  return new File([blob], file.name.replace(/.[^.]+$/, ".jpg"), { type: "image/jpeg" });
}

export function CampanhaForm({
  modo,
  inicial,
  aoSalvar,
}: {
  modo: "criar" | "editar";
  inicial?: CampanhaDetalhe;
  aoSalvar: (dados: CampanhaInput) => Promise<void>;
}) {
  const { organizacao } = useAuth();
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [subindoImagem, setSubindoImagem] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CampanhaInput>({
    resolver: zodResolver(campanhaSchema),
    defaultValues: {
      titulo: inicial?.titulo ?? "",
      descricao: inicial?.descricao ?? "",
      categoria: inicial?.categoria ?? "FOME",
      meta: inicial ? Number(inicial.meta) : 5000,
      dataFim: inicial?.dataFim ?? dataPadrao(),
      imagemUrl: inicial?.imagemUrl ?? null,
    },
  });

  const valores = watch();
  const descricaoLength = valores.descricao?.length ?? 0;

  const aoEnviar = handleSubmit(async (dados) => {
    setErroGeral(null);
    try {
      await aoSalvar({
        ...dados,
        imagemUrl: dados.imagemUrl?.trim() ? dados.imagemUrl.trim() : null,
      });
    } catch (e) {
      if (e instanceof ApiError && e.detalhes?.length) {
        e.detalhes.forEach((detalhe) => {
          setError(detalhe.campo as Path<CampanhaInput>, { message: detalhe.mensagem });
        });
        setErroGeral(e.message);
      } else {
        setErroGeral(mensagemDeErro(e));
      }
    }
  });

  const previa = {
    id: inicial?.id ?? "preview-campanha",
    titulo: valores.titulo || "Título da sua campanha",
    categoria: valores.categoria ?? "FOME",
    imagemUrl: valores.imagemUrl?.trim() ? valores.imagemUrl : null,
  };

  return (
    <form onSubmit={aoEnviar} className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]" noValidate>
      <div className="space-y-5">
        {erroGeral && (
          <div className="flex items-start gap-2 rounded-xl border border-red-100 bg-danger-soft px-3.5 py-3 text-[13px] font-medium text-danger" role="alert">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {erroGeral}
          </div>
        )}

        <div className="card p-5 sm:p-6">
          <h2 className="text-[15px] font-bold text-ink">Informações da campanha</h2>
          <p className="mt-0.5 text-[12.5px] text-muted">Explique a causa de forma clara e objetiva.</p>

          <div className="mt-4 space-y-4">
            <Campo label="Título" htmlFor="titulo" erro={errors.titulo?.message} dica="Entre 5 e 120 caracteres." obrigatorio>
              <Input
                id="titulo"
                placeholder="Ex.: Cestas básicas para 120 famílias"
                maxLength={120}
                aria-invalid={Boolean(errors.titulo)}
                {...register("titulo")}
              />
            </Campo>

            <Campo label="Categoria" htmlFor="categoria" erro={errors.categoria?.message} dica={CATEGORIA_DESCRICAO[valores.categoria ?? "FOME"]} obrigatorio>
              <Select id="categoria" aria-invalid={Boolean(errors.categoria)} {...register("categoria")}>
                {CATEGORIAS.map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORIA_LABEL[cat]}
                  </option>
                ))}
              </Select>
            </Campo>

            <Campo
              label="Descrição"
              htmlFor="descricao"
              erro={errors.descricao?.message}
              dica={`${descricaoLength}/5000 caracteres · mínimo de 20.`}
              obrigatorio
            >
              <Textarea
                id="descricao"
                rows={7}
                maxLength={5000}
                placeholder="Conte quem será ajudado, o que será comprado e como a doação fará diferença. Transparência gera confiança."
                aria-invalid={Boolean(errors.descricao)}
                {...register("descricao")}
              />
            </Campo>
          </div>
        </div>

        <div className="card p-5 sm:p-6">
          <h2 className="text-[15px] font-bold text-ink">Meta e prazo</h2>
          <p className="mt-0.5 text-[12.5px] text-muted">Defina quanto precisa arrecadar e até quando.</p>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Campo label="Meta de arrecadação" htmlFor="meta" erro={errors.meta?.message} obrigatorio>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted">
                  R$
                </span>
                <Input
                  id="meta"
                  type="number"
                  min={1}
                  step="0.01"
                  inputMode="decimal"
                  className="pl-10"
                  aria-invalid={Boolean(errors.meta)}
                  {...register("meta", { valueAsNumber: true })}
                />
              </div>
            </Campo>

            <Campo label="Data limite" htmlFor="dataFim" erro={errors.dataFim?.message} obrigatorio>
              <div className="relative">
                <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <Input
                  id="dataFim"
                  type="date"
                  min={inputDateHoje()}
                  className="pl-9"
                  aria-invalid={Boolean(errors.dataFim)}
                  {...register("dataFim")}
                />
              </div>
            </Campo>
          </div>

          <div className="mt-4 rounded-xl bg-canvas p-3.5 text-[12px] leading-relaxed text-muted">
            <p className="flex items-center gap-1.5 font-semibold text-ink">
              <Target className="h-3.5 w-3.5 text-brand-600" /> Como funciona a meta
            </p>
            <p className="mt-1">
              A meta é o valor total que a instituição precisa. Você atualiza o saldo arrecadado
              manualmente, com base no que entrar na conta Pix da organização.
            </p>
          </div>
        </div>

        <div className="card p-5 sm:p-6">
          <h2 className="text-[15px] font-bold text-ink">Imagem de capa</h2>
          <p className="mt-0.5 text-[12.5px] text-muted">Opcional. Sem imagem, criamos uma arte com a identidade da causa.</p>

          <div className="mt-4">
            <Campo
              label="URL da imagem"
              htmlFor="imagemUrl"
              erro={errors.imagemUrl?.message}
              dica="Use uma imagem pública (JPG, PNG ou WebP) com boa resolução."
            >
              <div className="relative">
                <ImageIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <Input
                  id="imagemUrl"
                  type="url"
                  placeholder="https://…"
                  className="pl-9"
                  aria-invalid={Boolean(errors.imagemUrl)}
                  {...register("imagemUrl", {
                    setValueAs: (v) => (typeof v === "string" && v.trim() === "" ? null : v),
                  })}
                />
              </div>
            </Campo>
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Link to={inicial ? `/painel/campanhas/${inicial.id}` : "/painel/campanhas"} className={buttonClasses("contorno", "md")}>
            Cancelar
          </Link>
          <Button type="submit" carregando={isSubmitting} icone={<Save className="h-4 w-4" />}>
            {modo === "criar" ? "Salvar rascunho" : "Salvar alterações"}
          </Button>
        </div>
      </div>

      <aside className="space-y-4">
        <div className="lg:sticky lg:top-24">
          <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted">
            <Sparkles className="h-3.5 w-3.5" /> Prévia do card
          </p>
          <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-soft">
            <div className="relative">
              <CampanhaImagem campanha={previa} className="h-36 w-full" />
              <div className="absolute left-3 top-3">
                <CategoryBadge categoria={previa.categoria} />
              </div>
              <div className="absolute right-3 top-3 rounded-full bg-white/92 px-2.5 py-1 text-[10.5px] font-bold text-brand-700 backdrop-blur">
                {modo === "criar" ? "Rascunho" : "Prévia"}
              </div>
            </div>
            <div className="p-4">
              <p className="flex items-center gap-1 text-[11.5px] text-muted">
                <span className="truncate">{organizacao?.nome ?? "Sua organização"}</span>
                {organizacao?.verificada && <BadgeCheck className="h-3.5 w-3.5 text-brand-600" />}
              </p>
              <h3 className="mt-1 line-clamp-2 text-[14.5px] font-bold leading-snug text-ink">{previa.titulo}</h3>
              <p className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-muted">
                {valores.descricao || "A descrição da campanha aparecerá aqui para quem for doar."}
              </p>
              <div className="mt-3">
                <p className="text-[13px] font-extrabold text-ink">R$ 0,00</p>
                <p className="text-[10.5px] text-muted">
                  de {Number.isFinite(valores.meta) ? `R$ ${Number(valores.meta).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}` : "R$ 0,00"}
                </p>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-line">
                  <div className="h-full w-0 rounded-full bg-gradient-to-r from-accent-400 to-accent-600" />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-brand-200 bg-brand-50 p-4">
            <p className="flex items-center gap-1.5 text-[12px] font-bold text-brand-900">
              <Lightbulb className="h-3.5 w-3.5 text-accent-600" /> Dicas para uma boa campanha
            </p>
            <ul className="mt-2 space-y-1.5 text-[11.5px] leading-relaxed text-brand-900/80">
              <li>• Diga exatamente quem será ajudado e como.</li>
              <li>• Informe o que será comprado com o valor.</li>
              <li>• Use uma imagem real e acolhedora, se possível.</li>
              <li>• Atualize o saldo sempre que receber doações.</li>
            </ul>
          </div>
        </div>
      </aside>
    </form>
  );
}
