import type { OrganizacaoEntity, UsuarioEntity } from "../store/db";

declare global {
  namespace Express {
    interface Request {
      auth?: { usuario: UsuarioEntity; organizacao: OrganizacaoEntity | null };
      consulta?: Record<string, unknown>;
      requestId?: string;
    }
  }
}

export {};
