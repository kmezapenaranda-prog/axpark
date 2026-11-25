import { IsInt, IsNotEmpty, IsString, Length, Matches, Min } from 'class-validator';

export class RegisterExitDto {
  @IsInt()
  @Min(1)
  tenantId: number;

  @IsString()
  @IsNotEmpty()
  @Length(1, 10)
  @Matches(/^[A-Za-z0-9]+$/, { message: 'La placa solo puede tener letras y números' })
  plate: string;
}
