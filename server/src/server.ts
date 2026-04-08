import { config } from "./config";
import { connectDB } from "./config/db";
import { logger } from "./config/logger";
import app from "./app";

async function start() {
  await connectDB();

  app.listen(config.port, () => {
    logger.info(`TraceX server running on port ${config.port} [${config.nodeEnv}]`);
  });
}

start().catch((err) => {
  logger.error("Failed to start server:", err);
  process.exit(1);
});

// Graceful shutdown
process.on("uncaughtException", (err) => {
  logger.error("Uncaught Exception:", err);
  process.exit(1);
});

process.on("unhandledRejection", (err) => {
  logger.error("Unhandled Rejection:", err);
  process.exit(1);
});
