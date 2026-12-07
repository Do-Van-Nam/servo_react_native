import { Redirect, router } from 'expo-router';

import { isDev } from '@/core/config';
import { DesignSystemScreen } from '@/design-system';

export default function DesignSystemRoute() {
  if (!isDev) return <Redirect href="/" />;
  return <DesignSystemScreen onBack={router.canGoBack() ? router.back : undefined} />;
}
