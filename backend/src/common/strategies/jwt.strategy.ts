import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { JwtPayload } from '../../auth/jwt-payload.interface';
import { UsersService } from '../../users/users.service';
import { UserStatus } from '../../users/user.entity';
import { TenantStatus } from '../../tenants/tenant.entity';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private readonly usersService: UsersService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('JWT_SECRET'),
    });
  }

  /**
   * Un token firmado no basta: en cada petición se comprueba en la base de datos que el
   * usuario siga activo, que su negocio siga activo y que no le hayan cambiado la clave,
   * el rol o el estado desde que inició sesión. El rol y el negocio salen de la base.
   */
  async validate(payload: JwtPayload): Promise<JwtPayload> {
    const user = await this.usersService.findForSession(payload.sub);
    if (!user || user.status !== UserStatus.ACTIVE || (payload.sv ?? -1) !== user.sessionVersion) {
      throw new UnauthorizedException('Tu sesión ya no es válida. Inicia sesión de nuevo.');
    }
    if (user.tenant && user.tenant.status !== TenantStatus.ACTIVE) {
      throw new UnauthorizedException('El negocio está inactivo.');
    }
    return { sub: user.id, email: user.email, role: user.role, tenantId: user.tenantId, sv: user.sessionVersion };
  }
}
