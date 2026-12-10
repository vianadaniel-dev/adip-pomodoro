import fs from 'fs';
import path from 'path';
import { pool } from './pool';

export async function runMigrations(): Promise<void> {
  const schemaPath = path.resolve(__dirname, 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf-8');
  await pool.query(sql);
}

if (require.main === module) {
  runMigrations()
    .then(async () => {
      console.log('[DB] Migraciones ejecutadas correctamente.');
      await pool.end();
      process.exit(0);
    })
    .catch(async (error) => {
      console.error('[DB] Error ejecutando migraciones:', error);
      await pool.end();
      process.exit(1);
    });
}
