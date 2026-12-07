// ESLint flat config.
// Layer rules (Clean Architecture) are enforced by eslint-plugin-boundaries — see docs/ARCHITECTURE.md.
const { defineConfig, globalIgnores } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const boundaries = require('eslint-plugin-boundaries');
const prettierRecommended = require('eslint-plugin-prettier/recommended');

/** Element types, one per architectural layer. Paths are matched from the project root. */
const ELEMENTS = [
  { type: 'app', pattern: 'src/app', partialMatch: false },
  { type: 'core-pure', pattern: 'src/core/{utils,types}', partialMatch: false },
  { type: 'core', pattern: 'src/core/*', partialMatch: false, capture: ['module'] },
  { type: 'design-system', pattern: 'src/design-system', partialMatch: false },
  { type: 'shared', pattern: 'src/shared', partialMatch: false },
  {
    type: 'feature-domain',
    pattern: 'src/features/*/domain',
    partialMatch: false,
    capture: ['feature'],
  },
  {
    type: 'feature-data',
    pattern: 'src/features/*/data',
    partialMatch: false,
    capture: ['feature'],
  },
  {
    type: 'feature-presentation',
    pattern: 'src/features/*/presentation',
    partialMatch: false,
    capture: ['feature'],
  },
  // The feature folder itself only holds index.ts (public API) and its composition files.
  { type: 'feature', pattern: 'src/features/*', partialMatch: false, capture: ['feature'] },
  // Composition root: builds the DI container from every feature's di.ts, app-wide providers.
  { type: 'composition', pattern: 'src/composition', partialMatch: false },
  { type: 'test-support', pattern: 'src/test', partialMatch: false },
  // Startup side effects (theme registration, mock API). Imported only by index.ts.
  { type: 'bootstrap', pattern: 'src/bootstrap', partialMatch: false },
  // In-app mock backend (MSW handlers + in-memory DB). Only bootstrap and tests import it.
  { type: 'mocks', pattern: 'src/mocks', partialMatch: false },
];

const sameFeature = { captured: { feature: '{{ from.element.captured.feature }}' } };
const otherFeaturePublicApi = {
  element: { types: 'feature' },
  file: { path: 'src/features/*/index.ts' },
};
const featureModule = { element: { types: 'feature' }, file: { path: 'src/features/*/di.ts' } };
const to = (...types) => ({ to: { element: { types } } });

const POLICIES = [
  // domain: pure TypeScript. Only core/utils + core/types, and its own feature's domain.
  { from: { element: { types: 'feature-domain' } }, allow: to('core-pure') },
  {
    from: { element: { types: 'feature-domain' } },
    allow: { to: { element: { types: 'feature-domain', ...sameFeature } } },
  },
  // data -> own domain, core.
  { from: { element: { types: 'feature-data' } }, allow: to('core', 'core-pure') },
  {
    from: { element: { types: 'feature-data' } },
    allow: { to: { element: { types: ['feature-domain', 'feature-data'], ...sameFeature } } },
  },
  // presentation -> own domain/presentation, design-system, core, shared. Never data.
  {
    from: { element: { types: 'feature-presentation' } },
    allow: to('core', 'core-pure', 'design-system', 'shared', 'composition'),
  },
  {
    from: { element: { types: 'feature-presentation' } },
    allow: {
      to: { element: { types: ['feature-domain', 'feature-presentation'], ...sameFeature } },
    },
  },
  // feature root (index.ts, di.ts) wires its own layers together.
  { from: { element: { types: 'feature' } }, allow: to('core', 'core-pure') },
  {
    from: { element: { types: 'feature' } },
    allow: {
      to: {
        element: {
          types: ['feature-domain', 'feature-data', 'feature-presentation', 'feature'],
          ...sameFeature,
        },
      },
    },
  },
  // Any feature layer may use another feature only through its public index.ts.
  {
    from: {
      element: { types: ['feature-data', 'feature-presentation', 'feature'] },
    },
    allow: { to: otherFeaturePublicApi },
  },
  // Composition root: infrastructure + each feature's module factory (di.ts), nothing deeper.
  {
    from: { element: { types: 'composition' } },
    allow: to('composition', 'core', 'core-pure', 'design-system', 'shared'),
  },
  { from: { element: { types: 'composition' } }, allow: { to: featureModule } },
  // Infrastructure.
  { from: { element: { types: 'core-pure' } }, allow: to('core-pure') },
  { from: { element: { types: 'core' } }, allow: to('core', 'core-pure', 'design-system') },
  {
    from: { element: { types: 'design-system' } },
    allow: to('design-system', 'core', 'core-pure'),
  },
  {
    from: { element: { types: 'shared' } },
    allow: to('shared', 'design-system', 'core', 'core-pure'),
  },
  // Routes are thin: features' public API, navigation and the design system shell only.
  {
    from: { element: { types: 'app' } },
    allow: { to: otherFeaturePublicApi },
  },
  {
    from: { element: { types: 'app' } },
    allow: to('app', 'composition', 'design-system', 'shared', 'core', 'core-pure'),
  },
  {
    from: { element: { types: 'bootstrap' } },
    allow: to('core', 'core-pure', 'design-system', 'mocks'),
  },
  { from: { element: { types: 'mocks' } }, allow: to('mocks', 'core-pure', 'core') },
  // Test helpers (MSW server, render helpers) can reach everything.
  {
    from: { element: { types: 'test-support' } },
    allow: to(
      'composition',
      'core',
      'core-pure',
      'design-system',
      'shared',
      'feature',
      'feature-data',
      'feature-domain',
      'feature-presentation',
      'mocks',
      'test-support',
    ),
  },
];

module.exports = defineConfig([
  globalIgnores([
    'node_modules/**',
    '.expo/**',
    'dist/**',
    'android/**',
    'ios/**',
    'design/**',
    'coverage/**',
    'expo-env.d.ts',
    'scripts/templates/**',
  ]),
  expoConfig,
  prettierRecommended,
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { boundaries },
    settings: {
      'boundaries/elements': ELEMENTS,
      'boundaries/include': ['src/**/*'],
      'boundaries/ignore': ['src/**/*.test.{ts,tsx}', 'src/**/__tests__/**', 'src/**/__mocks__/**'],
      'import/resolver': {
        typescript: { alwaysTryTypes: true, project: './tsconfig.json' },
      },
    },
    rules: {
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          policies: POLICIES,
          message:
            '{{ from.element.types.[0] }} must not import {{ to.element.types.[0] }} (see docs/ARCHITECTURE.md)',
        },
      ],
      'boundaries/no-unknown-files': 'error',
    },
  },
  {
    files: ['**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      'no-console': 'error',
      'no-warning-comments': ['error', { terms: ['todo', 'fixme', 'xxx'], location: 'start' }],
      'react/jsx-no-literals': 'off',
      'import/order': [
        'error',
        {
          groups: ['builtin', 'external', 'internal', ['parent', 'sibling', 'index'], 'type'],
          pathGroups: [{ pattern: '@/**', group: 'internal' }],
          'newlines-between': 'always',
          alphabetize: { order: 'asc', caseInsensitive: true },
        },
      ],
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'react-native',
              importNames: ['StyleSheet'],
              message: "Use StyleSheet from 'react-native-unistyles' so styles follow the theme.",
            },
          ],
        },
      ],
    },
  },
  {
    // Domain is framework-free TypeScript.
    files: ['src/features/*/domain/**/*.{ts,tsx}', 'src/core/{utils,types}/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                'react',
                'react-*',
                'react-native*',
                'expo*',
                '@expo/*',
                'axios',
                'zustand*',
                '@tanstack/*',
              ],
              message: 'Domain code must stay framework-free (pure TypeScript).',
            },
          ],
        },
      ],
    },
  },
  {
    // Logger is the only place allowed to touch the console.
    files: ['src/core/logger/**', 'scripts/**'],
    rules: { 'no-console': 'off' },
  },
  {
    files: ['scripts/**', '*.config.js', 'jest.*.js'],
    languageOptions: {
      globals: { Buffer: 'readonly', process: 'readonly', __dirname: 'readonly' },
    },
  },
  {
    files: ['**/*.test.{ts,tsx}', 'src/test/**', 'jest.setup.ts', 'jest/**'],
    rules: { 'no-restricted-imports': 'off', '@typescript-eslint/no-require-imports': 'off' },
  },
]);
