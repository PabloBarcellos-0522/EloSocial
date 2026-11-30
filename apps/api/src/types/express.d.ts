import type { OrganizacaoRow, UsuarioRow } from "../db/schema";
import type { OrganizacaoEntity, UsuarioEntity } from "../store/db";

export type UsuarioAuth = UsuarioEntity | UsuarioRow;
export type OrganizacaoAuth = OrganizacaoEntity | OrganizacaoRow;

declare global {
  namespace Express {
    interface Request {
      auth?: { usuario: UsuarioAuth; organizacao: OrganizacaoAuth | null };
      consulta?: Record<string, unknown>;
      requestId?: string;
    }
  }
}

export {};
