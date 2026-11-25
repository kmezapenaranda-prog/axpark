import type { Request } from 'express';

/**
 * IP real del cliente. En Vercel la pone su propio proxy (no la puede inventar el cliente);
 * en cualquier otro lado se usa la conexión directa.
 */
export function clientIp(req: Request): string {
  if (process.env.VERCEL) {
    const header = req.headers['x-vercel-forwarded-for'] ?? req.headers['x-real-ip'];
    const value = Array.isArray(header) ? header[0] : header;
    if (value) return value.split(',')[0].trim();
  }
  return req.socket.remoteAddress ?? 'desconocida';
}
