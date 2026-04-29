import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { randomBytes } from 'node:crypto';
import { sign } from 'jsonwebtoken';
import { AuthGuard } from './auth.guard';

describe('AuthGuard', () => {
  const jwtKey = randomBytes(32).toString('hex');
  const configService = {
    get: jest.fn((key: string) => (key === 'auth.jwtSecret' ? jwtKey : null)),
  } as unknown as ConfigService;

  let guard: AuthGuard;

  beforeEach(() => {
    jest.clearAllMocks();
    guard = new AuthGuard(configService);
  });

  const createContext = (authorization?: string): ExecutionContext => {
    const request: { headers: { authorization?: string }; user?: unknown } = {
      headers: {},
    };

    if (authorization) {
      request.headers.authorization = authorization;
    }

    return {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    } as ExecutionContext;
  };

  it('should be defined', () => {
    expect(guard).toBeDefined();
  });

  it('throws when authorization header is missing', () => {
    const context = createContext();

    expect(() => guard.canActivate(context)).toThrow(UnauthorizedException);
    expect(() => guard.canActivate(context)).toThrow('Token missing');
  });

  it('throws when authorization scheme is not Bearer', () => {
    const context = createContext('Basic abc');

    expect(() => guard.canActivate(context)).toThrow(UnauthorizedException);
    expect(() => guard.canActivate(context)).toThrow('Token missing');
  });

  it('throws when token is invalid', () => {
    const context = createContext('Bearer invalid-token');

    expect(() => guard.canActivate(context)).toThrow(UnauthorizedException);
    expect(() => guard.canActivate(context)).toThrow('Invalid token');
  });

  it('returns true and attaches user when token is valid', () => {
    const payload = { sub: '1', email: 'john@example.com', role: 'admin' };
    const token = sign(payload, jwtKey);
    const context = createContext(`Bearer ${token}`);
    const request = context.switchToHttp().getRequest() as { user?: unknown };

    expect(guard.canActivate(context)).toBe(true);
    expect(request.user).toMatchObject(payload);
  });

  it('throws when jwt secret is not configured', () => {
    const misconfiguredConfig = {
      get: jest.fn(() => null),
    } as unknown as ConfigService;
    const misconfiguredGuard = new AuthGuard(misconfiguredConfig);
    const payload = { sub: '1', email: 'john@example.com', role: 'admin' };
    const token = sign(payload, jwtKey);
    const context = createContext(`Bearer ${token}`);

    const originalEnvSecret = process.env.JWT_SECRET;
    delete process.env.JWT_SECRET;

    try {
      expect(() => misconfiguredGuard.canActivate(context)).toThrow(UnauthorizedException);
      expect(() => misconfiguredGuard.canActivate(context)).toThrow('JWT secret is not configured');
    } finally {
      if (originalEnvSecret) {
        process.env.JWT_SECRET = originalEnvSecret;
      }
    }
  });
});
