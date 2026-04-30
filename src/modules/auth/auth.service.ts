import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CreateAuthDto } from './dto/create-auth.dto';
import { LoginAuthDto } from './dto/login-auth.dto';
import { RefreshAuthDto } from './dto/refresh-auth.dto';
import { SupabaseService } from '../../supabase/supabase.service';
import { isJwtUserPayload, JwtUserPayload } from '../../common/types/jwt-user-payload';
import { JwtPayload, sign, SignOptions, verify } from 'jsonwebtoken';
import { StringValue } from 'ms';

type UserRecord = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  telephone: string;
  role: string;
};

@Injectable()
export class AuthService {
  constructor(
    private readonly configService: ConfigService,
    private readonly supabaseService: SupabaseService,
  ) {}

  register(createAuthDto: CreateAuthDto) {
    return this.registerUser(createAuthDto);
  }

  login(loginAuthDto: LoginAuthDto) {
    return this.loginUser(loginAuthDto);
  }

  refresh(refreshAuthDto: RefreshAuthDto) {
    return this.refreshTokens(refreshAuthDto);
  }

  private async registerUser(createAuthDto: CreateAuthDto) {
    const supabase = this.supabaseService.getClient();

    const { data: existingUsers, error: existingUserError } = await supabase
      .from('users')
      .select('id')
      .eq('email', createAuthDto.email)
      .limit(1);

    if (existingUserError) {
      throw new BadRequestException(existingUserError.message);
    }

    if (existingUsers?.length) {
      throw new ConflictException('Email already exists');
    }

    const signUpResult = await supabase.auth.signUp({
      email: createAuthDto.email,
      password: createAuthDto.password,
    });

    if (signUpResult.error) {
      if (
        signUpResult.error.message.toLowerCase().includes('rate limit') ||
        signUpResult.error.message.toLowerCase().includes('email rate limit')
      ) {
        throw new HttpException(
          'Email signup rate limit exceeded. Please wait a moment and try again.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      throw new BadRequestException(signUpResult.error.message);
    }

    const { data, error } = await supabase
      .from('users')
      .insert({
        firstName: createAuthDto.firstName,
        lastName: createAuthDto.lastName,
        email: createAuthDto.email,
        telephone: createAuthDto.telephone,
        role: createAuthDto.role,
      })
      .select('id, firstName, lastName, email, telephone, role')
      .single();

    if (error || !data) {
      throw new BadRequestException(error?.message ?? 'Unable to create user');
    }

    const tokens = this.issueTokens(data as UserRecord);
    return {
      user: data,
      ...tokens,
    };
  }

  private async loginUser(loginAuthDto: LoginAuthDto) {
    const supabase = this.supabaseService.getClient();

    const signInResult = await supabase.auth.signInWithPassword({
      email: loginAuthDto.email,
      password: loginAuthDto.password,
    });

    if (signInResult.error) {
      const authErrorMessage = signInResult.error.message.toLowerCase();

      if (authErrorMessage.includes('email not confirmed')) {
        throw new UnauthorizedException('Email not confirmed. Please verify your email before login.');
      }

      if (authErrorMessage.includes('rate limit') || authErrorMessage.includes('too many requests')) {
        throw new HttpException(
          'Too many login attempts. Please wait a moment and try again.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      throw new UnauthorizedException('Invalid credentials');
    }

    const { data, error } = await supabase
      .from('users')
      .select('id, firstName, lastName, email, telephone, role')
      .eq('email', loginAuthDto.email)
      .limit(1);

    if (error) {
      throw new BadRequestException(error.message);
    }

    const user = data?.[0] as UserRecord | undefined;
    if (!user) {
      throw new UnauthorizedException('User profile not found');
    }

    const tokens = this.issueTokens(user);

    return {
      user,
      ...tokens,
    };
  }

  private async refreshTokens(refreshAuthDto: RefreshAuthDto) {
    const refreshSecret = this.getRefreshSecret();

    let payload: string | JwtPayload;
    try {
      payload = verify(refreshAuthDto.refreshToken, refreshSecret);
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }

    if (!isJwtUserPayload(payload)) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const supabase = this.supabaseService.getClient();
    const { data, error } = await supabase
      .from('users')
      .select('id, firstName, lastName, email, telephone, role')
      .eq('id', Number(payload.sub))
      .single();

    if (error || !data) {
      throw new UnauthorizedException('User not found');
    }

    return this.issueTokens(data as UserRecord);
  }

  private issueTokens(user: UserRecord) {
    const payload: JwtUserPayload = {
      sub: String(user.id),
      email: user.email,
      role: user.role,
    };

    const accessToken = sign(payload, this.getAccessSecret(), {
      expiresIn: this.getAccessTokenExpiration(),
    });

    const refreshToken = sign(payload, this.getRefreshSecret(), {
      expiresIn: this.getRefreshTokenExpiration(),
    });

    return {
      accessToken,
      refreshToken,
    };
  }

  private getAccessSecret(): string {
    return this.getConfigOrThrow('auth.jwtSecret', 'JWT_SECRET');
  }

  private getRefreshSecret(): string {
    return this.getConfigOrThrow('auth.refreshSecret', 'JWT_REFRESH_SECRET');
  }

  private getAccessTokenExpiration(): SignOptions['expiresIn'] {
    const configuredValue =
      this.configService.get<string>('auth.accessTokenExpiresIn') ?? process.env.JWT_EXPIRES_IN;
    return this.parseExpiresIn(configuredValue, '15m');
  }

  private getRefreshTokenExpiration(): SignOptions['expiresIn'] {
    const configuredValue =
      this.configService.get<string>('auth.refreshTokenExpiresIn') ??
      process.env.JWT_REFRESH_EXPIRES_IN;
    return this.parseExpiresIn(configuredValue, '7d');
  }

  private getConfigOrThrow(configPath: string, envKey: string): string {
    const value = this.configService.get<string>(configPath) ?? process.env[envKey];
    if (!value) {
      throw new UnauthorizedException(`${envKey} is not configured`);
    }

    return value;
  }

  private parseExpiresIn(value: string | undefined, fallback: StringValue): SignOptions['expiresIn'] {
    if (!value) {
      return fallback;
    }

    const numericValue = Number(value);
    if (!Number.isNaN(numericValue) && Number.isFinite(numericValue)) {
      return numericValue;
    }

    return value as StringValue;
  }

  // create(createAuthDto: CreateAuthDto) {
  //   return 'This action adds a new auth';
  // }

  // findAll() {
  //   return `This action returns all auth`;
  // }

  // findOne(id: number) {
  //   return `This action returns a #${id} auth`;
  // }

  // update(id: number, updateAuthDto: UpdateAuthDto) {
  //   return `This action updates a #${id} auth`;
  // }

  // remove(id: number) {
  //   return `This action removes a #${id} auth`;
  // }
}
