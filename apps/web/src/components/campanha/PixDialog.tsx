import { useQuery } from "@tanstack/react-query";
import { AlertCircle, Check, Clock, QrCode, ShieldCheck, Smartphone } from "lucide-react";
import type { PixResultDTO } from "@elosocial/shared";
import { formatBRL } from "@elosocial/shared";
import { api, mensagemDeErro } from "../../lib/api";
import { Dialog } from "../ui/Dialog";
import { CopyButton } from "../ui/CopyButton";
import { Spinner } from "../ui/Spinner";
import { Button } from "../ui/Button";
import { cn } from "../../lib/utils";

export function PixDialog({
  aberto,
  aoFechar,
  slug,
  valor,
  src,
}: {
  aberto: boolean;
  aoFechar: () => void;
  slug: string;
  valor: number;
  src?: string | null;
}) {
  const pixQuery = useQuery({
    queryKey: ["pix", slug, valor, src ?? "dir"],
    queryFn: () =>
      api.post<PixResultDTO>(`/public/campanhas/${slug}/pix`, {
        valor,
        src: src ?? null,
        repetida: false,
      }),
    enabled: aberto && valor >= 1,
    retry: false,
    staleTime: 0,
  });

  return (
    <Dialog
      aberto={aberto}
      aoFechar={aoFechar}
      titulo="Doar com Pix"
      descricao="O valor vai direto para a conta da instituição."
      largura="sm"
    >
      {pixQuery.isLoading ? (
        <div className="flex flex-col items-center justify-center gap-3 py-10 text-muted">
          <Spinner className="h-7 w-7 text-brand-600" />
          <p className="text-sm">Gerando seu Pix seguro…</p>
        </div>
      ) : pixQuery.isError ? (
        <div className="rounded-2xl border border-red-100 bg-danger-soft p-5 text-center">
          <AlertCircle className="mx-auto h-8 w-8 text-danger" />
          <p className="mt-2 text-sm font-semibold text-ink">Não foi possível gerar o Pix</p>
          <p className="mt-1 text-[13px] text-muted">{mensagemDeErro(pixQuery.error)}</p>
          <Button variante="contorno" className="mt-4" onClick={() => void pixQuery.refetch()}>
            Tentar novamente
          </Button>
        </div>
      ) : pixQuery.data ? (
        <div className="space-y-5">
          <div className="rounded-2xl bg-brand-950 p-4 text-center text-white">
            <p className="text-[11.5px] font-semibold uppercase tracking-wider text-brand-200">Valor da doação</p>
            <p className="mt-1 text-3xl font-extrabold">{formatBRL(pixQuery.data.valor)}</p>
            <p className="mt-1 text-[12px] text-brand-100/85">
              Para <strong className="text-white">{pixQuery.data.recebedor.nome}</strong> · {pixQuery.data.recebedor.cidade}
            </p>
          </div>

          <div className="flex justify-center">
            <div
              className={cn(
                "grid h-52 w-52 place-items-center rounded-2xl border border-line bg-white p-3",
                "[&>svg]:h-full [&>svg]:w-full",
              )}
              dangerouslySetInnerHTML={{ __html: pixQuery.data.qrCodeSvg }}
              role="img"
              aria-label="QR Code Pix da doação"
            />
          </div>

          <div>
            <p className="mb-1.5 text-[12px] font-semibold text-ink">Pix copia e cola</p>
            <div className="rounded-xl border border-line bg-canvas p-2.5">
              <p className="line-clamp-2 break-all font-mono text-[10.5px] leading-relaxed text-muted">
                {pixQuery.data.payload}
              </p>
            </div>
            <CopyButton texto={pixQuery.data.payload} rotulo="Copiar código Pix" rotuloCopiado="Código copiado!" className="mt-2 w-full" />
          </div>

          <ol className="space-y-2 rounded-2xl bg-brand-50 p-3.5 text-[12.5px] leading-relaxed text-brand-900">
            <li className="flex gap-2">
              <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
              Abra o app do seu banco e escolha <strong>Pix</strong>.
            </li>
            <li className="flex gap-2">
              <QrCode className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
              Escaneie o QR Code ou cole o código copia e cola.
            </li>
            <li className="flex gap-2">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
              Confira o valor e finalize. O dinheiro vai direto para a instituição.
            </li>
          </ol>

          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11.5px] leading-relaxed text-amber-900">
            <Clock className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              O EloSocial <strong>não processa o pagamento</strong> e não confirma a doação. A atualização
              do saldo é feita pela própria instituição.
            </p>
          </div>

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-muted">
            <ShieldCheck className="h-3.5 w-3.5 text-brand-600" />
            Chave Pix: {pixQuery.data.recebedor.chaveMascarada} · TXID {pixQuery.data.txid.slice(0, 12)}
          </div>
        </div>
      ) : null}
    </Dialog>
  );
}
