import { CheckCircle2, Clock3, FileEdit, PauseCircle } from "lucide-react";
import { STATUS_CAMPANHA_LABEL, type StatusCampanha } from "@elosocial/shared";
import { Badge } from "../ui/Badge";

const MAPA = {
  RASCUNHO: { tom: "neutro" as const, icone: FileEdit },
  ATIVA: { tom: "sucesso" as const, icone: CheckCircle2 },
  ENCERRADA: { tom: "brand" as const, icone: Clock3 },
  SUSPENSA: { tom: "perigo" as const, icone: PauseCircle },
};

export function StatusCampanhaBadge({ status }: { status: StatusCampanha }) {
  const config = MAPA[status];
  const Icone = config.icone;
  return (
    <Badge tom={config.tom}>
      <Icone className="h-3.5 w-3.5" />
      {STATUS_CAMPANHA_LABEL[status]}
    </Badge>
  );
}
