import type { NextFunction, Request, Response } from "express";
import type { Perfil } from "@elosocial/shared";
import { db, type OrganizacaoEntity, type UsuarioEntity } from "../store/db";
import { COOKIE_SESSAO, verificarToken } from "../lib/jwt";
import { erroNaoAutenticado, erroProibido } from "../lib/erros";

function carregar(req: Request): void {
  const token = req.cookies?.[COOKIE_SESSAO] as string | undefined;
  if (!token) return;
  try {
    const payload = verificarToken(token);
    const usuario = db.usuarios.find(
      (u) => u.id === payload.sub && u.ativo && !u.excluidoEm,
    ) as UsuarioEntity | undefined;
    if (!usuario) return;
    const organizacao =
      (db.organizacoes.find((o) => o.usuarioId === usuario.id) as OrganizacaoEntity | undefined) ??
      null;
    req.auth = { usuario, organizacao };
  } catch {
    req.auth = undefined;
  }
}

export function autenticacaoOpcional(req: Request, _res: Response, next: NextFunction): void {
  carregar(req);
  next();
}

export function exigirLogin(req: Request, _res: Response, next: NextFunction): void {
  carregar(req);
  if (!req.auth) return next(erroNaoAutenticado());
  next();
}

export function exigirPerfil(...perfis: Perfil[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    carregar(req);
    if (!req.auth) return next(erroNaoAutenticado());
    if (!perfis.includes(req.auth.usuario.perfil)) return next(erroProibido());
    next();
  };
}

export function exigirOrganizacao(req: Request, _res: Response, next: NextFunction): void {
  carregar(req);
  if (!req.auth) return next(erroNaoAutenticado());
  if (req.auth.usuario.perfil !== "ORGANIZACAO") return next(erroProibido());
  if (!req.auth.organizacao) {
    return next(
      erroProibido("Conclua o cadastro da sua organização antes de continuar."),
    );
  }
  next();
}

export function sessao(req: Request): { usuario: UsuarioEntity; organizacao: OrganizacaoEntity | null } {
  if (!req.auth) throw erroNaoAutenticado();
  return req.auth;
}
