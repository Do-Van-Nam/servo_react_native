// Runs before the test framework: env defaults so src/core/config/env.ts validates in tests.
process.env.EXPO_PUBLIC_APP_ENV = process.env.EXPO_PUBLIC_APP_ENV || 'development';
process.env.EXPO_PUBLIC_API_URL = 'https://api.test.local/v1';
process.env.EXPO_PUBLIC_USE_MOCK_API = 'false';
process.env.EXPO_PUBLIC_API_TIMEOUT_MS = '2000';

// Reanimated's JS implementation queries reduced-motion through matchMedia.
const noopMediaQuery = () => ({
  matches: false,
  addListener() {},
  removeListener() {},
  addEventListener() {},
  removeEventListener() {},
});
if (typeof window !== 'undefined' && typeof window.matchMedia !== 'function') {
  window.matchMedia = noopMediaQuery;
}
