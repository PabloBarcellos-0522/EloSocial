import { dataHojeSaoPaulo, type Periodo } from "@elosocial/shared";

export function addDias(data: string, dias: number): string {
  const d = new Date(`${data}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

export function diferencaDias(de: string, ate: string): number {
  const a = new Date(`${de}T12:00:00Z`).getTime();
  const b = new Date(`${ate}T12:00:00Z`).getTime();
  return Math.round((b - a) / 86_400_000);
}

export interface IntervaloPeriodo {
  de: string | null;
  ate: string;
  anteriorDe: string | null;
  anteriorAte: string | null;
}

export function intervaloPeriodo(periodo: Periodo): IntervaloPeriodo {
  const ate = dataHojeSaoPaulo();
  if (periodo === "total") {
    return { de: null, ate, anteriorDe: null, anteriorAte: null };
  }
  const dias = periodo === "7d" ? 7 : periodo === "30d" ? 30 : 90;
  const de = addDias(ate, -(dias - 1));
  const anteriorAte = addDias(de, -1);
  const anteriorDe = addDias(anteriorAte, -(dias - 1));
  return { de, ate, anteriorDe, anteriorAte };
}

export function agoraIso(): string {
  return new Date().toISOString();
}
