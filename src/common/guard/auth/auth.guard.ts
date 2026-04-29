import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Observable } from 'rxjs';
import { verify } from 'jsonwebtoken';
import { isJwtUserPayload } from '../../types/jwt-user-payload';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly configService: ConfigService) {}

  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers.authorization;
    const token = this.extractBearerToken(authHeader);
    const jwtSecret = this.getJwtSecret();

    if (!token) {
      throw new UnauthorizedException('Token missing');
    }

    try {
      const payload = verify(token, jwtSecret);
      if (!isJwtUserPayload(payload)) {
        throw new UnauthorizedException('Invalid token');
      }

      request.user = payload;
    } catch {
      throw new UnauthorizedException('Invalid token');
    }
    
    return true;
  }

  private extractBearerToken(authorizationHeader?: string): string | null {
    if (!authorizationHeader) {
      return null;
    }

    const [scheme, token] = authorizationHeader.split(' ');
    if (scheme !== 'Bearer' || !token) {
      return null;
    }

    return token;
  }

  private getJwtSecret(): string {
    const secret = this.configService.get<string>('auth.jwtSecret') ?? process.env.JWT_SECRET;
    if (!secret) {
      throw new UnauthorizedException('JWT secret is not configured');
    }

    return secret;
  }
}
