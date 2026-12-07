import type { Role } from '../types/role';

/**
 * Every URL the app answers to (route groups stripped). Screens navigate with these builders
 * instead of string literals, so renaming a route is a one-file change.
 */
export const PATHS = {
  root: '/',
  login: '/login',
  pin: (role: Role) => `/login/pin?role=${role}`,
  waiter: {
    tables: '/waiter/tables',
    order: (tableId?: string) =>
      tableId ? `/waiter/order?tableId=${encodeURIComponent(tableId)}` : '/waiter/order',
    orders: (highlight?: string) =>
      highlight ? `/waiter/orders?highlight=${encodeURIComponent(highlight)}` : '/waiter/orders',
    bill: (tableId?: string) =>
      tableId ? `/waiter/bill?tableId=${encodeURIComponent(tableId)}` : '/waiter/bill',
    receipt: (paymentId: string) => `/waiter/bill/receipt/${encodeURIComponent(paymentId)}`,
  },
  chef: {
    queue: (highlight?: string) =>
      highlight ? `/chef/queue?highlight=${encodeURIComponent(highlight)}` : '/chef/queue',
    ready: '/chef/ready',
  },
  manager: {
    dashboard: '/manager/dashboard',
    staff: '/manager/staff',
    staffForm: (id?: string) =>
      id ? `/manager/staff/form?id=${encodeURIComponent(id)}` : '/manager/staff/form',
    menu: '/manager/menu',
    menuForm: (id?: string) =>
      id ? `/manager/menu/form?id=${encodeURIComponent(id)}` : '/manager/menu/form',
    tables: '/manager/tables',
    tablesForm: (id?: string) =>
      id ? `/manager/tables/form?id=${encodeURIComponent(id)}` : '/manager/tables/form',
  },
  account: '/account',
  notificationPermission: '/notifications/permission',
  notificationSettings: '/notifications/settings',
  designSystem: '/_dev/design-system',
} as const;

/** Landing screen after sign-in, per role. */
export const homeFor = (role: Role): string =>
  ({
    waiter: PATHS.waiter.tables,
    chef: PATHS.chef.queue(),
    manager: PATHS.manager.dashboard,
  })[role];

/** Who may open a path: `public` (no session), `any` signed-in role, or one specific role. */
export type PathAccess = 'public' | 'any' | Role;

const ROLE_PREFIXES: readonly [string, Role][] = [
  ['/waiter', 'waiter'],
  ['/chef', 'chef'],
  ['/manager', 'manager'],
];
const PUBLIC_PREFIXES = ['/login', '/_dev'];

const pathnameOf = (path: string): string => {
  const bare = path.split(/[?#]/)[0] ?? '';
  const withSlash = bare.startsWith('/') ? bare : `/${bare}`;
  return withSlash.length > 1 ? withSlash.replace(/\/+$/, '') : withSlash;
};

const startsWithSegment = (pathname: string, prefix: string) =>
  pathname === prefix || pathname.startsWith(`${prefix}/`);

export const accessFor = (path: string): PathAccess => {
  const pathname = pathnameOf(path);
  if (pathname === '/' || PUBLIC_PREFIXES.some((p) => startsWithSegment(pathname, p)))
    return 'public';
  const match = ROLE_PREFIXES.find(([prefix]) => startsWithSegment(pathname, prefix));
  return match ? match[1] : 'any';
};

export const canAccess = (path: string, role: Role): boolean => {
  const access = accessFor(path);
  return access === 'public' || access === 'any' || access === role;
};

/** Worth remembering across sign-in (a deep link into the app proper). */
export const needsSession = (path: string): boolean => accessFor(path) !== 'public';

/**
 * Turns whatever the OS hands us (`servo://waiter/tables`, `servo-stg:///chef/queue`,
 * `https://app.example.com/waiter/orders?highlight=1`, `/manager`) into an in-app path.
 */
export const normalizeIncomingPath = (raw: string, universalLinkDomain?: string): string => {
  const trimmed = raw.trim();
  const scheme = /^([a-z][a-z0-9+.-]*):\/\/(.*)$/i.exec(trimmed);
  if (!scheme) return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  const [, protocol = '', rest = ''] = scheme;
  if (/^https?$/i.test(protocol)) {
    const slash = rest.indexOf('/');
    const host = slash === -1 ? rest : rest.slice(0, slash);
    const tail = slash === -1 ? '/' : rest.slice(slash);
    if (universalLinkDomain && host.toLowerCase() !== universalLinkDomain.toLowerCase()) return '/';
    return tail || '/';
  }
  // Custom scheme: the "host" part is the first path segment (servo://waiter/tables).
  return `/${rest.replace(/^\/+/, '')}`;
};
