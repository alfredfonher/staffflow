import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '@/database/prisma.service';
import { CreateUsuarioDto, UsuarioFilterDto } from '../dto/usuario.dto';
import { Rol } from '@/common/types/enums';

const usuarioSelect = {
  id: true,
  username: true,
  email: true,
  nombre: true,
  apellidos: true,
  rol: true,
  mustChangePassword: true,
  activo: true,
  ultimoAcceso: true,
  createdAt: true,
  updatedAt: true,
};

@Injectable()
export class UsuariosService {
  constructor(private prisma: PrismaService) {}

  async findAll(filters: UsuarioFilterDto) {
    const { search, page = 1, limit = 10 } = filters;
    const skip = (page - 1) * limit;
    const where: any = {};

    if (search?.trim()) {
      const value = search.trim();
      where.OR = [
        { username: { contains: value } },
        { email: { contains: value } },
        { nombre: { contains: value } },
        { apellidos: { contains: value } },
      ];
    }

    const [usuarios, total] = await Promise.all([
      this.prisma.usuario.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: usuarioSelect,
      }),
      this.prisma.usuario.count({ where }),
    ]);

    return {
      data: usuarios,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const usuario = await this.prisma.usuario.findUnique({
      where: { id },
      select: usuarioSelect,
    });

    if (!usuario) {
      throw new NotFoundException('User not found');
    }

    return usuario;
  }

  async create(dto: CreateUsuarioDto) {
    await this.ensureUnique(dto.username, dto.email);

    const passwordHash = await bcrypt.hash(dto.password, 10);

    try {
      return await this.prisma.usuario.create({
        data: {
          username: dto.username.trim(),
          email: dto.email.trim().toLowerCase(),
          passwordHash,
          nombre: dto.nombre.trim(),
          apellidos: dto.apellidos.trim(),
          rol: dto.rol || Rol.OPERADOR,
          mustChangePassword: dto.mustChangePassword ?? true,
          activo: dto.activo ?? true,
        },
        select: usuarioSelect,
      });
    } catch (error: any) {
      if (error?.code === 'P2002') {
        throw new ConflictException('Username or email already exists');
      }

      throw error;
    }
  }

  private async ensureUnique(username: string, email: string) {
    const existing = await this.prisma.usuario.findFirst({
      where: {
        OR: [{ username: username.trim() }, { email: email.trim().toLowerCase() }],
      },
      select: { username: true, email: true },
    });

    if (!existing) return;

    if (existing.username === username.trim()) {
      throw new ConflictException('Username already exists');
    }

    throw new ConflictException('Email already exists');
  }
}
