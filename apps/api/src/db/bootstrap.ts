import { eq } from "drizzle-orm";
import { env } from "../config/env";
import { logger } from "../lib/logger";
import { gerarHashSenha } from "../lib/senha";
import { getDb, t } from "./index";

export async function garantirAdminBootstrap() {
  const { ADMIN_BOOTSTRAP_EMAIL, ADMIN_BOOTSTRAP_PASSWORD, ADMIN_BOOTSTRAP_NOME } = env;
  if (!ADMIN_BOOTSTRAP_EMAIL || !ADMIN_BOOTSTRAP_PASSWORD) {
    logger.warn("Bootstrap de admin não configurado (ADMIN_BOOTSTRAP_EMAIL/PASSWORD).");
    return;
  }
  const db = getDb();
  const [existente] = await db.select().from(t.usuarios).where(eq(t.usuarios.email, ADMIN_BOOTSTRAP_EMAIL.toLowerCase())).limit(1);
  if (existente) return;
  await db.insert(t.usuarios).values({
    nome: ADMIN_BOOTSTRAP_NOME ?? "Administrador EloSocial",
    email: ADMIN_BOOTSTRAP_EMAIL.toLowerCase(),
    senhaHash: await gerarHashSenha(ADMIN_BOOTSTRAP_PASSWORD),
    perfil: "ADMIN",
    ativo: true,
    senhaTemporaria: true,
  });
  logger.info({ email: ADMIN_BOOTSTRAP_EMAIL }, "admin bootstrap criado");
}
