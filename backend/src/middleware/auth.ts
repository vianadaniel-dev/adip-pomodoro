import type { NextFunction, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import type { AuthenticatedRequest, AuthJwtPayload } from '../types/models';
import { AppError } from './errorHandler';

export function signAuthToken(userId: string, email: string): string {
  return jwt.sign(
    { sub: userId, email },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'] }
  );
}

export function requireAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    next(new AppError(401, 'Sesión requerida. Inicia sesión para continuar.', 'UNAUTHORIZED'));
    return;
  }

  const token = header.slice(7).trim();
  if (!token) {
    next(new AppError(401, 'Token de autenticación ausente.', 'UNAUTHORIZED'));
    return;
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret) as AuthJwtPayload;
    if (!decoded.sub || !decoded.email) {
      next(new AppError(401, 'Token inválido.', 'INVALID_TOKEN'));
      return;
    }

    req.user = {
      id: decoded.sub,
      email: decoded.email,
    };
    next();
  } catch {
    next(new AppError(401, 'Tu sesión ha expirado. Vuelve a iniciar sesión.', 'TOKEN_EXPIRED'));
  }
}
