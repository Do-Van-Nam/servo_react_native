/** Every persisted key in one place, so nothing collides and logout can wipe user data. */
export const STORAGE_KEYS = {
  themePreference: 'prefs.theme',
  language: 'prefs.language',
  tableView: 'prefs.tableView',
  cart: 'orders.cart',
  pendingRedirect: 'nav.pendingRedirect',
  handledNotificationIds: 'notifications.handledIds',
  pushToken: 'notifications.pushToken',
  notificationPrimerShown: 'notifications.primerShown',
  queryCache: 'query.cache',
} as const;

export const SECURE_KEYS = {
  accessToken: 'auth.accessToken',
  refreshToken: 'auth.refreshToken',
  user: 'auth.user',
} as const;

/** Keys holding user-specific data, removed on logout. Preferences survive. */
export const USER_SCOPED_KEYS = [
  STORAGE_KEYS.cart,
  STORAGE_KEYS.pendingRedirect,
  STORAGE_KEYS.pushToken,
  STORAGE_KEYS.queryCache,
] as const;
