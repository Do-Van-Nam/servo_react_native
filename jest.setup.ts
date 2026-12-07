/* Global test setup (after the framework is installed). */
import 'react-native-unistyles/mocks';
import '@/design-system/theme/unistyles';

import { useOverlayStore } from '@/design-system/components/overlays';

jest.mock('react-native-reanimated', () => require('./jest/mocks/reanimated'));

jest.mock('expo-haptics', () => ({
  selectionAsync: jest.fn(() => Promise.resolve()),
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium' },
  NotificationFeedbackType: { Success: 'success', Error: 'error' },
}));

jest.mock('@react-native-community/netinfo', () =>
  require('@react-native-community/netinfo/jest/netinfo-mock.js'),
);

// Overlays live in a global store; never let a toast / dialog leak into the next test.
afterEach(() => {
  useOverlayStore.setState({ toast: null, dialog: null, sheet: null });
});
