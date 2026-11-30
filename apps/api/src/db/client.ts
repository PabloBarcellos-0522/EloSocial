import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { env } from "../config/env";
import * as schema from "./schema";

let sqlClient: ReturnType<typeof postgres> | null = null;

export function getSqlClient() {
  if (!env.DATABASE_URL) throw new Error("DATABASE_URL não configurada.");
  if (!sqlClient) {
    sqlClient = postgres(env.DATABASE_URL, {
      max: 10,
      idle_timeout: 20,
      connect_timeout: 10,
      prepare: false,
    });
  }
  return sqlClient;
}

export function getDb() {
  return drizzle(getSqlClient(), { schema });
}

export type Db = ReturnType<typeof getDb>;
export { schema };
