import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

function parseCorsOrigins(raw: string | undefined, fallback: string): string[] {
  const source = raw && raw.trim().length > 0 ? raw : fallback;
  return source
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

const nodeEnv = process.env.NODE_ENV ?? 'development';
const frontendUrl = (process.env.FRONTEND_URL ?? 'http://localhost:5173').replace(/\/+$/, '');

export const env = {
  nodeEnv,
  isProduction: nodeEnv === 'production',
  port: Number(process.env.PORT ?? 4000),
  databaseUrl:
    process.env.DATABASE_URL ??
    'postgresql://adip_user:adip_local_dev_password@localhost:5432/adip_db',
  jwtSecret:
    process.env.JWT_SECRET ??
    'adip-local-dev-jwt-secret-change-in-production-32chars',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  frontendUrl,
  corsOrigins: parseCorsOrigins(process.env.CORS_ORIGINS, frontendUrl),
  spotify: {
    clientId: (process.env.SPOTIFY_CLIENT_ID ?? '').trim(),
    clientSecret: (process.env.SPOTIFY_CLIENT_SECRET ?? '').trim(),
    redirectUri: (
      process.env.SPOTIFY_REDIRECT_URI ?? 'http://localhost:4000/api/spotify/callback'
    ).trim(),
    get isConfigured(): boolean {
      return Boolean(this.clientId && this.clientSecret && this.redirectUri);
    },
  },
};

export function validateEnv(): void {
  if (env.isProduction) {
    if (!process.env.DATABASE_URL) {
      throw new Error('DATABASE_URL es obligatoria en producción.');
    }
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
      throw new Error('JWT_SECRET debe tener al menos 32 caracteres en producción.');
    }
  }
}
