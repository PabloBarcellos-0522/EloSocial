import { and, eq, isNull, sql } from "drizzle-orm";
import { env } from "../config/env";
import { getDb, t } from "../db/index";
import { db, type CampanhaEntity, type LinkEntity, type UsuarioEntity } from "../store/db";
import type { CampanhaRow, LinkRow, UsuarioRow } from "../db/schema";

export type UsuarioAny = UsuarioEntity | UsuarioRow;
export type CampanhaAny = CampanhaEntity | CampanhaRow;
export type LinkAny = LinkEntity | LinkRow;

export async function eqByEmail(email: string): Promise<UsuarioAny | undefined> {
  const alvo = email.trim().toLowerCase();
  if (env.hasDatabase) {
    const pg = getDb();
    const [row] = await pg.select().from(t.usuarios).where(sql`lower(${t.usuarios.email}) = ${alvo}`).limit(1);
    return row ?? undefined;
  }
  return db.usuarios.find((u) => u.email.toLowerCase() === alvo);
}

export async function campanhaPorSlug(slug: string): Promise<CampanhaAny | undefined> {
  if (env.hasDatabase) {
    const pg = getDb();
    const [row] = await pg
      .select()
      .from(t.campanhas)
      .where(and(eq(t.campanhas.slug, slug), isNull(t.campanhas.excluidoEm)))
      .limit(1);
    return row ?? undefined;
  }
  return db.campanhas.find((c) => c.slug === slug && !c.excluidoEm);
}

export async function campanhaPorId(id: string): Promise<CampanhaAny | undefined> {
  if (env.hasDatabase) {
    const pg = getDb();
    const [row] = await pg
      .select()
      .from(t.campanhas)
      .where(and(eq(t.campanhas.id, id), isNull(t.campanhas.excluidoEm)))
      .limit(1);
    return row ?? undefined;
  }
  return db.campanhas.find((c) => c.id === id && !c.excluidoEm);
}

export async function campanhaDoDono(id: string, organizacaoId: string): Promise<CampanhaAny | undefined> {
  if (env.hasDatabase) {
    const pg = getDb();
    const [row] = await pg
      .select()
      .from(t.campanhas)
      .where(and(eq(t.campanhas.id, id), eq(t.campanhas.organizacaoId, organizacaoId), isNull(t.campanhas.excluidoEm)))
      .limit(1);
    return row ?? undefined;
  }
  return db.campanhas.find((c) => c.id === id && c.organizacaoId === organizacaoId && !c.excluidoEm);
}

export async function linkDaCampanhaPorOrigem(campanhaId: string, codigo: string | null | undefined): Promise<LinkAny | undefined> {
  const codigoNormalizado = (codigo ?? "dir").trim().toLowerCase();
  if (env.hasDatabase) {
    const pg = getDb();
    const [row] = await pg
      .select()
      .from(t.linksRastreaveis)
      .where(and(eq(t.linksRastreaveis.campanhaId, campanhaId), eq(t.linksRastreaveis.codigo, codigoNormalizado)))
      .limit(1);
    return row ?? undefined;
  }
  return db.links.find((l) => l.campanhaId === campanhaId && l.codigo === codigoNormalizado);
}
