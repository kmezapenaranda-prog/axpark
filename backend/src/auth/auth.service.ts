import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { User, UserStatus } from '../users/user.entity';
import { TenantStatus } from '../tenants/tenant.entity';
import { JwtPayload } from './jwt-payload.interface';
import { comparePassword, DUMMY_HASH } from '../common/password';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  /**
   * Siempre compara una contraseña (aunque el correo no exista) para que el tiempo de
   * respuesta no delate qué correos tienen cuenta. Todos los fallos dan el mismo mensaje.
   */
  async validateUser(email: string, password: string): Promise<User> {
    const user = await this.usersService.findByEmailWithTenant(email);
    const ok = await comparePassword(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !ok) throw new UnauthorizedException('Credenciales inválidas');
    if (user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException('Usuario inactivo');
    }
    if (user.tenant && user.tenant.status !== TenantStatus.ACTIVE) {
      throw new UnauthorizedException('El negocio está inactivo. Contacta al administrador de AxPark.');
    }
    return user;
  }

  async changePassword(userId: number, currentPassword: string, newPassword: string) {
    const user = await this.usersService.findOne(userId);
    if (!(await comparePassword(currentPassword, user.passwordHash))) {
      throw new BadRequestException('La contraseña actual no es correcta');
    }
    if (currentPassword === newPassword) {
      throw new BadRequestException('La contraseña nueva debe ser distinta de la actual');
    }
    await this.usersService.setPassword(userId, newPassword);
    return this.login(await this.usersService.findOne(userId));
  }

  login(user: User) {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      tenantId: user.tenantId,
      sv: user.sessionVersion,
    };
    return {
      accessToken: this.jwtService.sign(payload),
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        tenantId: user.tenantId,
      },
    };
  }
}
