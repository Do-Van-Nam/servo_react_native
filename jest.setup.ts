/* Global test setup (after the framework is installed). */
import 'react-native-unistyles/mocks';
import '@/design-system/theme/unistyles';

jest.mock('react-native-reanimated', () => require('./jest/mocks/reanimated'));

jest.mock('expo-haptics', () => ({
  selectionAsync: jest.fn(() => Promise.resolve()),
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium' },
  NotificationFeedbackType: { Success: 'success', Error: 'error' },
}));
