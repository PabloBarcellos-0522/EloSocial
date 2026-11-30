import { criarApp } from "./app";
import { env } from "./config/env";
import { logger } from "./lib/logger";
import { seedDatabase } from "./store/seed";

seedDatabase();

const app = criarApp();

const servidor = app.listen(env.PORT, () => {
  logger.info(`EloSocial API ouvindo em http://localhost:${env.PORT}`);
  logger.info("Modo demonstração: dados em memória carregados.");
});

function encerrar(sinal: string) {
  logger.info(`Recebido ${sinal}. Encerrando...`);
  servidor.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 5000).unref();
}

process.on("SIGINT", () => encerrar("SIGINT"));
process.on("SIGTERM", () => encerrar("SIGTERM"));
