import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException, BadRequestException, NotFoundException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service';
import { PrismaService } from '@/database/prisma.service';
import { LoginDto } from '../dto/auth.dto';
import { Rol } from '@/common/types/enums';

describe('AuthService', () => {
  let service: AuthService;
  let _prismaService: PrismaService;
  let _jwtService: JwtService;
  let _configService: ConfigService;

  const createMockUsuario = (overrides = {}) => ({
    id: 'user-uuid-1',
    username: 'testuser',
    email: 'test@example.com',
    passwordHash: '$2b$10$validHashHere',
    nombre: 'Test',
    apellidos: 'User',
    rol: Rol.OPERADOR,
    mustChangePassword: false,
    activo: true,
    ultimoAcceso: null,
    createdAt: new Date(),
    ...overrides,
  });

  const createMockRefreshToken = (overrides = {}) => ({
    id: 'token-uuid-1',
    token: 'valid-refresh-token',
    usuarioId: 'user-uuid-1',
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    revokedAt: null,
    createdAt: new Date(),
    ...overrides,
  });

  const mockPrismaService: any = {
    usuario: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    refreshToken: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
  };

  const mockJwtService: any = {
    sign: jest.fn().mockReturnValue('mock-token'),
  };

  const mockConfigService: any = {
    get: jest.fn().mockImplementation((key: string) => {
      const config: Record<string, string> = {
        'jwt.refreshSecret': 'refresh-secret',
        'jwt.refreshExpiration': '7d',
      };
      return config[key];
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: JwtService, useValue: mockJwtService },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    _prismaService = module.get<PrismaService>(PrismaService);
    _jwtService = module.get<JwtService>(JwtService);
    _configService = module.get<ConfigService>(ConfigService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  // ============================================
  // login() Tests
  // ============================================
  describe('login', () => {
    const loginDto: LoginDto = {
      username: 'testuser',
      password: 'password123',
    };

    it('should login successfully with valid credentials', async () => {
      const mockUsuario = createMockUsuario();
      mockPrismaService.usuario.findUnique.mockResolvedValue(mockUsuario);
      mockPrismaService.usuario.update.mockResolvedValue(mockUsuario);
      mockPrismaService.refreshToken.create.mockResolvedValue(createMockRefreshToken());

      // Mock bcrypt compare
      jest.spyOn(require('bcryptjs'), 'compare').mockResolvedValue(true);

      const result = await service.login(loginDto);

      expect(result.user.username).toBe('testuser');
      expect(result.accessToken).toBeDefined();
      expect(result.refreshToken).toBeDefined();
    });

    it('should throw UnauthorizedException when user not found', async () => {
      mockPrismaService.usuario.findUnique.mockResolvedValue(null);

      await expect(service.login(loginDto)).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException when user is inactive', async () => {
      const inactiveUser = createMockUsuario({ activo: false });
      mockPrismaService.usuario.findUnique.mockResolvedValue(inactiveUser);

      await expect(service.login(loginDto)).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException when password is invalid', async () => {
      const mockUsuario = createMockUsuario();
      mockPrismaService.usuario.findUnique.mockResolvedValue(mockUsuario);

      jest.spyOn(require('bcryptjs'), 'compare').mockResolvedValue(false);

      await expect(service.login(loginDto)).rejects.toThrow(UnauthorizedException);
    });

    it('should update ultimoAcceso on successful login', async () => {
      const mockUsuario = createMockUsuario();
      mockPrismaService.usuario.findUnique.mockResolvedValue(mockUsuario);
      mockPrismaService.usuario.update.mockResolvedValue(mockUsuario);
      mockPrismaService.refreshToken.create.mockResolvedValue(createMockRefreshToken());

      jest.spyOn(require('bcryptjs'), 'compare').mockResolvedValue(true);

      await service.login(loginDto);

      expect(mockPrismaService.usuario.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: mockUsuario.id },
          data: { ultimoAcceso: expect.any(Date) },
        }),
      );
    });
  });

  // ============================================
  // refreshTokens() Tests
  // ============================================
  describe('refreshTokens', () => {
    it('should refresh tokens successfully', async () => {
      const mockUsuario = createMockUsuario();
      const mockToken = createMockRefreshToken({ usuario: mockUsuario });

      mockPrismaService.refreshToken.findUnique.mockResolvedValue(mockToken);
      mockPrismaService.refreshToken.update.mockResolvedValue(mockToken);
      mockPrismaService.refreshToken.create.mockResolvedValue(createMockRefreshToken());

      const result = await service.refreshTokens('valid-refresh-token');

      expect(result.accessToken).toBeDefined();
      expect(result.refreshToken).toBeDefined();
    });

    it('should throw UnauthorizedException when refresh token is missing', async () => {
      await expect(service.refreshTokens('')).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException when refresh token not found', async () => {
      mockPrismaService.refreshToken.findUnique.mockResolvedValue(null);

      await expect(service.refreshTokens('invalid-token')).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException when refresh token is revoked', async () => {
      const revokedToken = createMockRefreshToken({ revokedAt: new Date() });
      mockPrismaService.refreshToken.findUnique.mockResolvedValue(revokedToken);

      await expect(service.refreshTokens('revoked-token')).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException when refresh token is expired', async () => {
      const expiredToken = createMockRefreshToken({ expiresAt: new Date(Date.now() - 1000) });
      mockPrismaService.refreshToken.findUnique.mockResolvedValue(expiredToken);

      await expect(service.refreshTokens('expired-token')).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException when user is inactive', async () => {
      const inactiveUser = createMockUsuario({ activo: false });
      const mockToken = createMockRefreshToken({ usuario: inactiveUser });

      mockPrismaService.refreshToken.findUnique.mockResolvedValue(mockToken);

      await expect(service.refreshTokens('valid-token')).rejects.toThrow(UnauthorizedException);
    });

    it('should revoke old refresh token after refresh', async () => {
      const mockUsuario = createMockUsuario();
      const mockToken = createMockRefreshToken({ usuario: mockUsuario });

      mockPrismaService.refreshToken.findUnique.mockResolvedValue(mockToken);
      mockPrismaService.refreshToken.update.mockResolvedValue(mockToken);
      mockPrismaService.refreshToken.create.mockResolvedValue(createMockRefreshToken());

      await service.refreshTokens('valid-refresh-token');

      expect(mockPrismaService.refreshToken.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { revokedAt: expect.any(Date) },
        }),
      );
    });
  });

  // ============================================
  // logout() Tests
  // ============================================
  describe('logout', () => {
    it('should logout successfully', async () => {
      mockPrismaService.refreshToken.updateMany.mockResolvedValue({ count: 1 });

      const result = await service.logout('user-uuid-1', 'valid-refresh-token');

      expect(result.message).toBe('Sesión cerrada exitosamente');
    });

    it('should throw BadRequestException when refresh token is missing', async () => {
      await expect(service.logout('user-uuid-1', '')).rejects.toThrow(BadRequestException);
    });
  });

  // ============================================
  // getProfile() Tests
  // ============================================
  describe('getProfile', () => {
    it('should return user profile', async () => {
      const mockUsuario = createMockUsuario();
      mockPrismaService.usuario.findUnique.mockResolvedValue(mockUsuario);

      const result = await service.getProfile('user-uuid-1');

      expect(result.id).toBe('user-uuid-1');
      expect(result.username).toBe('testuser');
    });

    it('should throw NotFoundException when user not found', async () => {
      mockPrismaService.usuario.findUnique.mockResolvedValue(null);

      await expect(service.getProfile('non-existent-id')).rejects.toThrow(NotFoundException);
    });

    it('should select only safe fields', async () => {
      const mockUsuario = createMockUsuario();
      mockPrismaService.usuario.findUnique.mockResolvedValue(mockUsuario);

      const result = await service.getProfile('user-uuid-1');

      expect(result.id).toBe('user-uuid-1');
      expect(result.username).toBe('testuser');
      // The service selects specific fields, passwordHash is excluded
      expect(mockPrismaService.usuario.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({
          select: expect.objectContaining({
            id: true,
            username: true,
            email: true,
          }),
        }),
      );
    });
  });

  // ============================================
  // hashPassword() Tests
  // ============================================
  describe('hashPassword', () => {
    it('should hash password successfully', async () => {
      const hash = await service.hashPassword('password123');

      expect(hash).toBeDefined();
      expect(typeof hash).toBe('string');
      expect(hash).not.toBe('password123');
    });

    it('should generate different hashes for same password', async () => {
      const hash1 = await service.hashPassword('password123');
      const hash2 = await service.hashPassword('password123');

      expect(hash1).not.toBe(hash2);
    });
  });
});
