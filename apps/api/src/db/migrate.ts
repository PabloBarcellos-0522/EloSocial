import { migrate } from "drizzle-orm/postgres-js/migrator";
import { getDb } from "./client";
import { logger } from "../lib/logger";
import path from "node:path";
import { fileURLToPath } from "node:url";

export async function executarMigracoes() {
  const db = getDb();
  const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "migrations");
  logger.info({ dir }, "executando migrações");
  await migrate(db, { migrationsFolder: dir });
  logger.info("migrações concluídas");
}
