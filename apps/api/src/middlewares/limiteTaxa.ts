import type { Request, RequestHandler } from "express";
import { erroLimite } from "../lib/erros";

interface Registro {
  contagem: number;
  reinicia: number;
}

const armazem = new Map<string, Registro>();

setInterval(() => {
  const agora = Date.now();
  for (const [chave, registro] of armazem) {
    if (registro.reinicia <= agora) armazem.delete(chave);
  }
}, 60_000).unref();

export function criarLimitador(opcoes: {
  janelaMs: number;
  maximo: number;
  nome: string;
  porEmail?: boolean;
}): RequestHandler {
  return (req: Request, _res, next) => {
    const agora = Date.now();
    const ip = req.ip ?? "desconhecido";
    const email =
      opcoes.porEmail && typeof req.body?.email === "string"
        ? String(req.body.email).toLowerCase()
        : "";
    const chave = `${opcoes.nome}:${ip}:${email}`;
    const atual = armazem.get(chave);
    if (!atual || atual.reinicia <= agora) {
      armazem.set(chave, { contagem: 1, reinicia: agora + opcoes.janelaMs });
      return next();
    }
    atual.contagem += 1;
    if (atual.contagem > opcoes.maximo) {
      return next(erroLimite("Muitas tentativas. Aguarde alguns minutos e tente novamente."));
    }
    next();
  };
}

export const limiteLogin = criarLimitador({ janelaMs: 15 * 60_000, maximo: 5, nome: "login", porEmail: true });
export const limiteRegistro = criarLimitador({ janelaMs: 60 * 60_000, maximo: 10, nome: "registro" });
export const limiteVisita = criarLimitador({ janelaMs: 60_000, maximo: 120, nome: "visita" });
export const limitePix = criarLimitador({ janelaMs: 60_000, maximo: 30, nome: "pix" });
export const limiteDenuncia = criarLimitador({ janelaMs: 24 * 60 * 60_000, maximo: 10, nome: "denuncia" });
