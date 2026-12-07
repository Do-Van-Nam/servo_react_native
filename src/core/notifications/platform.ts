export type PermissionState = 'granted' | 'denied' | 'undetermined';

export interface PushToken {
  /** `expo`: Expo push service; `fcm` / `apns`: raw device token for a backend that talks to them directly. */
  provider: 'expo' | 'fcm' | 'apns';
  value: string;
}

export interface IncomingNotification {
  id: string;
  title: string | null;
  body: string | null;
  data: unknown;
}

export interface NotificationTap {
  notification: IncomingNotification;
  /** `default` = the notification body; otherwise one of `NOTIFICATION_ACTIONS`. */
  action: string;
}

export interface Presentation {
  banner: boolean;
  sound: boolean;
}

export interface LocalNotification {
  title: string;
  body: string;
  data: Record<string, string>;
  seconds: number;
  channelId: string;
}

export interface ChannelSpec {
  id: string;
  name: string;
  importance: 'default' | 'high';
}

export interface CategorySpec {
  id: string;
  actions: { id: string; title: string; opensApp: boolean }[];
}

type Unsubscribe = () => void;

/**
 * Everything the app needs from the OS notification system. The Expo implementation lives in
 * `expo-platform.ts`; tests use `createFakeNotificationPlatform`.
 */
export interface NotificationPlatform {
  readonly os: 'ios' | 'android' | 'web';
  getPermission(): Promise<PermissionState>;
  requestPermission(): Promise<PermissionState>;
  /** Expo token when an EAS project id is configured, else the native device token. Null on simulators. */
  getToken(): Promise<PushToken | null>;
  onTokenChange(listener: () => void): Unsubscribe;
  setPresentation(decide: (n: IncomingNotification) => Presentation): void;
  onReceived(listener: (n: IncomingNotification) => void): Unsubscribe;
  onTap(listener: (tap: NotificationTap) => void): Unsubscribe;
  /** The tap that launched the app from a killed state, if any. */
  getLaunchTap(): NotificationTap | null;
  configure(channels: readonly ChannelSpec[], categories: readonly CategorySpec[]): Promise<void>;
  setBadge(count: number): Promise<void>;
  schedule(notification: LocalNotification): Promise<string>;
  cancel(id: string): Promise<void>;
  openSettings(): Promise<void>;
}
