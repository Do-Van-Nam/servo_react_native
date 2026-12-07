import type {
  CategorySpec,
  ChannelSpec,
  IncomingNotification,
  LocalNotification,
  NotificationPlatform,
  NotificationTap,
  PermissionState,
  Presentation,
  PushToken,
} from './platform';

export interface FakeNotificationPlatformOptions {
  permission?: PermissionState;
  /** Result of `requestPermission` (default `granted`). */
  afterRequest?: PermissionState;
  /** `null` simulates a device without a token. */
  token?: PushToken | null;
  launchTap?: NotificationTap | null;
}

/**
 * In-memory `NotificationPlatform` for tests and environments without native notifications.
 * Drive it with `emitReceived` / `emitTap`; inspect `scheduled`, `badge`, `channels`, `categories`.
 */
export class FakeNotificationPlatform implements NotificationPlatform {
  readonly os = 'ios' as const;
  token: PushToken | null;
  badge = 0;
  scheduled: (LocalNotification & { id: string })[] = [];
  channels: readonly ChannelSpec[] = [];
  categories: readonly CategorySpec[] = [];
  settingsOpened = 0;

  private permission: PermissionState;
  private readonly afterRequest: PermissionState;
  private launchTap: NotificationTap | null;
  private decide: ((n: IncomingNotification) => Presentation) | null = null;
  private readonly received = new Set<(n: IncomingNotification) => void>();
  private readonly taps = new Set<(t: NotificationTap) => void>();
  private readonly tokenListeners = new Set<() => void>();

  constructor(options: FakeNotificationPlatformOptions = {}) {
    this.permission = options.permission ?? 'undetermined';
    this.afterRequest = options.afterRequest ?? 'granted';
    this.token =
      options.token === undefined
        ? { provider: 'expo', value: 'ExponentPushToken[fake]' }
        : options.token;
    this.launchTap = options.launchTap ?? null;
  }

  setPermission(next: PermissionState) {
    this.permission = next;
  }
  presentationFor(n: IncomingNotification): Presentation | null {
    return this.decide?.(n) ?? null;
  }
  emitReceived(n: IncomingNotification) {
    this.received.forEach((l) => l(n));
  }
  emitTap(t: NotificationTap) {
    this.taps.forEach((l) => l(t));
  }
  emitTokenChange() {
    this.tokenListeners.forEach((l) => l());
  }

  async getPermission() {
    return this.permission;
  }
  async requestPermission() {
    this.permission = this.afterRequest;
    return this.permission;
  }
  async getToken() {
    return this.token;
  }
  onTokenChange(listener: () => void) {
    this.tokenListeners.add(listener);
    return () => void this.tokenListeners.delete(listener);
  }
  setPresentation(decide: (n: IncomingNotification) => Presentation) {
    this.decide = decide;
  }
  onReceived(listener: (n: IncomingNotification) => void) {
    this.received.add(listener);
    return () => void this.received.delete(listener);
  }
  onTap(listener: (t: NotificationTap) => void) {
    this.taps.add(listener);
    return () => void this.taps.delete(listener);
  }
  getLaunchTap() {
    const tap = this.launchTap;
    this.launchTap = null;
    return tap;
  }
  async configure(channels: readonly ChannelSpec[], categories: readonly CategorySpec[]) {
    this.channels = channels;
    this.categories = categories;
  }
  async setBadge(count: number) {
    this.badge = count;
  }
  async schedule(n: LocalNotification) {
    const id = `local-${this.scheduled.length + 1}`;
    this.scheduled.push({ ...n, id });
    return id;
  }
  async cancel(id: string) {
    this.scheduled = this.scheduled.filter((n) => n.id !== id);
  }
  async openSettings() {
    this.settingsOpened += 1;
  }
}

export const createFakeNotificationPlatform = (options?: FakeNotificationPlatformOptions) =>
  new FakeNotificationPlatform(options);
