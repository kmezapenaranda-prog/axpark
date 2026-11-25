import {
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { ClientStatus } from '../client.entity';

export class UpdateClientDto {
  @IsOptional()
  @IsString()
  @Length(2, 150)
  fullName?: string;

  @IsOptional()
  @IsString()
  @Length(5, 20)
  @Matches(/^[0-9A-Za-z\-]+$/)
  document?: string;

  @IsOptional()
  @IsString()
  @Length(7, 20)
  phone?: string;

  // Vacío = borrar el correo.
  @ValidateIf((o) => o.email != null && o.email !== '')
  @IsEmail({}, { message: 'El email debe ser válido' })
  email?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200, { message: 'La dirección puede tener máximo 200 caracteres' })
  address?: string;

  @IsOptional()
  @IsEnum(ClientStatus)
  status?: ClientStatus;
}
