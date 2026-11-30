import type { LucideIcon } from "lucide-react";
import {
  Baby,
  HeartHandshake,
  HeartPulse,
  LifeBuoy,
  PawPrint,
  UtensilsCrossed,
} from "lucide-react";
import type { Categoria } from "@elosocial/shared";

export const CATEGORIA_ICONE: Record<Categoria, LucideIcon> = {
  FOME: UtensilsCrossed,
  SAUDE: HeartPulse,
  CRIANCA: Baby,
  EMERGENCIA: LifeBuoy,
  ANIMAIS: PawPrint,
  OUTRA: HeartHandshake,
};
