import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { AndroidImportance, IosAuthorizationStatus } from 'expo-notifications';
import { Linking, Platform } from 'react-native';

import type {
  IncomingNotification,
  NotificationPlatform,
  NotificationTap,
  PermissionState,
  PushToken,
} from './platform';
import type { Logger } from '../logger/logger';

const toPermission = (s: Notifications.NotificationPermissionsStatus): PermissionState => {
  if (s.granted) return 'granted';
  if (s.ios?.status === IosAuthorizationStatus.PROVISIONAL) return 'granted';
  if (s.ios?.status === IosAuthorizationStatus.EPHEMERAL) return 'granted';
  // Android reports `undetermined` until asked; once refused with "don't ask again" it cannot ask.
  if (s.status === 'denied' || !s.canAskAgain) return 'denied';
  return 'undetermined';
};

const toIncoming = (n: Notifications.Notification): IncomingNotification => ({
  id: n.request.identifier,
  title: n.request.content.title,
  body: n.request.content.body,
  data: n.request.content.data,
});

const toTap = (r: Notifications.NotificationResponse): NotificationTap => ({
  notification: toIncoming(r.notification),
  action:
    r.actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER ? 'default' : r.actionIdentifier,
});

const easProjectId = (): string | undefined => {
  const eas: unknown = Constants.expoConfig?.extra?.eas;
  if (eas && typeof eas === 'object' && 'projectId' in eas && typeof eas.projectId === 'string') {
    return eas.projectId || undefined;
  }
  return Constants.easConfig?.projectId ?? undefined;
};

/** `NotificationPlatform` backed by expo-notifications. */
export const createExpoNotificationPlatform = (logger: Logger): NotificationPlatform => ({
  os: Platform.OS === 'ios' ? 'ios' : Platform.OS === 'android' ? 'android' : 'web',

  getPermission: async () => toPermission(await Notifications.getPermissionsAsync()),

  requestPermission: async () =>
    toPermission(
      await Notifications.requestPermissionsAsync({
        ios: { allowAlert: true, allowBadge: true, allowSound: true },
      }),
    ),

  async getToken(): Promise<PushToken | null> {
    if (!Device.isDevice) return null; // Simulators / emulators without Play services have no token.
    try {
      const projectId = easProjectId();
      if (projectId) {
        const token = await Notifications.getExpoPushTokenAsync({ projectId });
        return { provider: 'expo', value: token.data };
      }
      const device = await Notifications.getDevicePushTokenAsync();
      return { provider: device.type === 'ios' ? 'apns' : 'fcm', value: String(device.data) };
    } catch (error) {
      logger.warn('[notifications] could not get a push token', error);
      return null;
    }
  },

  onTokenChange(listener) {
    const sub = Notifications.addPushTokenListener(() => listener());
    return () => sub.remove();
  },

  setPresentation(decide) {
    Notifications.setNotificationHandler({
      handleNotification: async (n) => {
        const { banner, sound } = decide(toIncoming(n));
        return {
          shouldShowBanner: banner,
          shouldShowList: true,
          shouldPlaySound: sound,
          shouldSetBadge: true,
        };
      },
    });
  },

  onReceived(listener) {
    const sub = Notifications.addNotificationReceivedListener((n) => listener(toIncoming(n)));
    return () => sub.remove();
  },

  onTap(listener) {
    const sub = Notifications.addNotificationResponseReceivedListener((r) => listener(toTap(r)));
    return () => sub.remove();
  },

  getLaunchTap() {
    const response = Notifications.getLastNotificationResponse();
    if (!response) return null;
    Notifications.clearLastNotificationResponse();
    return toTap(response);
  },

  async configure(channels, categories) {
    if (Platform.OS === 'android') {
      await Promise.all(
        channels.map((c) =>
          Notifications.setNotificationChannelAsync(c.id, {
            name: c.name,
            importance:
              c.importance === 'high' ? AndroidImportance.HIGH : AndroidImportance.DEFAULT,
            // Channel `sound` names a file in res/raw; leaving it out keeps the system default sound.
            vibrationPattern: c.importance === 'high' ? [0, 250, 150, 250] : undefined,
          }),
        ),
      );
    }
    await Promise.all(
      categories.map((c) =>
        Notifications.setNotificationCategoryAsync(
          c.id,
          c.actions.map((a) => ({
            identifier: a.id,
            buttonTitle: a.title,
            options: { opensAppToForeground: a.opensApp },
          })),
        ),
      ),
    );
  },

  setBadge: async (count) => {
    await Notifications.setBadgeCountAsync(count);
  },

  schedule: ({ title, body, data, seconds, channelId }) =>
    Notifications.scheduleNotificationAsync({
      content: { title, body, data, sound: 'default', categoryIdentifier: 'order' },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds,
        channelId,
      },
    }),

  cancel: (id) => Notifications.cancelScheduledNotificationAsync(id),

  openSettings: () => Linking.openSettings(),
});
