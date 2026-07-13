import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from '../services/auth.service';
import { LoginDto, RefreshTokenDto } from '../dto/auth.dto';
import { Response } from 'express';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: AuthService;

  const mockAuthService = {
    login: jest.fn(),
    refreshTokens: jest.fn(),
    logout: jest.fn(),
    getProfile: jest.fn(),
    changePassword: jest.fn(),
  };

  const mockJwtService = {
    verifyAsync: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn().mockReturnValue('test-secret'),
  };

  const mockResponse = () => {
    const res: Partial<Response> = {};
    res.cookie = jest.fn().mockReturnThis();
    res.clearCookie = jest.fn().mockReturnThis();
    return res as Response;
  };

  const mockRequest = (cookies: Record<string, string> = {}) =>
    ({ cookies } as any);

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: mockAuthService },
        { provide: JwtService, useValue: mockJwtService },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    })
      .overrideGuard(require('@/common/guards/jwt-auth.guard').JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<AuthController>(AuthController);
    authService = module.get<AuthService>(AuthService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  // ============================================
  // login() Tests
  // ============================================
  describe('login', () => {
    const loginDto: LoginDto = { username: 'testuser', password: 'password123' };

    it('should return access token and user on successful login', async () => {
      const mockResult = {
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
        user: { id: '1', username: 'testuser', rol: 'OPERADOR' },
      };
      mockAuthService.login.mockResolvedValue(mockResult);
      const response = mockResponse();

      const result = await controller.login(loginDto, response);

      expect(result.accessToken).toBe('access-token');
      expect(result.user).toEqual(mockResult.user);
      expect(response.cookie).toHaveBeenCalledWith(
        'refresh_token',
        'refresh-token',
        expect.objectContaining({
          httpOnly: true,
        }),
      );
    });

    it('should throw UnauthorizedException on invalid credentials', async () => {
      mockAuthService.login.mockRejectedValue(new UnauthorizedException('Credenciales inválidas'));
      const response = mockResponse();

      await expect(controller.login(loginDto, response)).rejects.toThrow(UnauthorizedException);
    });

    it('should set cookie with correct maxAge (7 days)', async () => {
      const mockResult = {
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
        user: { id: '1', username: 'testuser' },
      };
      mockAuthService.login.mockResolvedValue(mockResult);
      const response = mockResponse();

      await controller.login(loginDto, response);

      expect(response.cookie).toHaveBeenCalledWith(
        'refresh_token',
        'refresh-token',
        expect.objectContaining({
          maxAge: 7 * 24 * 60 * 60 * 1000,
        }),
      );
    });
  });

  // ============================================
  // refresh() Tests
  // ============================================
  describe('refresh', () => {
    const refreshTokenDto: RefreshTokenDto = { refreshToken: 'valid-refresh-token' };

    it('should return new access token on valid refresh token', async () => {
      const mockResult = {
        accessToken: 'new-access-token',
        refreshToken: 'new-refresh-token',
        user: { id: '1', username: 'testuser' },
      };
      mockAuthService.refreshTokens.mockResolvedValue(mockResult);
      const response = mockResponse();
      const request = mockRequest({ refresh_token: 'valid-refresh-token' });

      const result = await controller.refresh(refreshTokenDto, request, response);

      expect(result.accessToken).toBe('new-access-token');
      expect(response.cookie).toHaveBeenCalled();
    });

    it('should throw BadRequestException when refresh token is missing', async () => {
      const response = mockResponse();
      const request = mockRequest();

      await expect(controller.refresh({ refreshToken: '' }, request, response)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw UnauthorizedException on invalid refresh token', async () => {
      mockAuthService.refreshTokens.mockRejectedValue(
        new UnauthorizedException('Refresh token inválido'),
      );
      const response = mockResponse();
      const request = mockRequest({ refresh_token: 'valid-refresh-token' });

      await expect(controller.refresh(refreshTokenDto, request, response)).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });

  // ============================================
  // logout() Tests
  // ============================================
  describe('logout', () => {
    const refreshTokenDto: RefreshTokenDto = { refreshToken: 'valid-refresh-token' };
    const userId = 'user-uuid-1';

    it('should logout successfully', async () => {
      mockAuthService.logout.mockResolvedValue({ message: 'Sesión cerrada exitosamente' });
      const response = mockResponse();
      const request = mockRequest({ refresh_token: 'valid-refresh-token' });

      const result = await controller.logout(userId, refreshTokenDto, request, response);

      expect(result.message).toBe('Sesión cerrada exitosamente');
      expect(response.clearCookie).toHaveBeenCalledWith('refresh_token');
    });

    it('should throw BadRequestException when refresh token is missing', async () => {
      const response = mockResponse();
      const request = mockRequest();

      await expect(controller.logout(userId, { refreshToken: '' }, request, response)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should call logout service with correct parameters', async () => {
      mockAuthService.logout.mockResolvedValue({});
      const response = mockResponse();
      const request = mockRequest({ refresh_token: 'valid-refresh-token' });

      await controller.logout(userId, refreshTokenDto, request, response);

      expect(mockAuthService.logout).toHaveBeenCalledWith(userId, 'valid-refresh-token');
    });
  });

  // ============================================
  // getProfile() Tests
  // ============================================
  describe('getProfile', () => {
    it('should return user profile', async () => {
      const mockProfile = { id: '1', username: 'testuser', email: 'test@example.com' };
      mockAuthService.getProfile.mockResolvedValue(mockProfile);

      const result = await controller.getProfile('user-uuid-1');

      expect(result).toEqual(mockProfile);
    });

    it('should call getProfile with correct userId', async () => {
      mockAuthService.getProfile.mockResolvedValue({});

      await controller.getProfile('user-uuid-1');

      expect(mockAuthService.getProfile).toHaveBeenCalledWith('user-uuid-1');
    });
  });
});
