import { Test, TestingModule } from '@nestjs/testing';
import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { JwtAuthGuard } from './jwt-auth.guard';

describe('JwtAuthGuard', () => {
  let guard: JwtAuthGuard;
  let jwtService: JwtService;
  let configService: ConfigService;

  const mockJwtService = {
    verifyAsync: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn().mockReturnValue('test-secret'),
  };

  const mockExecutionContext = (authorization?: string) =>
    ({
      switchToHttp: () => ({
        getRequest: () => ({
          headers: { authorization },
        }),
      }),
    }) as unknown as ExecutionContext;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JwtAuthGuard,
        { provide: JwtService, useValue: mockJwtService },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    guard = module.get<JwtAuthGuard>(JwtAuthGuard);
    jwtService = module.get<JwtService>(JwtService);
    configService = module.get<ConfigService>(ConfigService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(guard).toBeDefined();
  });

  // ============================================
  // canActivate() Tests
  // ============================================
  describe('canActivate', () => {
    it('should allow access with valid token', async () => {
      const mockPayload = { sub: 'user-uuid-1', username: 'testuser', rol: 'OPERADOR' };
      mockJwtService.verifyAsync.mockResolvedValue(mockPayload);

      const mockRequest = { headers: { authorization: 'Bearer valid-token' }, user: undefined };
      const context = {
        switchToHttp: () => ({
          getRequest: () => mockRequest,
        }),
      } as unknown as ExecutionContext;

      const result = await guard.canActivate(context);

      expect(result).toBe(true);
      expect(mockRequest.user).toEqual({
        userId: 'user-uuid-1',
        username: 'testuser',
        rol: 'OPERADOR',
      });
    });

    it('should throw UnauthorizedException when token is missing', async () => {
      const context = mockExecutionContext();

      await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
      await expect(guard.canActivate(context)).rejects.toThrow('Token no proporcionado');
    });

    it('should throw UnauthorizedException when authorization header is empty', async () => {
      const context = mockExecutionContext('');

      await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException when token type is not Bearer', async () => {
      const context = mockExecutionContext('Basic some-token');

      await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException when token is invalid', async () => {
      mockJwtService.verifyAsync.mockRejectedValue(new Error('Invalid token'));

      const context = mockExecutionContext('Bearer invalid-token');

      await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
      await expect(guard.canActivate(context)).rejects.toThrow('Token inválido o expirado');
    });

    it('should throw UnauthorizedException when token is expired', async () => {
      mockJwtService.verifyAsync.mockRejectedValue(new Error('jwt expired'));

      const context = mockExecutionContext('Bearer expired-token');

      await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
    });

    it('should use correct secret from config', async () => {
      const mockPayload = { sub: 'user-uuid-1', username: 'testuser', rol: 'ADMIN' };
      mockJwtService.verifyAsync.mockResolvedValue(mockPayload);

      const context = mockExecutionContext('Bearer valid-token');
      await guard.canActivate(context);

      expect(jwtService.verifyAsync).toHaveBeenCalledWith('valid-token', {
        secret: 'test-secret',
      });
    });
  });

  // ============================================
  // extractTokenFromHeader() Tests
  // ============================================
  describe('extractTokenFromHeader', () => {
    it('should extract token from Bearer authorization header', () => {
      const request = { headers: { authorization: 'Bearer my-token-123' } };
      // Access private method
      const result = (guard as any).extractTokenFromHeader(request);

      expect(result).toBe('my-token-123');
    });

    it('should return undefined for non-Bearer authorization', () => {
      const request = { headers: { authorization: 'Basic credentials' } };
      const result = (guard as any).extractTokenFromHeader(request);

      expect(result).toBeUndefined();
    });

    it('should return undefined when authorization header is missing', () => {
      const request = { headers: {} };
      const result = (guard as any).extractTokenFromHeader(request);

      expect(result).toBeUndefined();
    });

    it('should return undefined when authorization header is malformed', () => {
      const request = { headers: { authorization: 'Bearer' } };
      const result = (guard as any).extractTokenFromHeader(request);

      expect(result).toBeUndefined();
    });
  });
});
