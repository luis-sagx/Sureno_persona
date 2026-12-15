import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  const contextFor = (roles: string[]): ExecutionContext => ({
    getHandler: () => () => undefined,
    getClass: () => class TestController {},
    switchToHttp: () => ({ getRequest: () => ({ user: { roles } }) }),
  } as unknown as ExecutionContext);

  it('denies a LECTOR when ADMINISTRADOR is required', () => {
    const reflector = { getAllAndOverride: () => ['ADMINISTRADOR'] } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(guard.canActivate(contextFor(['LECTOR']))).toBe(false);
  });

  it('allows an ADMINISTRADOR when ADMINISTRADOR is required', () => {
    const reflector = { getAllAndOverride: () => ['ADMINISTRADOR'] } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(guard.canActivate(contextFor(['ADMINISTRADOR']))).toBe(true);
  });
});
