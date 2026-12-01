import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import pinoHttp from "pino-http";
import { env } from "./config/env";
import { logger } from "./lib/logger";
import { requestId, tratamentoErros } from "./middlewares/erros";
import { autenticacaoOpcional } from "./middlewares/auth";
import { authRouter } from "./modules/auth/routes";
import { organizacoesRouter } from "./modules/organizacoes/routes";
import { campanhasRouter } from "./modules/campanhas/routes";
import { publicoRouter } from "./modules/publico/routes";
import { metricasRouter } from "./modules/metricas/routes";
import { atualizacoesRouter } from "./modules/atualizacoes/routes";
import { pontosRouter } from "./modules/pontos/routes";
import { denunciasRouter } from "./modules/denuncias/routes";
import { adminRouter } from "./modules/admin/routes";
import { healthRouter } from "./modules/health/routes";
import path from "node:path";
import { uploadsRouter } from "./modules/uploads/routes";

export function criarApp() {
  const app = express();

  app.set("trust proxy", 1);
  app.disable("x-powered-by");

  app.use(requestId);
  app.use(
    pinoHttp({
      logger,
      genReqId: (req) => (req as express.Request).requestId ?? "sem-id",
      autoLogging: {
        ignore: (req) => req.url === "/health" || req.url === "/health/ready",
      },
    }),
  );

  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Permissions-Policy", "geolocation=(self), camera=(), microphone=()");
    next();
  });

  app.use(
    cors({
      origin: env.allowedOrigins,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());
  app.use(autenticacaoOpcional);

  app.use("/", healthRouter);
  app.use("/api/v1", healthRouter);

  app.use("/api/v1", authRouter);
  app.use("/api/v1", organizacoesRouter);
  app.use("/api/v1", campanhasRouter);
  app.use("/api/v1", publicoRouter);
  app.use("/api/v1", metricasRouter);
  app.use("/api/v1", atualizacoesRouter);
  app.use("/api/v1", pontosRouter);
  app.use("/api/v1", denunciasRouter);
  app.use("/api/v1", adminRouter);
  app.use("/api/v1", uploadsRouter);

  app.use(tratamentoErros);

  return app;
}
