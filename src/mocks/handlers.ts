import { delay, http, HttpResponse, type PathParams } from 'msw';

import {
  db,
  defaultPrefs,
  nextId,
  NOTIFICATION_TYPES,
  type ApiNotificationType,
  type ApiOrderStatus,
  type ApiPaymentMethod,
  type ApiRole,
  type BillLineRow,
  type DishRow,
  type OrderRow,
  type PaymentRow,
  type StaffRow,
  type TableRow,
} from './db';

/**
 * MSW handlers for the endpoints the app calls, answering like the Servo API (servo-web
 * `apps/api`): same paths, JSON shapes, enums, role guards and RFC 9457 Problem Details errors.
 */

const ACCESS_TTL_MS = 15 * 60_000;
const VAT_RATE = 0.08;
/** The API throttles `pin-login`; the mock locks a role after this many wrong PINs. */
const MAX_PIN_ATTEMPTS = 5;
const LOCK_MS = 30_000;
const MAX_LIMIT = 100;

const MANAGEMENT: readonly ApiRole[] = ['MANAGER', 'ADMIN'];
const KITCHEN: readonly ApiRole[] = ['CHEF', 'MANAGER', 'ADMIN'];
const SERVING: readonly ApiRole[] = ['WAITER', 'MANAGER', 'ADMIN'];

export interface MockOptions {
  baseUrl: string;
  /** Simulated latency (ms). 0 in tests. */
  latencyMs: number;
}

const STATUS_TITLES: Readonly<Record<number, string>> = {
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  409: 'Conflict',
  429: 'Too Many Requests',
};

/** RFC 9457 Problem Details, like the API's ProblemDetailsFilter. */
const problem = (
  status: number,
  code: string,
  detail: string,
  extra: { errors?: { path: string; message: string }[]; headers?: Record<string, string> } = {},
) =>
  HttpResponse.json(
    {
      type: `urn:servo:problem:${code.toLowerCase().replace(/_/g, '-')}`,
      title: STATUS_TITLES[status] ?? 'Error',
      status,
      detail,
      code,
      ...(extra.errors ? { errors: extra.errors } : {}),
    },
    {
      status,
      headers: { 'Content-Type': 'application/problem+json', ...extra.headers },
    },
  );

const invalid = (path: string, message: string) =>
  problem(400, 'VALIDATION_FAILED', 'Request validation failed', {
    errors: [{ path, message }],
  });
const notFound = (what: string) => problem(404, 'NOT_FOUND', `${what} not found`);

const issueTokens = (staffId: string) => ({
  accessToken: `acc.${staffId}.${Date.now() + ACCESS_TTL_MS}`,
  refreshToken: `ref.${staffId}.${nextId('')}`,
});

const userDto = (s: StaffRow) => ({
  id: s.id,
  email: s.email,
  name: s.name,
  phone: s.phone,
  role: s.role,
  shift: s.shift,
  locale: 'vi',
  emailVerified: true,
  createdAt: s.createdAt,
});

const staffDto = ({ pin, ...s }: StaffRow) => ({ ...s, hasPin: pin !== '' });

/** Resolves the caller from the bearer token, or null (→ 401). */
const caller = (request: Request): StaffRow | null => {
  const auth = request.headers.get('Authorization') ?? '';
  const [kind, staffId, exp] = auth.replace('Bearer ', '').split('.');
  if (kind !== 'acc' || !staffId || Number(exp) < Date.now()) return null;
  return db.staff.find((s) => s.id === staffId) ?? null;
};

/** Unpaid, non-cancelled orders of a table: what its bill is made of. */
const openOrders = (tableId: string) =>
  db.orders.filter((o) => o.tableId === tableId && !o.paid && o.status !== 'CANCELLED');

const tableDto = (t: TableRow) => ({ ...t, openOrders: openOrders(t.id).length });

const orderDto = (o: OrderRow) => {
  const table = db.tables.find((t) => t.id === o.tableId);
  const waiter = db.staff.find((s) => s.id === o.waiterId);
  const subtotal = o.items.reduce((sum, i) => sum + i.unitPrice * i.qty, 0);
  const vat = Math.round(subtotal * VAT_RATE);
  return {
    id: o.id,
    number: o.number,
    code: String(o.number),
    source: 'POS',
    fulfilment: 'DINE_IN',
    status: o.status,
    tableId: o.tableId,
    tableName: table?.name ?? null,
    waiterId: o.waiterId,
    waiterName: waiter?.name ?? null,
    customerName: null,
    customerPhone: null,
    deliveryAddress: null,
    paymentMethod: null,
    paymentStatus: o.paid ? 'PAID' : 'UNPAID',
    items: o.items,
    subtotal,
    deliveryFee: 0,
    vat,
    total: subtotal + vat,
    createdAt: o.createdAt,
    acceptedAt: o.acceptedAt,
    readyAt: o.readyAt,
    servedAt: o.servedAt,
  };
};

const billFor = (table: TableRow) => {
  const orders = openOrders(table.id);
  const lines = new Map<string, BillLineRow>();
  for (const it of orders.flatMap((o) => o.items)) {
    const line = lines.get(it.dishId);
    if (line) {
      line.qty += it.qty;
      line.total += it.unitPrice * it.qty;
    } else {
      lines.set(it.dishId, {
        dishId: it.dishId,
        nameVi: it.nameVi,
        nameEn: it.nameEn,
        qty: it.qty,
        unitPrice: it.unitPrice,
        total: it.unitPrice * it.qty,
      });
    }
  }
  const billLines = [...lines.values()];
  const subtotal = billLines.reduce((a, l) => a + l.total, 0);
  const vat = Math.round(subtotal * VAT_RATE);
  return {
    tableId: table.id,
    tableName: table.name,
    orderIds: orders.map((o) => o.id),
    lines: billLines,
    subtotal,
    vatRate: VAT_RATE,
    vat,
    total: subtotal + vat,
  };
};

/** Cursor pagination over a list already in display order (`cursor` = index of the next item). */
const cursorPage = <T>(items: T[], url: URL, defaultLimit: number) => {
  const limit = Math.max(
    1,
    Math.min(MAX_LIMIT, Number(url.searchParams.get('limit') ?? defaultLimit)),
  );
  const start = Number(url.searchParams.get('cursor') ?? 0) || 0;
  const end = start + limit;
  return { items: items.slice(start, end), nextCursor: end < items.length ? String(end) : null };
};

const readJson = async <T>(request: Request): Promise<T> => (await request.json()) as T;

const ORDER_TRANSITIONS = [
  ['accept', 'PENDING', 'COOKING', KITCHEN],
  ['complete', 'COOKING', 'READY', KITCHEN],
  ['serve', 'READY', 'SERVED', SERVING],
] as const;

export const createHandlers = ({ baseUrl, latencyMs }: MockOptions) => {
  const u = (path: string) => `${baseUrl}${path}`;
  const wait = () => (latencyMs > 0 ? delay(latencyMs) : Promise.resolve());

  /** Wraps an authenticated handler; `roles` mirrors the API's `@Roles(...)` guard. */
  const authed =
    <P extends Record<string, string>>(
      roles: readonly ApiRole[] | null,
      fn: (ctx: {
        request: Request;
        params: P;
        me: StaffRow;
        url: URL;
      }) => Promise<Response> | Response,
    ) =>
    async ({ request, params }: { request: Request; params: PathParams }) => {
      await wait();
      const me = caller(request);
      if (!me) return problem(401, 'UNAUTHENTICATED', 'Access token missing or expired');
      if (roles && !roles.includes(me.role)) {
        return problem(403, 'FORBIDDEN', 'Insufficient role');
      }
      // Route params are plain strings for every route declared in this file.
      return fn({ request, params: params as P, me, url: new URL(request.url) });
    };

  return [
    // ---------------------------------------------------------------- auth
    http.post(u('/auth/pin-login'), async ({ request }) => {
      await wait();
      const { role, pin } = await readJson<{ role: ApiRole; pin: string }>(request);
      if (!/^\d{4}$/.test(pin ?? '')) return invalid('pin', 'invalid_pin');
      const lock = db.failedPins.get(role) ?? { count: 0, lockedUntil: 0 };
      if (lock.lockedUntil > Date.now()) {
        const seconds = Math.ceil((lock.lockedUntil - Date.now()) / 1000);
        return problem(429, 'RATE_LIMITED', 'Too many requests', {
          headers: { 'Retry-After': String(seconds) },
        });
      }
      const staff = db.staff.find((s) => s.role === role && s.pin === pin);
      if (!staff) {
        const count = lock.count + 1;
        db.failedPins.set(role, {
          count: count >= MAX_PIN_ATTEMPTS ? 0 : count,
          lockedUntil: count >= MAX_PIN_ATTEMPTS ? Date.now() + LOCK_MS : 0,
        });
        return problem(401, 'INVALID_CREDENTIALS', 'Invalid credentials');
      }
      db.failedPins.delete(role);
      return HttpResponse.json({
        user: userDto(staff),
        accessTokenExpiresAt: new Date(Date.now() + ACCESS_TTL_MS).toISOString(),
        ...issueTokens(staff.id),
      });
    }),
    http.post(u('/auth/refresh'), async ({ request }) => {
      await wait();
      const { refreshToken } = await readJson<{ refreshToken?: string }>(request);
      if (!refreshToken) return problem(401, 'UNAUTHENTICATED', 'No refresh token');
      const [kind, staffId] = refreshToken.split('.');
      const staff = kind === 'ref' ? db.staff.find((s) => s.id === staffId) : undefined;
      if (!staff) return problem(401, 'TOKEN_INVALID', 'Refresh token rejected');
      return HttpResponse.json({
        user: userDto(staff),
        accessTokenExpiresAt: new Date(Date.now() + ACCESS_TTL_MS).toISOString(),
        ...issueTokens(staff.id),
      });
    }),
    http.post(u('/auth/logout'), async () => {
      await wait();
      return HttpResponse.json({ ok: true });
    }),

    // ---------------------------------------------------------------- tables
    http.get(
      u('/tables'),
      authed(null, () => HttpResponse.json({ items: db.tables.map(tableDto) })),
    ),
    http.post(
      u('/tables'),
      authed(MANAGEMENT, async ({ request }) => {
        const body = await readJson<Pick<TableRow, 'name' | 'seats' | 'zone'>>(request);
        const name = body.name?.trim().toUpperCase() ?? '';
        if (!name || name.length > 12) return invalid('name', 'Invalid name');
        if (db.tables.some((t) => t.name === name)) {
          return problem(409, 'TABLE_NAME_TAKEN', 'Table name already in use');
        }
        const row: TableRow = {
          name,
          seats: body.seats,
          zone: body.zone,
          id: nextId('t'),
          status: 'FREE',
          qrToken: nextId('qr-'),
        };
        db.tables.push(row);
        return HttpResponse.json(tableDto(row), { status: 201 });
      }),
    ),
    http.patch(
      u('/tables/:id'),
      authed<{ id: string }>(MANAGEMENT, async ({ request, params }) => {
        const row = db.tables.find((t) => t.id === params.id);
        if (!row) return notFound('Table');
        const body = await readJson<Partial<Pick<TableRow, 'name' | 'seats' | 'zone'>>>(request);
        const name = body.name?.trim().toUpperCase();
        if (name && db.tables.some((t) => t.id !== row.id && t.name === name)) {
          return problem(409, 'TABLE_NAME_TAKEN', 'Table name already in use');
        }
        Object.assign(row, {
          name: name ?? row.name,
          seats: body.seats ?? row.seats,
          zone: body.zone ?? row.zone,
        });
        return HttpResponse.json(tableDto(row));
      }),
    ),
    http.delete(
      u('/tables/:id'),
      authed<{ id: string }>(MANAGEMENT, ({ params }) => {
        const row = db.tables.find((t) => t.id === params.id);
        if (!row) return notFound('Table');
        if (openOrders(row.id).length > 0) {
          return problem(409, 'TABLE_HAS_OPEN_ORDERS', 'Table has unpaid orders');
        }
        db.tables = db.tables.filter((t) => t.id !== row.id);
        return new HttpResponse(null, { status: 204 });
      }),
    ),
    http.post(
      u('/tables/:id/request-bill'),
      authed<{ id: string }>(null, ({ params }) => {
        const row = db.tables.find((t) => t.id === params.id);
        if (!row) return notFound('Table');
        if (openOrders(row.id).length === 0) {
          return problem(409, 'TABLE_NOTHING_TO_BILL', 'Nothing to bill');
        }
        row.status = 'BILLING';
        return HttpResponse.json(billFor(row), { status: 201 });
      }),
    ),
    http.get(
      u('/tables/:id/bill'),
      authed<{ id: string }>(null, ({ params }) => {
        const row = db.tables.find((t) => t.id === params.id);
        return row ? HttpResponse.json(billFor(row)) : notFound('Table');
      }),
    ),

    // ---------------------------------------------------------------- menu (reads are public)
    http.get(u('/categories'), async () => {
      await wait();
      return HttpResponse.json({
        items: [...db.categories].sort((a, b) => a.sortOrder - b.sortOrder),
      });
    }),
    http.get(u('/dishes'), async ({ request }) => {
      await wait();
      const url = new URL(request.url);
      const categoryId = url.searchParams.get('categoryId');
      const inStock = url.searchParams.get('inStock');
      const list = db.dishes.filter(
        (d) =>
          (!categoryId || d.categoryId === categoryId) &&
          (inStock === null || d.inStock === (inStock === 'true')),
      );
      return HttpResponse.json(cursorPage(list, url, 50));
    }),
    http.get(u('/dishes/:id'), async ({ params }) => {
      await wait();
      const row = db.dishes.find((d) => d.id === params.id);
      return row ? HttpResponse.json(row) : notFound('Dish');
    }),
    http.post(
      u('/dishes'),
      authed(MANAGEMENT, async ({ request }) => {
        const body = await readJson<Partial<DishRow>>(request);
        if (!body.price || body.price < 1000) return invalid('price', 'Too small');
        const row: DishRow = {
          id: nextId('d'),
          categoryId: body.categoryId ?? '',
          nameVi: body.nameVi ?? '',
          nameEn: body.nameEn ?? '',
          price: body.price,
          inStock: body.inStock ?? true,
          featured: body.featured ?? false,
          imageUrl: null,
          updatedAt: new Date().toISOString(),
        };
        db.dishes.push(row);
        return HttpResponse.json(row, { status: 201 });
      }),
    ),
    http.patch(
      u('/dishes/:id'),
      authed<{ id: string }>(MANAGEMENT, async ({ request, params }) => {
        const row = db.dishes.find((d) => d.id === params.id);
        if (!row) return notFound('Dish');
        const body = await readJson<Partial<DishRow>>(request);
        Object.assign(row, body, { id: row.id, updatedAt: new Date().toISOString() });
        return HttpResponse.json(row);
      }),
    ),
    http.patch(
      u('/dishes/:id/stock'),
      authed<{ id: string }>(MANAGEMENT, async ({ request, params }) => {
        const row = db.dishes.find((d) => d.id === params.id);
        if (!row) return notFound('Dish');
        row.inStock = (await readJson<{ inStock: boolean }>(request)).inStock;
        row.updatedAt = new Date().toISOString();
        return HttpResponse.json(row);
      }),
    ),
    http.delete(
      u('/dishes/:id'),
      authed<{ id: string }>(MANAGEMENT, ({ params }) => {
        if (!db.dishes.some((d) => d.id === params.id)) return notFound('Dish');
        db.dishes = db.dishes.filter((d) => d.id !== params.id);
        return new HttpResponse(null, { status: 204 });
      }),
    ),

    // ---------------------------------------------------------------- orders
    http.get(
      u('/orders'),
      authed(null, ({ url }) => {
        const statuses = url.searchParams.getAll('status') as ApiOrderStatus[];
        const tableId = url.searchParams.get('tableId');
        const list = db.orders
          .filter(
            (o) =>
              (statuses.length === 0 || statuses.includes(o.status)) &&
              (!tableId || o.tableId === tableId),
          )
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          .map(orderDto);
        return HttpResponse.json(cursorPage(list, url, 20));
      }),
    ),
    http.post(
      u('/orders'),
      authed(SERVING, async ({ request, me }) => {
        const body = await readJson<{
          tableId: string;
          lines?: { dishId: string; qty: number; notes?: string[] }[];
        }>(request);
        const table = db.tables.find((t) => t.id === body.tableId);
        if (!table) return notFound('Table');
        if (!body.lines?.length)
          return invalid('lines', 'Too small: expected array to have >=1 items');
        const items = [];
        for (const line of body.lines) {
          const dish = db.dishes.find((d) => d.id === line.dishId);
          if (!dish) return notFound('Dish');
          if (!dish.inStock) {
            return problem(409, 'DISH_UNAVAILABLE', `${dish.nameVi} is out of stock`);
          }
          items.push({
            id: nextId('oi'),
            dishId: dish.id,
            nameVi: dish.nameVi,
            nameEn: dish.nameEn,
            unitPrice: dish.price,
            qty: line.qty,
            notes: line.notes ?? [],
          });
        }
        db.seq += 1;
        const order: OrderRow = {
          id: `o${db.seq}`,
          number: db.seq,
          status: 'PENDING',
          tableId: table.id,
          waiterId: me.id,
          paid: false,
          createdAt: new Date().toISOString(),
          acceptedAt: null,
          readyAt: null,
          servedAt: null,
          items,
        };
        db.orders.unshift(order);
        if (table.status === 'FREE') table.status = 'SERVING';
        return HttpResponse.json(orderDto(order), { status: 201 });
      }),
    ),
    ...ORDER_TRANSITIONS.map(([action, from, to, roles]) =>
      http.post(
        u(`/orders/:id/${action}`),
        authed<{ id: string }>(roles, ({ params }) => {
          const order = db.orders.find((o) => o.id === params.id);
          if (!order) return notFound('Order');
          if (order.status !== from) {
            return problem(409, 'ORDER_INVALID_TRANSITION', `Order is ${order.status}`);
          }
          const now = new Date().toISOString();
          order.status = to;
          if (to === 'COOKING') order.acceptedAt = now;
          if (to === 'READY') order.readyAt = now;
          if (to === 'SERVED') order.servedAt = now;
          return HttpResponse.json(orderDto(order), { status: 201 });
        }),
      ),
    ),
    http.get(
      u('/settings/kitchen'),
      authed(null, () => HttpResponse.json({ lateThresholdMinutes: db.lateThresholdMinutes })),
    ),

    // ---------------------------------------------------------------- payments
    http.post(
      u('/payments'),
      authed(SERVING, async ({ request, me }) => {
        const { tableId, method } = await readJson<{ tableId: string; method: ApiPaymentMethod }>(
          request,
        );
        const table = db.tables.find((t) => t.id === tableId);
        if (!table) return notFound('Table');
        const bill = billFor(table);
        if (bill.lines.length === 0) {
          return problem(409, 'TABLE_NOTHING_TO_BILL', 'Nothing to bill');
        }
        db.paymentSeq += 1;
        const payment: PaymentRow = {
          id: nextId('p'),
          number: db.paymentSeq,
          code: `HD${db.paymentSeq}`,
          tableId,
          tableName: table.name,
          method,
          lines: bill.lines,
          subtotal: bill.subtotal,
          vat: bill.vat,
          total: bill.total,
          cashierName: me.name,
          createdAt: new Date().toISOString(),
        };
        db.payments.push(payment);
        db.revenueToday += bill.total;
        db.ordersToday += bill.orderIds.length;
        openOrders(tableId).forEach((o) => {
          o.paid = true;
        });
        table.status = 'FREE';
        return HttpResponse.json(payment, { status: 201 });
      }),
    ),
    http.get(
      u('/payments/:id'),
      authed<{ id: string }>(SERVING, ({ params }) => {
        const p = db.payments.find((x) => x.id === params.id);
        return p ? HttpResponse.json(p) : notFound('Payment');
      }),
    ),
    http.post(
      u('/payments/:id/send'),
      authed<{ id: string }>(SERVING, async ({ request, params }) => {
        if (!db.payments.some((x) => x.id === params.id)) return notFound('Payment');
        const { email } = await readJson<{ email?: string }>(request);
        if (!email || !/^\S+@\S+\.\S+$/.test(email)) return invalid('email', 'Invalid email');
        return HttpResponse.json({ ok: true }, { status: 201 });
      }),
    ),

    // ---------------------------------------------------------------- staff
    http.get(
      u('/staff'),
      authed(MANAGEMENT, ({ url }) => {
        const role = url.searchParams.get('role');
        const q = url.searchParams.get('q')?.toLowerCase();
        const items = db.staff
          .filter((s) => (!role || s.role === role) && (!q || s.name.toLowerCase().includes(q)))
          .map(staffDto);
        return HttpResponse.json({ items });
      }),
    ),
    http.post(
      u('/staff'),
      authed(MANAGEMENT, async ({ request }) => {
        const body = await readJson<Omit<StaffRow, 'id' | 'createdAt'>>(request);
        if (db.staff.some((s) => s.email === body.email)) {
          return problem(409, 'EMAIL_TAKEN', 'Email already registered');
        }
        if (body.pin && db.staff.some((s) => s.role === body.role && s.pin === body.pin)) {
          return problem(409, 'STAFF_PIN_TAKEN', 'Another staff member of this role uses this PIN');
        }
        const row: StaffRow = {
          ...body,
          pin: body.pin ?? '',
          id: nextId('s'),
          createdAt: new Date().toISOString(),
        };
        db.staff.push(row);
        return HttpResponse.json(staffDto(row), { status: 201 });
      }),
    ),
    http.patch(
      u('/staff/:id'),
      authed<{ id: string }>(MANAGEMENT, async ({ request, params }) => {
        const row = db.staff.find((s) => s.id === params.id);
        if (!row) return notFound('Staff member');
        const body = await readJson<Partial<StaffRow>>(request);
        if (body.email && db.staff.some((s) => s.id !== row.id && s.email === body.email)) {
          return problem(409, 'EMAIL_TAKEN', 'Email already registered');
        }
        Object.assign(row, body, { id: row.id, pin: body.pin || row.pin });
        return HttpResponse.json(staffDto(row));
      }),
    ),
    http.delete(
      u('/staff/:id'),
      authed<{ id: string }>(MANAGEMENT, ({ params, me }) => {
        if (params.id === me.id) {
          return problem(409, 'CANNOT_DELETE_SELF', 'You cannot delete your own account');
        }
        if (!db.staff.some((s) => s.id === params.id)) return notFound('Staff member');
        db.staff = db.staff.filter((s) => s.id !== params.id);
        return new HttpResponse(null, { status: 204 });
      }),
    ),

    // ---------------------------------------------------------------- dashboard
    http.get(
      u('/dashboard/summary'),
      authed(MANAGEMENT, () => {
        const inUse = db.tables.filter((t) => t.status !== 'FREE').length;
        const kitchen = db.orders.filter((o) => o.status === 'PENDING' || o.status === 'COOKING');
        const lateMs = db.lateThresholdMinutes * 60_000;
        return HttpResponse.json({
          revenueToday: db.revenueToday,
          revenueYesterday: db.revenueYesterday,
          revenueDeltaPct: Math.round(
            ((db.revenueToday - db.revenueYesterday) / db.revenueYesterday) * 100,
          ),
          ordersToday: db.ordersToday,
          avgOrderValue: Math.round(db.revenueToday / Math.max(db.ordersToday, 1)),
          tablesInUse: inUse,
          tablesTotal: db.tables.length,
          occupancyPct: Math.round((inUse / Math.max(db.tables.length, 1)) * 100),
          ordersInKitchen: kitchen.length,
          lateOrders: kitchen.filter((o) => Date.now() - Date.parse(o.createdAt) >= lateMs).length,
          lateThresholdMinutes: db.lateThresholdMinutes,
        });
      }),
    ),
    http.get(
      u('/dashboard/tables'),
      authed(MANAGEMENT, () => {
        const count = (s: TableRow['status']) => db.tables.filter((t) => t.status === s).length;
        return HttpResponse.json({
          counts: { FREE: count('FREE'), SERVING: count('SERVING'), BILLING: count('BILLING') },
          total: db.tables.length,
        });
      }),
    ),
    http.get(
      u('/dashboard/revenue-by-hour'),
      authed(MANAGEMENT, () => {
        const raw = [18, 26, 42, 58, 96, 74, 52, 88];
        return HttpResponse.json({
          points: raw.map((v, i) => ({ key: String(11 + i), revenue: v * 50_000, orders: v / 2 })),
        });
      }),
    ),
    http.get(
      u('/dashboard/top-dishes'),
      authed(MANAGEMENT, () => {
        const top = [
          ['d401', 41],
          ['d201', 24],
          ['d301', 18],
          ['d302', 15],
          ['d101', 12],
        ] as const;
        const items = top.flatMap(([id, sold]) => {
          const dish = db.dishes.find((d) => d.id === id);
          return dish
            ? [
                {
                  dishId: id,
                  nameVi: dish.nameVi,
                  nameEn: dish.nameEn,
                  sold,
                  revenue: sold * dish.price,
                },
              ]
            : [];
        });
        return HttpResponse.json({ items });
      }),
    ),

    // ---------------------------------------------------------------- notifications
    // Native push tokens: not in the Servo API yet (it only has web push), mocked for the app.
    http.post(
      u('/devices'),
      authed(null, async ({ request, me }) => {
        const body = await readJson<{ token: string; platform: string }>(request);
        db.devices.set(body.token, { platform: body.platform, staffId: me.id });
        return HttpResponse.json({ ok: true }, { status: 201 });
      }),
    ),
    http.delete(
      u('/devices/:token'),
      authed<{ token: string }>(null, ({ params }) => {
        db.devices.delete(decodeURIComponent(params.token));
        return new HttpResponse(null, { status: 204 });
      }),
    ),
    http.get(
      u('/me/notification-prefs'),
      authed(null, ({ me }) => {
        const prefs = db.notificationPrefs.get(me.id) ?? defaultPrefs();
        return HttpResponse.json({
          items: NOTIFICATION_TYPES.map((type) => ({ type, channels: prefs[type] })),
        });
      }),
    ),
    http.put(
      u('/me/notification-prefs'),
      authed(null, async ({ request, me }) => {
        const { items } = await readJson<{
          items: {
            type: ApiNotificationType;
            channels: Record<'IN_APP' | 'EMAIL' | 'PUSH', boolean>;
          }[];
        }>(request);
        const prefs = db.notificationPrefs.get(me.id) ?? defaultPrefs();
        items.forEach(({ type, channels }) => {
          prefs[type] = channels;
        });
        db.notificationPrefs.set(me.id, prefs);
        return HttpResponse.json({
          items: NOTIFICATION_TYPES.map((type) => ({ type, channels: prefs[type] })),
        });
      }),
    ),
  ];
};
