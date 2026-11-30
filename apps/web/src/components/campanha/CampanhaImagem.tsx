import { gradientePorId } from "@elosocial/shared";
import type { CampanhaCard } from "@elosocial/shared";
import { cn } from "../../lib/utils";
import { CATEGORIA_ICONE } from "./categorias";

export function CampanhaImagem({
  campanha,
  className,
  icone = true,
}: {
  campanha: Pick<CampanhaCard, "id" | "titulo" | "categoria" | "imagemUrl">;
  className?: string;
  icone?: boolean;
}) {
  const Icone = CATEGORIA_ICONE[campanha.categoria];

  if (campanha.imagemUrl) {
    return (
      <div className={cn("relative overflow-hidden bg-brand-100", className)}>
        <img
          src={campanha.imagemUrl}
          alt={campanha.titulo}
          loading="lazy"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-950/35 via-transparent to-transparent" />
      </div>
    );
  }

  return (
    <div
      className={cn("relative overflow-hidden", className)}
      style={{ backgroundImage: gradientePorId(campanha.id) }}
      role="img"
      aria-label={`Ilustração da campanha ${campanha.titulo}`}
    >
      <div
        className="absolute inset-0 opacity-40 mix-blend-soft-light"
        style={{
          backgroundImage:
            "radial-gradient(circle at 18% 18%, rgba(255,255,255,0.55) 0, transparent 32%), radial-gradient(circle at 82% 10%, rgba(255,255,255,0.28) 0, transparent 26%), radial-gradient(circle at 65% 88%, rgba(0,0,0,0.22) 0, transparent 38%)",
        }}
      />
      <div className="absolute -left-6 -top-8 h-28 w-28 rounded-full border-[14px] border-white/10" />
      <div className="absolute bottom-2 left-4 h-16 w-16 rounded-full border-[10px] border-white/10" />
      {icone && (
        <Icone
          className="absolute -bottom-5 -right-3 h-32 w-32 -rotate-12 text-white/25"
          strokeWidth={1.2}
          aria-hidden="true"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-brand-950/25 via-transparent to-transparent" />
    </div>
  );
}
