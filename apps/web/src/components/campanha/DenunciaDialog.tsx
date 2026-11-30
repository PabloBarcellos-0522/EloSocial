import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, CheckCircle2, Flag, LogIn } from "lucide-react";
import {
  MOTIVOS_DENUNCIA,
  MOTIVO_DENUNCIA_LABEL,
  type DenunciaInput,
  type MotivoDenuncia,
} from "@elosocial/shared";
import { api, ApiError, mensagemDeErro } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../ui/Toast";
import { Dialog } from "../ui/Dialog";
import { Button } from "../ui/Button";
import { Campo, Select, Textarea } from "../ui/Form";

export function DenunciaDialog({
  aberto,
  aoFechar,
  slug,
  tituloCampanha,
}: {
  aberto: boolean;
  aoFechar: () => void;
  slug: string;
  tituloCampanha: string;
}) {
  const { usuario } = useAuth();
  const { mostrar } = useToast();
  const navigate = useNavigate();
  const [motivo, setMotivo] = useState<MotivoDenuncia | "">("");
  const [descricao, setDescricao] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState(false);

  useEffect(() => {
    if (aberto) {
      setMotivo("");
      setDescricao("");
      setErro(null);
      setSucesso(false);
    }
  }, [aberto]);

  async function enviar() {
    if (!motivo) {
      setErro("Selecione um motivo para a denúncia.");
      return;
    }
    setEnviando(true);
    setErro(null);
    try {
      const dados: DenunciaInput = { motivo, descricao };
      await api.post(`/campanhas/${slug}/denuncias`, dados);
      setSucesso(true);
      mostrar("Denúncia enviada. Nossa equipe vai analisar.", "sucesso");
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        aoFechar();
        mostrar("Entre na sua conta para denunciar.", "info");
        navigate("/entrar", { state: { de: `/c/${slug}` } });
        return;
      }
      setErro(mensagemDeErro(e));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Dialog
      aberto={aberto}
      aoFechar={aoFechar}
      titulo="Denunciar campanha"
      descricao={tituloCampanha}
      largura="sm"
    >
      {!usuario ? (
        <div className="text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-amber-50 text-amber-700">
            <LogIn className="h-6 w-6" />
          </span>
          <p className="mt-3 text-sm text-muted">
            Para enviar uma denúncia, é preciso estar autenticado. Assim conseguimos evitar denúncias
            falsas e acompanhar cada caso com responsabilidade.
          </p>
          <div className="mt-5 flex justify-center gap-2">
            <Button variante="contorno" onClick={aoFechar}>
              Agora não
            </Button>
            <Button onClick={() => navigate("/entrar", { state: { de: `/c/${slug}` } })} icone={<LogIn className="h-4 w-4" />}>
              Entrar para denunciar
            </Button>
          </div>
        </div>
      ) : sucesso ? (
        <div className="text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-brand-100 text-brand-700">
            <CheckCircle2 className="h-6 w-6" />
          </span>
          <p className="mt-3 text-sm font-semibold text-ink">Recebemos sua denúncia</p>
          <p className="mt-1 text-[13px] text-muted">
            A equipe do EloSocial vai analisar o caso e tomar as providências necessárias.
          </p>
          <Button className="mt-5" onClick={aoFechar}>
            Fechar
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-[12px] leading-relaxed text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>Use este canal apenas para problemas reais. Denúncias falsas podem prejudicar instituições sérias.</p>
          </div>

          <Campo label="Motivo" htmlFor="motivo" obrigatorio>
            <Select id="motivo" value={motivo} onChange={(e) => setMotivo(e.target.value as MotivoDenuncia | "")}>
              <option value="">Selecione um motivo</option>
              {MOTIVOS_DENUNCIA.map((m) => (
                <option key={m} value={m}>
                  {MOTIVO_DENUNCIA_LABEL[m]}
                </option>
              ))}
            </Select>
          </Campo>

          <Campo
            label="Descreva o que aconteceu"
            htmlFor="descricao"
            dica={`${descricao.length}/1000 caracteres`}
          >
            <Textarea
              id="descricao"
              value={descricao}
              maxLength={1000}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="Conte com detalhes o que chamou sua atenção. Não inclua dados sensíveis."
            />
          </Campo>

          {erro && (
            <p className="rounded-lg bg-danger-soft px-3 py-2 text-[13px] font-medium text-danger" role="alert">
              {erro}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <Button variante="contorno" onClick={aoFechar} disabled={enviando}>
              Cancelar
            </Button>
            <Button
              variante="perigo"
              onClick={() => void enviar()}
              carregando={enviando}
              icone={<Flag className="h-4 w-4" />}
            >
              Enviar denúncia
            </Button>
          </div>
        </div>
      )}
    </Dialog>
  );
}
