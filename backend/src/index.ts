import { createApp } from './app';
import { env, validateEnv } from './config/env';
import { runMigrations } from './db/migrate';
import { pool } from './db/pool';

async function waitForDatabaseAndMigrate(maxAttempts = 10, delayMs = 2000): Promise<void> {
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      await runMigrations();
      console.log('[ADIP Backend] Base de datos PostgreSQL conectada y migrada.');
      return;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.warn(
        `[ADIP Backend] Intento ${attempt}/${maxAttempts} de conexión a PostgreSQL falló: ${message}`
      );
      if (attempt === maxAttempts) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}

async function bootstrap(): Promise<void> {
  validateEnv();
  await waitForDatabaseAndMigrate();

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`[ADIP Backend] Servidor escuchando en http://localhost:${env.port}`);
  });

  const shutdown = async (signal: string) => {
    console.log(`[ADIP Backend] Recibida señal ${signal}, cerrando servidor...`);
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
}

bootstrap().catch((error) => {
  console.error('[ADIP Backend] Error fatal al iniciar:', error);
  process.exit(1);
});
