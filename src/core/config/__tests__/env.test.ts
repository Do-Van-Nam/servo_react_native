import { parseEnv } from '../env';

describe('parseEnv', () => {
  const base = { APP_ENV: 'staging', API_URL: 'https://api.example.com/v1' };

  it('applies defaults and coerces types', () => {
    const env = parseEnv({ ...base, USE_MOCK_API: 'true', API_TIMEOUT_MS: '5000' });
    expect(env).toMatchObject({ APP_ENV: 'staging', USE_MOCK_API: true, API_TIMEOUT_MS: 5000 });
    expect(env.SENTRY_DSN).toBeUndefined();
  });

  it('rejects invalid values with a readable message', () => {
    expect(() => parseEnv({ ...base, APP_ENV: 'qa' })).toThrow(/APP_ENV/);
    expect(() => parseEnv({ ...base, API_URL: 'not-a-url' })).toThrow(/API_URL/);
  });
});
