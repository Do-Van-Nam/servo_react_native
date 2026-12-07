import { existsSync } from 'node:fs';

import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Dynamic Expo config. Everything that differs per environment is derived from APP_ENV
 * (development | staging | production). Values that the rename script rewrites are kept
 * together in BRAND so the template can be re-targeted from one place.
 */
const BRAND = {
  name: 'Servo',
  slug: 'servo',
  bundleId: 'com.anhbeo.servo',
  scheme: 'servo',
  primaryColor: '#3D4A99',
  backgroundColor: '#000000',
  associatedDomain: 'app.example.com',
  easProjectId: process.env.EAS_PROJECT_ID ?? '',
  easOwner: process.env.EAS_OWNER,
} as const;

type AppEnv = 'development' | 'staging' | 'production';

const APP_ENV: AppEnv = ((): AppEnv => {
  const v = process.env.APP_ENV ?? process.env.EXPO_PUBLIC_APP_ENV ?? 'development';
  if (v === 'development' || v === 'staging' || v === 'production') return v;
  throw new Error(`Invalid APP_ENV "${v}". Expected development | staging | production.`);
})();

const GOOGLE_SERVICES_FILE = ((): string | undefined => {
  const file = process.env.GOOGLE_SERVICES_JSON ?? './google-services.json';
  return existsSync(file) ? file : undefined;
})();

const PER_ENV = {
  development: {
    name: `${BRAND.name} Dev`,
    id: `${BRAND.bundleId}.dev`,
    scheme: `${BRAND.scheme}-dev`,
    icon: './assets/images/icon-development.png',
  },
  staging: {
    name: `${BRAND.name} Staging`,
    id: `${BRAND.bundleId}.staging`,
    scheme: `${BRAND.scheme}-stg`,
    icon: './assets/images/icon-staging.png',
  },
  production: {
    name: BRAND.name,
    id: BRAND.bundleId,
    scheme: BRAND.scheme,
    icon: './assets/images/icon.png',
  },
}[APP_ENV];

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: PER_ENV.name,
  slug: BRAND.slug,
  owner: BRAND.easOwner,
  version: '1.0.0',
  orientation: 'default',
  icon: PER_ENV.icon,
  scheme: PER_ENV.scheme,
  userInterfaceStyle: 'automatic',
  backgroundColor: BRAND.backgroundColor,
  runtimeVersion: { policy: 'fingerprint' },
  updates: {
    enabled: APP_ENV !== 'development',
    url: BRAND.easProjectId ? `https://u.expo.dev/${BRAND.easProjectId}` : undefined,
    checkAutomatically: 'NEVER',
    fallbackToCacheTimeout: 0,
  },
  ios: {
    bundleIdentifier: PER_ENV.id,
    supportsTablet: true,
    requireFullScreen: false,
    associatedDomains: [`applinks:${BRAND.associatedDomain}`],
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
      UIBackgroundModes: ['remote-notification'],
    },
  },
  android: {
    package: PER_ENV.id,
    // FCM credentials. Provided as an EAS file env var on CI, or a local file (gitignored).
    googleServicesFile: GOOGLE_SERVICES_FILE,
    adaptiveIcon: {
      backgroundColor: BRAND.primaryColor,
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
    permissions: ['android.permission.POST_NOTIFICATIONS'],
    intentFilters: [
      {
        action: 'VIEW',
        autoVerify: true,
        data: [{ scheme: 'https', host: BRAND.associatedDomain, pathPrefix: '/' }],
        category: ['BROWSABLE', 'DEFAULT'],
      },
    ],
  },
  plugins: [
    'expo-router',
    [
      'expo-splash-screen',
      {
        backgroundColor: BRAND.backgroundColor,
        image: './assets/images/splash-icon.png',
        imageWidth: 120,
      },
    ],
    [
      'expo-notifications',
      {
        icon: './assets/images/notification-icon.png',
        color: BRAND.primaryColor,
        defaultChannel: 'default',
        enableBackgroundRemoteNotifications: true,
      },
    ],
    'expo-secure-store',
    'expo-localization',
    // Native build tweaks (minSdk, deployment target, proguard…) go here; SDK defaults otherwise.
    ['expo-build-properties', {}],
    'react-native-edge-to-edge',
    [
      '@sentry/react-native',
      {
        organization: process.env.SENTRY_ORG,
        project: process.env.SENTRY_PROJECT,
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
  extra: {
    APP_ENV,
    // Set FORCE_UPDATE=true when publishing an OTA update that clients must apply immediately.
    forceUpdate: process.env.FORCE_UPDATE === 'true',
    eas: BRAND.easProjectId ? { projectId: BRAND.easProjectId } : undefined,
    router: {},
  },
});
