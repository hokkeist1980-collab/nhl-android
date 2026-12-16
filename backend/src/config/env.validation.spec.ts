import { validateEnv } from './env.validation';

const VALID_SECRET = 'a9f3c1d7e5b24f8091ab42cd67ef0123';
const VALID_DB = 'postgresql://user:pass@localhost:5432/nhl';

describe('validateEnv', () => {
  it('accepts a valid configuration and normalizes PORT', () => {
    const env = validateEnv({ JWT_ACCESS_SECRET: VALID_SECRET, DATABASE_URL: VALID_DB });
    expect(env.PORT).toBe(4000);

    const custom = validateEnv({ JWT_ACCESS_SECRET: VALID_SECRET, DATABASE_URL: VALID_DB, PORT: '4100' });
    expect(custom.PORT).toBe(4100);
  });

  it('rejects a missing or short JWT secret', () => {
    expect(() => validateEnv({ DATABASE_URL: VALID_DB })).toThrow(/JWT_ACCESS_SECRET/);
    expect(() => validateEnv({ JWT_ACCESS_SECRET: 'short', DATABASE_URL: VALID_DB })).toThrow(/at least 32/);
  });

  it('rejects the example placeholder secret', () => {
    expect(() =>
      validateEnv({
        JWT_ACCESS_SECRET: 'replace-with-a-long-random-secret-at-least-32-chars',
        DATABASE_URL: VALID_DB,
      }),
    ).toThrow(/placeholder/);
  });

  it('rejects a missing DATABASE_URL and invalid PORT', () => {
    expect(() => validateEnv({ JWT_ACCESS_SECRET: VALID_SECRET })).toThrow(/DATABASE_URL/);
    expect(() =>
      validateEnv({ JWT_ACCESS_SECRET: VALID_SECRET, DATABASE_URL: VALID_DB, PORT: '70000' }),
    ).toThrow(/PORT/);
  });
});
