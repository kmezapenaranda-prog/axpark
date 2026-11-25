import { UserRole } from '../users/user.entity';

export interface JwtPayload {
  sub: number;
  email: string;
  role: UserRole;
  tenantId: number | null;
  /** Versión de sesión del usuario: si cambia (clave, desactivación, rol), el token deja de valer. */
  sv?: number;
}
