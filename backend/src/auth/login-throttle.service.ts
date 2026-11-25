import { HttpException, HttpStatus, Injectable } from '@nestjs/common';

type Bucket = { count: number; resetAt: number };

/** Intentos de login por IP (todos) y fallos por correo, en ventanas de tiempo. */
const IP_LIMIT = 10;
const IP_WINDOW_MS = 60_000;
const EMAIL_FAIL_LIMIT = 5;
const EMAIL_WINDOW_MS = 15 * 60_000;
const MAX_KEYS = 50_000;

/**
 * Freno contra adivinar contraseñas y contra inundar el login (cada intento cuesta CPU).
 * Vive en memoria del proceso: en servidores con varias instancias cada una cuenta aparte,
 * lo que igual limita mucho a un atacante.
 */
@Injectable()
export class LoginThrottleService {
  private readonly ips = new Map<string, Bucket>();
  private readonly emails = new Map<string, Bucket>();

  private hit(map: Map<string, Bucket>, key: string, windowMs: number): Bucket {
    const now = Date.now();
    let b = map.get(key);
    if (!b || b.resetAt <= now) {
      if (map.size >= MAX_KEYS) this.prune(map, now);
      b = { count: 0, resetAt: now + windowMs };
      map.set(key, b);
    }
    b.count++;
    return b;
  }

  private prune(map: Map<string, Bucket>, now: number) {
    for (const [k, b] of map) if (b.resetAt <= now) map.delete(k);
    if (map.size >= MAX_KEYS) map.clear();
  }

  private block(resetAt: number): never {
    const seconds = Math.max(1, Math.ceil((resetAt - Date.now()) / 1000));
    const wait = seconds >= 60 ? `${Math.ceil(seconds / 60)} minutos` : `${seconds} segundos`;
    throw new HttpException(
      { statusCode: 429, message: `Demasiados intentos. Espera ${wait} y vuelve a intentarlo.`, error: 'Too Many Requests' },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }

  /** Se llama antes de comprobar la contraseña: así un bloqueo no gasta CPU. */
  assertAllowed(ip: string, email: string) {
    const byIp = this.hit(this.ips, ip, IP_WINDOW_MS);
    if (byIp.count > IP_LIMIT) this.block(byIp.resetAt);
    const byEmail = this.emails.get(email.toLowerCase());
    if (byEmail && byEmail.resetAt > Date.now() && byEmail.count >= EMAIL_FAIL_LIMIT) this.block(byEmail.resetAt);
  }

  recordFailure(email: string) {
    this.hit(this.emails, email.toLowerCase(), EMAIL_WINDOW_MS);
  }

  recordSuccess(email: string) {
    this.emails.delete(email.toLowerCase());
  }
}
