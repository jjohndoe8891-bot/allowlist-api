import { jest } from '@jest/globals';

const listen = jest.fn();
jest.unstable_mockModule('@nestjs/core', () => ({
  NestFactory: { create: async () => ({ enableShutdownHooks() {}, listen }) },
}));
jest.unstable_mockModule('./app.module', () => ({ AppModule: class {} }));
jest.unstable_mockModule('./env', () => ({ initEnv: async () => {} }));
jest.unstable_mockModule('./migrate', () => ({ migrateDb: async () => {} }));
jest.unstable_mockModule('./api-bootstrap', () => ({
  configureApiApplication() {},
}));
jest.unstable_mockModule('./sentry/instrument', () => ({}));

it.each([
  [65535, 65535],
  [-1, 3000],
  [70000, 3000],
  [1.5, 3000],
])(
  'listens on the configured port or the default for %s',
  async (port, expected) => {
    const env = jest.replaceProperty(process, 'env', {
      ...process.env,
      ALLOWLIST_APP_PORT: String(port),
    });
    try {
      listen.mockClear();
      await jest.isolateModulesAsync(async () => {
        await import('./main');
        await new Promise((resolve) => setImmediate(resolve));
      });
      expect(listen).toHaveBeenCalledWith(expected);
    } finally {
      env.restore();
    }
  },
);
