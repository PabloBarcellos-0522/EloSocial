import type { NextFunction, Request, Response } from "express";
import type { Perfil } from "@elosocial/shared";
import { and, eq, isNull } from "drizzle-orm";
import { env } from "../config/env";
import { getDb, t } from "../db/index";
import { db, type OrganizacaoEntity, type UsuarioEntity } from "../store/db";
import { COOKIE_SESSAO, verificarToken } from "../lib/jwt";
import { erroNaoAutenticado, erroProibido } from "../lib/erros";
import type { OrganizacaoAuth, UsuarioAuth } from "../types/express";

async function carregar(req: Request): Promise<void> {
  if (req.auth !== undefined) return;
  const token = req.cookies?.[COOKIE_SESSAO] as string | undefined;
  if (!token) return;
  try {
    const payload = verificarToken(token);
    if (env.hasDatabase) {
      const pg = getDb();
      const [usuario] = await pg
        .select()
        .from(t.usuarios)
        .where(and(eq(t.usuarios.id, payload.sub), eq(t.usuarios.ativo, true), isNull(t.usuarios.excluidoEm)))
        .limit(1);
      if (!usuario) return;
      const [organizacao] = await pg
        .select()
        .from(t.organizacoes)
        .where(and(eq(t.organizacoes.usuarioId, usuario.id), isNull(t.organizacoes.excluidoEm)))
        .limit(1);
      req.auth = { usuario, organizacao: organizacao ?? null };
      return;
    }

    const usuario = db.usuarios.find(
      (u) => u.id === payload.sub && u.ativo && !u.excluidoEm,
    ) as UsuarioEntity | undefined;
    if (!usuario) return;
    const organizacao =
      (db.organizacoes.find((o) => o.usuarioId === usuario.id) as OrganizacaoEntity | undefined) ?? null;
    req.auth = { usuario, organizacao };
      (req as any).senhaTemporaria = Boolean((usuario as any).senhaTemporaria);
  } catch {
    req.auth = undefined;
  }
}

function envolver(fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next);
  };
}

export const autenticacaoOpcional = envolver(async (req, _res, next) => {
  await carregar(req);
  next();
});

export const exigirLogin = envolver(async (req, _res, next) => {
  await carregar(req);
  if (!req.auth) return next(erroNaoAutenticado());
  next();
});

export function exigirPerfil(...perfis: Perfil[]) {
  return envolver(async (req, _res, next) => {
    await carregar(req);
    if (!req.auth) return next(erroNaoAutenticado());
    if (!perfis.includes(req.auth.usuario.perfil as Perfil)) return next(erroProibido());
    next();
  });
}

export const exigirOrganizacao = envolver(async (req, _res, next) => {
  await carregar(req);
  if (!req.auth) return next(erroNaoAutenticado());
  if (req.auth.usuario.perfil !== "ORGANIZACAO") return next(erroProibido());
  if (!req.auth.organizacao) {
    return next(erroProibido("Conclua o cadastro da sua organização antes de continuar."));
  }
  next();
});

export function sessao(req: Request): { usuario: UsuarioAuth; organizacao: OrganizacaoAuth | null } {
  if (!req.auth) throw erroNaoAutenticado();
  return req.auth;
}
