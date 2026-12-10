import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(statusCode: number, message: string, code = 'APP_ERROR') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

interface PostgresErrorLike {
  code?: string;
  constraint?: string;
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: err.issues[0]?.message ?? 'Datos de entrada inválidos.',
      code: 'VALIDATION_ERROR',
      details: err.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
    });
    return;
  }

  const pgErr = err as PostgresErrorLike;
  if (pgErr?.code === '23505') {
    res.status(409).json({
      error: 'Ya existe un registro con esos datos.',
      code: 'CONFLICT',
    });
    return;
  }
  if (pgErr?.code === '22P02') {
    res.status(400).json({
      error: 'Identificador con formato inválido.',
      code: 'INVALID_ID',
    });
    return;
  }

  console.error('[API Error]', err);
  res.status(500).json({
    error: 'Error interno del servidor.',
    code: 'INTERNAL_SERVER_ERROR',
  });
}
