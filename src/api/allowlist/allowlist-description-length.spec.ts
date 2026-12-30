import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { configureApiApplication } from '../../api-bootstrap';
import { AllowlistAccessInterceptor } from '../../interceptors/allowlist-access.interceptor';
import { AllowlistController } from './allowlist.controller';
import { AllowlistService } from './allowlist.service';
import { AllowlistUniqueWalletsCalculationService } from './allowlist-unique-wallets-calculation.service';

describe('allowlist description length', () => {
  let app: INestApplication;
  let baseUrl: string;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [AllowlistController],
      providers: [
        {
          provide: AllowlistService,
          useValue: { create: async ({ input }) => input },
        },
        { provide: AllowlistUniqueWalletsCalculationService, useValue: {} },
      ],
    })
      .overrideInterceptor(AllowlistAccessInterceptor)
      .useValue({ intercept: (_, next) => next.handle() })
      .compile();
    app = module.createNestApplication({ logger: false });
    app.use((req, _, next) => {
      req.user = { wallet: '0x1111111111111111111111111111111111111111' };
      next();
    });
    configureApiApplication(app);
    await app.listen(0, '127.0.0.1');
    baseUrl = await app.getUrl();
  });

  afterAll(async () => {
    await app.close();
  });

  it.each([250, 251])('accepts %i characters', async (length) => {
    const response = await fetch(`${baseUrl}/allowlists`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'name', description: 'x'.repeat(length) }),
    });
    const { message } = await response.json();
    expect({ status: response.status, message }).toEqual({ status: 201 });
  });
});
