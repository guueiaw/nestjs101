import { Test, TestingModule } from '@nestjs/testing';
import { jest } from '@jest/globals';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { AuthGuard } from '../../common/guard/auth/auth.guard';

describe('UsersController', () => {
  let controller: UsersController;

  beforeEach(async () => {
    const moduleBuilder = Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        {
          provide: UsersService,
          useValue: {
            create: jest.fn(),
            findAll: jest.fn(),
            findOne: jest.fn(),
            update: jest.fn(),
            remove: jest.fn(),
          },
        },
      ],
    });

    moduleBuilder.overrideGuard(AuthGuard).useValue({
      canActivate: jest.fn(() => true),
    });

    const module: TestingModule = await moduleBuilder.compile();

    controller = module.get<UsersController>(UsersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('returns payload from request user in users/me endpoint', () => {
    const userPayload = { sub: '1', email: 'john@example.com', role: 'admin' };

    const result = controller.getProfileV1(userPayload);

    expect(result).toEqual(userPayload);
  });
});
