import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  Max,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Rol } from '@/common/types/enums';

export class UsuarioFilterDto {
  @ApiPropertyOptional({ example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page?: number = 1;

  @ApiPropertyOptional({ example: 10 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  limit?: number = 10;

  @ApiPropertyOptional({ example: 'admin' })
  @IsString()
  @IsOptional()
  search?: string;
}

export class CreateUsuarioDto {
  @ApiProperty({ example: 'jdoe' })
  @IsString()
  @IsNotEmpty({ message: 'Username is required' })
  @Length(3, 50, { message: 'Username must be between 3 and 50 characters' })
  username: string;

  @ApiProperty({ example: 'jdoe@example.com' })
  @IsEmail({}, { message: 'Email must be valid' })
  email: string;

  @ApiProperty({ example: 'SecurePass123' })
  @IsString()
  @Length(8, 128, { message: 'Password must be at least 8 characters' })
  password: string;

  @ApiProperty({ example: 'John' })
  @IsString()
  @IsNotEmpty({ message: 'First name is required' })
  nombre: string;

  @ApiProperty({ example: 'Doe' })
  @IsString()
  @IsNotEmpty({ message: 'Last name is required' })
  apellidos: string;

  @ApiPropertyOptional({ enum: Rol, default: Rol.OPERADOR })
  @IsEnum(Rol, { message: 'Role must be ADMIN, OPERADOR, or CONSULTA' })
  @IsOptional()
  rol?: Rol = Rol.OPERADOR;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  mustChangePassword?: boolean;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  activo?: boolean;
}
