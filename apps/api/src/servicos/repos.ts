import { and, asc, desc, eq, gte, ilike, inArray, isNull, lte, ne, or, sql } from "drizzle-orm";
import { env } from "../config/env";
import { getDb, t } from "../db/index";
import { db as mem } from "../store/db";

export const usandoPg = () => env.hasDatabase;
export const pg = () => getDb();
export { mem, t, and, asc, desc, eq, gte, ilike, inArray, isNull, lte, ne, or, sql };
