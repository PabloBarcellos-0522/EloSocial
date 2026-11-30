import { Router } from "express";
import { sql } from "drizzle-orm";
import { env } from "../../config/env";
import { getDb, t } from "../../db/index";
import { db } from "../../store/db";

export const healthRouter = Router();

healthRouter.get("/health", (_req, res) => {
  res.json({ status: "ok", servico: "elosocial-api", hora: new Date().toISOString() });
});

healthRouter.get("/health/ready", async (_req, res) => {
  if (env.hasDatabase) {
    try {
      const pg = getDb();
      await pg.execute(sql`select 1`);
      const [orgs] = await pg.select({ count: sql<number>`count(*)::int` }).from(t.organizacoes);
      const [camps] = await pg.select({ count: sql<number>`count(*)::int` }).from(t.campanhas);
      const [pts] = await pg.select({ count: sql<number>`count(*)::int` }).from(t.pontosDoacao);
      res.json({
        status: "ready",
        banco: "postgres",
        registros: { organizacoes: orgs?.count ?? 0, campanhas: camps?.count ?? 0, pontos: pts?.count ?? 0 },
        hora: new Date().toISOString(),
      });
      return;
    } catch {
      res.status(503).json({ status: "degraded", banco: "postgres", hora: new Date().toISOString() });
      return;
    }
  }
  res.json({
    status: "ready",
    banco: "memoria",
    registros: {
      organizacoes: db.organizacoes.length,
      campanhas: db.campanhas.length,
      pontos: db.pontos.length,
    },
    hora: new Date().toISOString(),
  });
});
