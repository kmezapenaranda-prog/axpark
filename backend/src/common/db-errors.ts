import { ArgumentsHost, Catch, ConflictException, ExceptionFilter } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { QueryFailedError } from 'typeorm';

/** Postgres rechazó un registro repetido (índice único). Pasa cuando llegan dos iguales a la vez. */
export function isUniqueViolation(error: unknown): boolean {
  return error instanceof QueryFailedError && (error as QueryFailedError & { code?: string }).code === '23505';
}

/**
 * Red de seguridad: un duplicado que se cuele por una carrera responde 409 con un mensaje
 * claro en vez de "Error interno del servidor".
 */
@Catch(QueryFailedError)
export class UniqueViolationFilter extends BaseExceptionFilter implements ExceptionFilter {
  catch(error: QueryFailedError, host: ArgumentsHost) {
    if (isUniqueViolation(error)) {
      return super.catch(new ConflictException('Ese registro ya existe (quizá se envió dos veces).'), host);
    }
    return super.catch(error, host);
  }
}
