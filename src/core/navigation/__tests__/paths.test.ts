import { accessFor, canAccess, homeFor, normalizeIncomingPath, PATHS } from '../paths';
import { resolveIncomingPath, resolvePostSignIn } from '../resolve';

describe('accessFor / canAccess', () => {
  it.each([
    ['/', 'public'],
    ['/login', 'public'],
    ['/login/pin?role=chef', 'public'],
    ['/_dev/design-system', 'public'],
    ['/waiter/order?tableId=t4', 'waiter'],
    ['/chef/queue', 'chef'],
    ['/manager/menu/form?id=d201', 'manager'],
    ['/account', 'any'],
    ['/notifications/settings', 'any'],
    ['/waitress', 'any'],
  ])('%s → %s', (path, access) => {
    expect(accessFor(path)).toBe(access);
  });

  it('lets only the matching role into role areas', () => {
    expect(canAccess('/waiter/tables', 'waiter')).toBe(true);
    expect(canAccess('/waiter/tables', 'manager')).toBe(false);
    expect(canAccess('/account', 'chef')).toBe(true);
  });
});

describe('normalizeIncomingPath', () => {
  it.each([
    ['servo://waiter/tables', '/waiter/tables'],
    ['servo-stg:///chef/queue?highlight=o1', '/chef/queue?highlight=o1'],
    ['https://app.example.com/waiter/orders?highlight=1049', '/waiter/orders?highlight=1049'],
    ['https://app.example.com', '/'],
    ['/manager/dashboard', '/manager/dashboard'],
    ['manager/dashboard', '/manager/dashboard'],
  ])('%s → %s', (raw, expected) => {
    expect(normalizeIncomingPath(raw, 'app.example.com')).toBe(expected);
  });

  it('ignores universal links from foreign hosts', () => {
    expect(normalizeIncomingPath('https://evil.example.org/manager/staff', 'app.example.com')).toBe(
      '/',
    );
  });
});

describe('resolveIncomingPath', () => {
  it('opens public paths regardless of session', () => {
    expect(resolveIncomingPath('/login', { status: 'signedOut', role: null })).toEqual({
      kind: 'go',
      path: '/login',
    });
  });

  it('defers protected paths until there is a session', () => {
    expect(resolveIncomingPath('/chef/queue', { status: 'restoring', role: null }).kind).toBe(
      'defer',
    );
    expect(resolveIncomingPath('/chef/queue', { status: 'signedOut', role: null }).kind).toBe(
      'defer',
    );
  });

  it('redirects a wrong role to its home', () => {
    expect(resolveIncomingPath('/manager/staff', { status: 'signedIn', role: 'waiter' })).toEqual({
      kind: 'denied',
      path: homeFor('waiter'),
    });
  });

  it('opens allowed paths', () => {
    const path = PATHS.waiter.order('t4');
    expect(resolveIncomingPath(path, { status: 'signedIn', role: 'waiter' })).toEqual({
      kind: 'go',
      path,
    });
  });
});

describe('resolvePostSignIn', () => {
  it('goes home without a pending link', () => {
    expect(resolvePostSignIn('chef', null)).toEqual({ path: '/chef/queue', denied: false });
  });
  it('follows an allowed pending link', () => {
    expect(resolvePostSignIn('chef', '/chef/queue?highlight=o9')).toEqual({
      path: '/chef/queue?highlight=o9',
      denied: false,
    });
  });
  it('flags a pending link the role may not open', () => {
    expect(resolvePostSignIn('chef', '/manager/dashboard')).toEqual({
      path: '/chef/queue',
      denied: true,
    });
  });
});
