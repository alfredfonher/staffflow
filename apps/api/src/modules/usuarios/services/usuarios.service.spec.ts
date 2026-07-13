import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '@/database/prisma.service';
import { Rol } from '@/common/types/enums';
import { UsuariosService } from './usuarios.service';

describe('UsuariosService', () => {
  let service: UsuariosService;

  const mockUsuario = {
    id: 'user-uuid-1',
    username: 'admin',
    email: 'admin@example.com',
    nombre: 'Admin',
    apellidos: 'User',
    rol: Rol.ADMIN,
    mustChangePassword: true,
    activo: true,
    ultimoAcceso: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockPrismaService: any = {
    usuario: {
      findMany: jest.fn(),
      count: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsuariosService,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    service = module.get<UsuariosService>(UsuariosService);
    jest.clearAllMocks();
  });

  it('lists users without selecting passwordHash', async () => {
    mockPrismaService.usuario.findMany.mockResolvedValue([mockUsuario]);
    mockPrismaService.usuario.count.mockResolvedValue(1);

    const result = await service.findAll({ page: 1, limit: 10 });

    expect(result.data).toEqual([mockUsuario]);
    expect(mockPrismaService.usuario.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        select: expect.not.objectContaining({ passwordHash: true }),
      }),
    );
  });

  it('throws when user detail is missing', async () => {
    mockPrismaService.usuario.findUnique.mockResolvedValue(null);

    await expect(service.findOne('user-uuid-1')).rejects.toThrow(NotFoundException);
  });

  it('creates users with a hashed password and default password change requirement', async () => {
    mockPrismaService.usuario.findFirst.mockResolvedValue(null);
    mockPrismaService.usuario.create.mockResolvedValue(mockUsuario);
    jest.spyOn(bcrypt, 'hash').mockResolvedValue('hashed-password' as never);

    await service.create({
      username: 'admin',
      email: 'ADMIN@EXAMPLE.COM',
      password: 'SecurePass123',
      nombre: 'Admin',
      apellidos: 'User',
      rol: Rol.ADMIN,
    });

    expect(mockPrismaService.usuario.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          email: 'admin@example.com',
          passwordHash: 'hashed-password',
          mustChangePassword: true,
        }),
        select: expect.not.objectContaining({ passwordHash: true }),
      }),
    );
  });

  it('rejects duplicate usernames or emails', async () => {
    mockPrismaService.usuario.findFirst.mockResolvedValue({
      username: 'admin',
      email: 'admin@example.com',
    });

    await expect(
      service.create({
        username: 'admin',
        email: 'other@example.com',
        password: 'SecurePass123',
        nombre: 'Admin',
        apellidos: 'User',
      }),
    ).rejects.toThrow(ConflictException);
  });
});
