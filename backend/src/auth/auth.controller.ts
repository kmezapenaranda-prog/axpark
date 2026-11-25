import { Body, Controller, ForbiddenException, HttpCode, HttpStatus, Post, Put, Req } from '@nestjs/common';
import type { Request } from 'express';
import { LoginThrottleService } from './login-throttle.service';
import { clientIp } from '../common/client-ip';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { Public } from '../common/decorators/public.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ChangePasswordDto } from './dto/change-password.dto';
import { JwtPayload } from './jwt-payload.interface';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly throttle: LoginThrottleService,
  ) {}

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: LoginDto, @Req() req: Request) {
    this.throttle.assertAllowed(clientIp(req), dto.email);
    try {
      const user = await this.authService.validateUser(dto.email, dto.password);
      this.throttle.recordSuccess(dto.email);
      return this.authService.login(user);
    } catch (error) {
      this.throttle.recordFailure(dto.email);
      throw error;
    }
  }

  /** Cualquier usuario con sesión cambia SU contraseña; exige la actual. */
  @ApiBearerAuth()
  /**
   * Cambiar la clave cierra todas las sesiones abiertas (por si alguien más la conocía),
   * así que se devuelve un token nuevo para que quien la cambió siga trabajando.
   */
  @Put('password')
  @HttpCode(HttpStatus.OK)
  async changePassword(@CurrentUser() user: JwtPayload, @Body() dto: ChangePasswordDto) {
    if (!user.sub) throw new ForbiddenException('Solo los usuarios pueden cambiar su contraseña');
    return this.authService.changePassword(user.sub, dto.currentPassword, dto.newPassword);
  }
}
