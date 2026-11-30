import { criarApp } from "./app";
import { env } from "./config/env";
import { logger } from "./lib/logger";
import { seedDatabase } from "./store/seed";
import { executarMigracoes } from "./db/migrate";
import { garantirAdminBootstrap } from "./db/bootstrap";

async function iniciar() {
  if (env.hasDatabase) {
    await executarMigracoes();
    await garantirAdminBootstrap();
    logger.info("Modo PostgreSQL ativo.");
  } else {
    seedDatabase();
    logger.info("Modo demonstração: dados em memória carregados.");
  }

  const app = criarApp();
  const servidor = app.listen(env.PORT, () => {
    logger.info(`EloSocial API ouvindo em http://localhost:${env.PORT}`);
  });

  function encerrar(sinal: string) {
    logger.info(`Recebido ${sinal}. Encerrando...`);
    servidor.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 5000).unref();
  }

  process.on("SIGINT", () => encerrar("SIGINT"));
  process.on("SIGTERM", () => encerrar("SIGTERM"));
}

iniciar().catch((err) => {
  logger.error({ err }, "falha ao iniciar API");
  process.exit(1);
});
