const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const numberFmt = new Intl.NumberFormat("pt-BR");

export function formatBRL(valor: string | number | null | undefined): string {
  const numero = typeof valor === "string" ? Number(valor) : valor ?? 0;
  return brl.format(Number.isFinite(numero) ? numero : 0);
}

export function formatBRLCompacto(valor: string | number): string {
  const numero = typeof valor === "string" ? Number(valor) : valor;
  if (!Number.isFinite(numero)) return "R$ 0";
  if (numero >= 1_000_000) return `R$ ${(numero / 1_000_000).toFixed(1).replace(".", ",")} mi`;
  if (numero >= 1_000) return `R$ ${(numero / 1_000).toFixed(1).replace(".", ",")} mil`;
  return formatBRL(numero);
}

export function formatNumero(valor: number): string {
  return numberFmt.format(valor);
}

export function formatPercent(valor: number | null | undefined, casas = 1): string {
  if (valor === null || valor === undefined || !Number.isFinite(valor)) return "—";
  return `${valor.toFixed(casas).replace(".", ",")}%`;
}

export function formatVariacao(valor: number | null | undefined): string {
  if (valor === null || valor === undefined || !Number.isFinite(valor)) return "—";
  const sinal = valor > 0 ? "+" : "";
  return `${sinal}${valor.toFixed(0)}%`;
}

export function percentual(saldo: string | number, meta: string | number): number {
  const s = Number(saldo);
  const m = Number(meta);
  if (!m || !Number.isFinite(s)) return 0;
  return Math.round((s / m) * 1000) / 10;
}

export function formatData(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso.length <= 10 ? `${iso}T12:00:00` : iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" }).format(d);
}

export function formatDataCurta(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso.length <= 10 ? `${iso}T12:00:00` : iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short" }).format(d).replace(".", "");
}

export function formatDataLonga(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso.length <= 10 ? `${iso}T12:00:00` : iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric" }).format(d);
}

export function formatDataHora(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function tempoRelativo(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const diff = Date.now() - d.getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  const horas = Math.floor(min / 60);
  if (horas < 24) return `há ${horas} h`;
  const dias = Math.floor(horas / 24);
  if (dias < 30) return `há ${dias} ${dias === 1 ? "dia" : "dias"}`;
  const meses = Math.floor(dias / 30);
  if (meses < 12) return `há ${meses} ${meses === 1 ? "mês" : "meses"}`;
  const anos = Math.floor(meses / 12);
  return `há ${anos} ${anos === 1 ? "ano" : "anos"}`;
}

export function slugify(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function iniciais(nome: string | null | undefined): string {
  return String(nome ?? "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("") || "?";
}

export function primeiroNome(nome: string): string {
  return nome.split(/\s+/)[0] ?? nome;
}

const GRADIENTES = [
  "linear-gradient(135deg, #E07A2F 0%, #C9541C 100%)",
  "linear-gradient(135deg, #14776B 0%, #0B4F45 100%)",
  "linear-gradient(135deg, #2E6DA4 0%, #1C4B75 100%)",
  "linear-gradient(135deg, #6B4E9E 0%, #4A3273 100%)",
  "linear-gradient(135deg, #D8A31C 0%, #B07C08 100%)",
  "linear-gradient(135deg, #3E8E5A 0%, #24623B 100%)",
];

function hashString(valor: string): number {
  let hash = 0;
  for (let i = 0; i < valor.length; i++) {
    hash = (hash << 5) - hash + valor.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export function gradientePorId(id: string): string {
  return GRADIENTES[hashString(id) % GRADIENTES.length];
}

export function dataHojeSaoPaulo(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function inputDateHoje(): string {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}
