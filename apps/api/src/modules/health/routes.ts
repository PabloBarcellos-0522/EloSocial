import { Router } from "express";
import { db } from "../../store/db";

export const healthRouter = Router();

healthRouter.get("/health", (_req, res) => {
  res.json({ status: "ok", servico: "elosocial-api", hora: new Date().toISOString() });
});

healthRouter.get("/health/ready", (_req, res) => {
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
