import { Test, TestingModule } from '@nestjs/testing';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard, ROLES_KEY } from './roles.guard';
import { Rol } from '@/common/types/enums';

describe('RolesGuard', () => {
  let guard: RolesGuard;
  let reflector: Reflector;

  const mockReflector = {
    getAllAndOverride: jest.fn(),
  };

  const mockExecutionContext = (user?: any) =>
    ({
      switchToHttp: () => ({
        getRequest: () => ({ user }),
      }),
      getHandler: () => jest.fn(),
      getClass: () => jest.fn(),
    }) as unknown as ExecutionContext;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [RolesGuard, { provide: Reflector, useValue: mockReflector }],
    }).compile();

    guard = module.get<RolesGuard>(RolesGuard);
    reflector = module.get<Reflector>(Reflector);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(guard).toBeDefined();
  });

  // ============================================
  // canActivate() Tests
  // ============================================
  describe('canActivate', () => {
    it('should allow access when no roles are required', () => {
      mockReflector.getAllAndOverride.mockReturnValue(undefined);

      const context = mockExecutionContext();
      const result = guard.canActivate(context);

      expect(result).toBe(true);
    });

    it('should allow access when user has required role', () => {
      mockReflector.getAllAndOverride.mockReturnValue([Rol.ADMIN, Rol.OPERADOR]);

      const context = mockExecutionContext({ rol: Rol.ADMIN });
      const result = guard.canActivate(context);

      expect(result).toBe(true);
    });

    it('should allow access when user has one of the required roles', () => {
      mockReflector.getAllAndOverride.mockReturnValue([Rol.ADMIN, Rol.OPERADOR]);

      const context = mockExecutionContext({ rol: Rol.OPERADOR });
      const result = guard.canActivate(context);

      expect(result).toBe(true);
    });

    it('should deny access when user does not have required role', () => {
      mockReflector.getAllAndOverride.mockReturnValue([Rol.ADMIN]);

      const context = mockExecutionContext({ rol: Rol.OPERADOR });

      expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
      expect(() => guard.canActivate(context)).toThrow(
        'No tiene permisos para realizar esta acción',
      );
    });

    it('should throw ForbiddenException when user is not authenticated', () => {
      mockReflector.getAllAndOverride.mockReturnValue([Rol.ADMIN]);

      const context = mockExecutionContext(undefined);

      expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
      expect(() => guard.canActivate(context)).toThrow('Usuario no autenticado');
    });

    it('should throw ForbiddenException when user object is null', () => {
      mockReflector.getAllAndOverride.mockReturnValue([Rol.ADMIN]);

      const context = mockExecutionContext(null);

      expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
    });

    it('should check roles from handler and class', () => {
      mockReflector.getAllAndOverride.mockReturnValue([Rol.ADMIN]);

      const context = mockExecutionContext({ rol: Rol.ADMIN });
      guard.canActivate(context);

      expect(mockReflector.getAllAndOverride).toHaveBeenCalledWith(ROLES_KEY, [
        expect.any(Function),
        expect.any(Function),
      ]);
    });

    it('should handle multiple roles correctly', () => {
      mockReflector.getAllAndOverride.mockReturnValue([Rol.ADMIN, Rol.OPERADOR, Rol.CONSULTA]);

      // Admin should pass
      expect(guard.canActivate(mockExecutionContext({ rol: Rol.ADMIN }))).toBe(true);

      // Operador should pass
      expect(guard.canActivate(mockExecutionContext({ rol: Rol.OPERADOR }))).toBe(true);

      // Consulta should pass
      expect(guard.canActivate(mockExecutionContext({ rol: Rol.CONSULTA }))).toBe(true);
    });

    it('should deny access for empty roles array on user', () => {
      mockReflector.getAllAndOverride.mockReturnValue([Rol.ADMIN]);

      const context = mockExecutionContext({ rol: '' });

      expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
    });
  });
});
