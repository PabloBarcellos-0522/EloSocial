import pino from "pino";
import { env } from "../config/env";

export const logger = pino({
  level: env.LOG_LEVEL,
  base: { app: "elosocial-api" },
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      "senha",
      "senhaAtual",
      "novaSenha",
      "chavePix",
      "*.chavePix",
      "req.body.senha",
      "req.body.chavePix",
      "latitude",
      "longitude",
      "*.latitude",
      "*.longitude",
    ],
    censor: "[redigido]",
  },
});
