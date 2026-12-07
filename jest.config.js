const expoPreset = require('jest-expo/jest-preset');

// MSW's dependencies ship ESM-only .mjs files; compile them with the same babel-jest setup
// jest-expo uses for .js/.ts files.
const babelJs = expoPreset.transform['\\.[jt]sx?$'];

/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  transform: { ...expoPreset.transform, '\\.mjs$': babelJs },
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node', 'mjs'],
  setupFiles: ['./jest.polyfills.js'],
  setupFilesAfterEnv: ['./jest.setup.ts'],
  moduleNameMapper: {
    '^@/assets/(.*)$': '<rootDir>/assets/$1',
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@sentry/.*|native-base|react-native-svg|@shopify/flash-list|react-native-unistyles|react-native-mmkv|react-native-nitro-modules|msw|@mswjs/.*|until-async|rettime|@bundled-es-modules/.*|standard-navigation)(?!.*\.mjs$)',
  ],
  testPathIgnorePatterns: ['/node_modules/', '/design/', '/.maestro/'],
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/app/**',
    '!src/**/index.ts',
    '!src/test/**',
  ],
};
