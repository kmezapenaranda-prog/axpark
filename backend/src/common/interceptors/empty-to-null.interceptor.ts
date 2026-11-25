import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';

/**
 * Los formularios envían "" en los campos opcionales que no se llenan (correo, marca, color…).
 * Aquí "" pasa a null antes de validar: así un campo opcional vacío significa "sin dato"
 * en vez de fallar con "debe ser un correo válido", y uno obligatorio vacío sigue
 * fallando con su mensaje de "es obligatorio". Corre antes de los pipes de validación.
 */
@Injectable()
export class EmptyToNullInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<{ body?: unknown }>();
    const body = req?.body;
    if (body && typeof body === 'object' && !Array.isArray(body)) {
      for (const [key, value] of Object.entries(body)) {
        if (typeof value === 'string' && value.trim() === '') (body as Record<string, unknown>)[key] = null;
      }
    }
    return next.handle();
  }
}
