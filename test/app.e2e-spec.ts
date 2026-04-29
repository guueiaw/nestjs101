import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, VERSION_NEUTRAL, VersioningType } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import request from 'supertest';
import { AppModule } from './../src/app.module';
import { SupabaseService } from '../src/supabase/supabase.service';

type UserRecord = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  telephone: string;
  role: string;
};

class InMemorySupabaseClient {
  private readonly users: UserRecord[] = [];
  private readonly authUsers = new Map<string, string>();
  private id = 1;

  readonly auth = {
    signUp: async ({ email, password }: { email: string; password: string }) => {
      if (this.authUsers.has(email)) {
        return {
          data: { user: null },
          error: { message: 'User already registered' },
        };
      }

      this.authUsers.set(email, password);
      return {
        data: { user: { email } },
        error: null,
      };
    },
    signInWithPassword: async ({ email, password }: { email: string; password: string }) => {
      const storedPassword = this.authUsers.get(email);
      if (!storedPassword || storedPassword !== password) {
        return {
          data: { user: null, session: null },
          error: { message: 'Invalid login credentials' },
        };
      }

      return {
        data: { user: { email }, session: {} },
        error: null,
      };
    },
  };

  from(table: string) {
    if (table !== 'users') {
      throw new Error(`Unsupported table: ${table}`);
    }

    const matches = (filters: Record<string, unknown>) =>
      this.users.filter((user) =>
        Object.entries(filters).every(([key, value]) => user[key as keyof UserRecord] === value),
      );

    const pick = (user: UserRecord, columns: string) => {
      if (columns === '*') {
        return user;
      }

      const selected: Record<string, unknown> = {};
      for (const column of columns.split(',')) {
        const field = column.trim();
        if (field in user) {
          selected[field] = user[field as keyof UserRecord];
        }
      }

      return selected;
    };

    const selectQuery = (columns: string) => {
      const filters: Record<string, unknown> = {};
      const buildData = () => matches(filters).map((user) => pick(user, columns));

      return {
        eq: (field: string, value: unknown) => {
          filters[field] = value;
          return {
            limit: async (size: number) => ({
              data: buildData().slice(0, size),
              error: null,
            }),
            single: async () => {
              const [first] = buildData();
              if (!first) {
                return { data: null, error: { message: 'No rows' } };
              }

              return { data: first, error: null };
            },
          };
        },
        limit: async (size: number) => ({
          data: buildData().slice(0, size),
          error: null,
        }),
        single: async () => {
          const [first] = buildData();
          if (!first) {
            return { data: null, error: { message: 'No rows' } };
          }

          return { data: first, error: null };
        },
      };
    };

    return {
      select: (columns = '*') => selectQuery(columns),
      insert: (payload: Omit<UserRecord, 'id'>) => ({
        select: (columns = '*') => ({
          single: async () => {
            const user: UserRecord = {
              id: this.id++,
              ...payload,
            };

            this.users.push(user);

            return {
              data: pick(user, columns),
              error: null,
            };
          },
        }),
      }),
    };
  }
}

describe('AppController (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    process.env.JWT_SECRET = 'e2e-access-secret';
    process.env.JWT_REFRESH_SECRET = 'e2e-refresh-secret';
    process.env.JWT_EXPIRES_IN = '15m';
    process.env.JWT_REFRESH_EXPIRES_IN = '7d';

    const supabaseClient = new InMemorySupabaseClient();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(SupabaseService)
      .useValue({
        getClient: () => supabaseClient,
      })
      .compile();

    app = moduleFixture.createNestApplication();
    app.enableVersioning({
      type: VersioningType.URI,
      defaultVersion: VERSION_NEUTRAL,
    });

    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('/v1/example (GET)', () => {
    return request(app.getHttpServer())
      .get('/v1/example')
      .expect(200)
      .expect('Hello World!');
  });

  it('runs auth flow and accesses protected profile', async () => {
    const registerPayload = {
      firstName: 'John',
      lastName: 'Doe',
      email: 'john@example.com',
      telephone: '0999999999',
      role: 'admin',
      password: 'secret123',
    };

    const registerResponse = await request(app.getHttpServer())
      .post('/v1/auth/register')
      .send(registerPayload)
      .expect(201);

    expect(registerResponse.body.accessToken).toBeDefined();
    expect(registerResponse.body.refreshToken).toBeDefined();

    const loginResponse = await request(app.getHttpServer())
      .post('/v1/auth/login')
      .send({
        email: registerPayload.email,
        password: registerPayload.password,
      })
      .expect(201);

    expect(loginResponse.body.accessToken).toBeDefined();
    expect(loginResponse.body.refreshToken).toBeDefined();

    const meResponse = await request(app.getHttpServer())
      .get('/v1/users/me')
      .set('Authorization', `Bearer ${loginResponse.body.accessToken}`)
      .expect(200);

    expect(meResponse.body.email).toBe(registerPayload.email);
    expect(meResponse.body.role).toBe(registerPayload.role);
    expect(meResponse.body.sub).toBe(String(registerResponse.body.user.id));

    const refreshResponse = await request(app.getHttpServer())
      .post('/v1/auth/refresh')
      .send({ refreshToken: loginResponse.body.refreshToken })
      .expect(201);

    expect(refreshResponse.body.accessToken).toBeDefined();
    expect(refreshResponse.body.refreshToken).toBeDefined();
  });

  it('rejects protected profile request without token', async () => {
    await request(app.getHttpServer())
      .get('/v1/users/me')
      .expect(401);
  });

  it('rejects login when password is incorrect', async () => {
    const incorrectPassword = ['wrong', 'password'].join('-');
    const registerPayload = {
      firstName: 'Jane',
      lastName: 'Doe',
      email: 'jane@example.com',
      telephone: '0888888888',
      role: 'user',
      password: 'secret123',
    };

    await request(app.getHttpServer())
      .post('/v1/auth/register')
      .send(registerPayload)
      .expect(201);

    const loginResponse = await request(app.getHttpServer())
      .post('/v1/auth/login')
      .send({
        email: registerPayload.email,
        password: incorrectPassword,
      })
      .expect(401);

    expect(loginResponse.body.message).toBe('Invalid credentials');
  });

  it('rejects refresh when refresh token is invalid', async () => {
    const refreshResponse = await request(app.getHttpServer())
      .post('/v1/auth/refresh')
      .send({ refreshToken: 'invalid-refresh-token' })
      .expect(401);

    expect(refreshResponse.body.message).toBe('Invalid refresh token');
  });
});
