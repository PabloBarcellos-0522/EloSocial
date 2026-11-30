import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { copiarTexto } from "../../lib/utils";
import { Button, type Tamanho, type Variante } from "./Button";

export function CopyButton({
  texto,
  rotulo = "Copiar",
  rotuloCopiado = "Copiado!",
  variante = "contorno",
  tamanho = "md",
  className,
  aoCopiar,
  aoFalhar,
}: {
  texto: string;
  rotulo?: string;
  rotuloCopiado?: string;
  variante?: Variante;
  tamanho?: Tamanho;
  className?: string;
  aoCopiar?: () => void;
  aoFalhar?: () => void;
}) {
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    const ok = await copiarTexto(texto);
    if (ok) {
      setCopiado(true);
      aoCopiar?.();
      window.setTimeout(() => setCopiado(false), 2200);
    } else {
      aoFalhar?.();
    }
  }

  return (
    <Button
      type="button"
      variante={variante}
      tamanho={tamanho}
      onClick={copiar}
      className={className}
      icone={copiado ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
      aria-live="polite"
    >
      {copiado ? rotuloCopiado : rotulo}
    </Button>
  );
}
