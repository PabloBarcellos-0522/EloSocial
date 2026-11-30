import { and, eq, isNull, sql } from "drizzle-orm";
import { getDb, t } from "../index";

export async function buscarUsuarioPorId(id: string) {
  const db = getDb();
  const [row] = await db.select().from(t.usuarios).where(and(eq(t.usuarios.id, id), isNull(t.usuarios.excluidoEm))).limit(1);
  return row ?? null;
}

export async function buscarUsuarioPorEmail(email: string) {
  const db = getDb();
  const [row] = await db.select().from(t.usuarios).where(sql`lower(${t.usuarios.email}) = lower(${email})`).limit(1);
  return row ?? null;
}

export async function criarUsuario(dados: typeof t.usuarios.$inferInsert) {
  const db = getDb();
  const [row] = await db.insert(t.usuarios).values(dados).returning();
  return row;
}

export async function atualizarUsuario(id: string, dados: Partial<typeof t.usuarios.$inferInsert>) {
  const db = getDb();
  const [row] = await db.update(t.usuarios).set({ ...dados, atualizadoEm: new Date() }).where(eq(t.usuarios.id, id)).returning();
  return row ?? null;
}
