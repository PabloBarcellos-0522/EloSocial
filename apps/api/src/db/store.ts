import { env } from "../config/env";
import { db as memoryDb } from "../store/db";
import { seedDatabase } from "../store/seed";
import { getDb } from "./client";

export type StoreMode = "memory" | "postgres";

export function storeMode(): StoreMode {
  return env.hasDatabase ? "postgres" : "memory";
}

export function getMemoryDb() {
  return memoryDb;
}

export function ensureMemorySeed() {
  seedDatabase();
}

export function getPg() {
  return getDb();
}
