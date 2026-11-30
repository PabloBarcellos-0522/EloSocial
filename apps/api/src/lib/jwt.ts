import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { erroNaoAutenticado } from "./erros";

export interface TokenPayload {
  sub: string;
  perfil: string;
}

export function assinarToken(usuarioId: string, perfil: string): string {
  return jwt.sign({ perfil }, env.JWT_SECRET, {
    subject: usuarioId,
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions["expiresIn"],
  });
}

export function verificarToken(token: string): TokenPayload {
  try {
    const decodificado = jwt.verify(token, env.JWT_SECRET) as jwt.JwtPayload;
    if (!decodificado.sub) throw new Error("sem sub");
    return { sub: decodificado.sub, perfil: String(decodificado.perfil ?? "") };
  } catch {
    throw erroNaoAutenticado("Sua sessão expirou. Entre novamente.");
  }
}

export const COOKIE_SESSAO = "elosocial_token";

export const opcoesCookie = {
  httpOnly: true,
  secure: env.isProduction,
  sameSite: "lax" as const,
  path: "/",
  maxAge: 8 * 60 * 60 * 1000,
};
