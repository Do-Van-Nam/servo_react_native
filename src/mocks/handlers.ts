import { delay, http, HttpResponse, type JsonBodyType, type PathParams } from 'msw';

import {
  db,
  nextId,
  SHIFT_HOURS,
  type DishRow,
  type NoteCode,
  type OrderRow,
  type PaymentMethod,
  type StaffRow,
  type TableRow,
} from './db';

/**
 * MSW handlers for every endpoint of the Servo API. Behaviour follows the prototype
 * (design/…/Servo.dc.html) plus the assumptions in docs/DESIGN_ANALYSIS.md §6.
 */

const ACCESS_TTL_MS = 15 * 60_000;
const VAT_RATE = 0.08;
const MAX_PIN_ATTEMPTS = 5;
const LOCK_MS = 30_000;

export interface MockOptions {
  baseUrl: string;
  /** Simulated latency (ms). 0 in tests. */
  latencyMs: number;
}

type Json = Record<string, unknown>;

const error = (status: number, code: string, message: string, extra: Json = {}) =>
  HttpResponse.json({ code, message, ...extra }, { status });

const issueTokens = (staffId: string) => ({
  accessToken: `acc.${staffId}.${Date.now() + ACCESS_TTL_MS}`,
  refreshToken: `ref.${staffId}.${nextId('')}`,
});

const userDto = (s: StaffRow) => ({
  id: s.id,
  name: s.name,
  role: s.role,
  shift: s.shift,
  shiftHours: SHIFT_HOURS[s.shift],
});

/** Resolves the caller from the bearer token, or null (→ 401). */
const caller = (request: Request): StaffRow | null => {
  const auth = request.headers.get('Authorization') ?? '';
  const [kind, staffId, exp] = auth.replace('Bearer ', '').split('.');
  if (kind !== 'acc' || !staffId || Number(exp) < Date.now()) return null;
  return db.staff.find((s) => s.id === staffId) ?? null;
};

const unauthorized = () => error(401, 'TOKEN_EXPIRED', 'Access token missing or expired');

const tableDto = (t: TableRow) => ({
  ...t,
  openOrders: db.orders.filter((o) => o.tableId === t.id).length,
});

const orderDto = (o: OrderRow) => {
  const table = db.tables.find((t) => t.id === o.tableId);
  const waiter = db.staff.find((s) => s.id === o.waiterId);
  return {
    ...o,
    tableName: table?.name ?? '—',
    waiterName: waiter ? (waiter.name.split(' ').pop() ?? waiter.name) : '—',
  };
};

const billFor = (tableId: string) => {
  const table = db.tables.find((t) => t.id === tableId);
  const lines = db.orders
    .filter((o) => o.tableId === tableId)
    .flatMap((o) => o.items)
    .map((it) => ({ ...it, amount: it.price * it.qty }));
  const subtotal = lines.reduce((a, l) => a + l.amount, 0);
  const vat = Math.round(subtotal * VAT_RATE);
  return {
    tableId,
    tableName: table?.name ?? '—',
    lines,
    subtotal,
    vatRate: VAT_RATE,
    vat,
    total: subtotal + vat,
  };
};

const paginate = <T>(items: T[], url: URL) => {
  const page = Math.max(1, Number(url.searchParams.get('page') ?? 1));
  const limit = Math.max(1, Math.min(100, Number(url.searchParams.get('limit') ?? 20)));
  return { items: items.slice((page - 1) * limit, page * limit), page, limit, total: items.length };
};

const readJson = async <T>(request: Request): Promise<T> => (await request.json()) as T;

export const createHandlers = ({ baseUrl, latencyMs }: MockOptions) => {
  const u = (path: string) => `${baseUrl}${path}`;
  const wait = () => (latencyMs > 0 ? delay(latencyMs) : Promise.resolve());

  /** Wraps an authenticated handler. */
  const authed =
    <P extends Record<string, string>>(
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
      if (!me) return unauthorized();
      // Route params are plain strings for every route declared in this file.
      return fn({ request, params: params as P, me, url: new URL(request.url) });
    };

  const managerOnly = (me: StaffRow) =>
    me.role === 'manager' ? null : error(403, 'FORBIDDEN', 'Manager role required');

  return [
    // ---------------------------------------------------------------- auth
    http.post(u('/auth/pin-login'), async ({ request }) => {
      await wait();
      const { role, pin } = await readJson<{ role: string; pin: string }>(request);
      const lock = db.failedPins.get(role) ?? { count: 0, lockedUntil: 0 };
      if (lock.lockedUntil > Date.now()) {
        return error(429, 'PIN_LOCKED', 'Too many attempts', {
          retryAfterSeconds: Math.ceil((lock.lockedUntil - Date.now()) / 1000),
        });
      }
      const staff = db.staff.find((s) => s.role === role && s.pin === pin);
      if (!staff) {
        const count = lock.count + 1;
        db.failedPins.set(role, {
          count: count >= MAX_PIN_ATTEMPTS ? 0 : count,
          lockedUntil: count >= MAX_PIN_ATTEMPTS ? Date.now() + LOCK_MS : 0,
        });
        return error(401, 'PIN_INVALID', 'Incorrect PIN');
      }
      db.failedPins.delete(role);
      return HttpResponse.json({ ...issueTokens(staff.id), user: userDto(staff) });
    }),
    http.post(u('/auth/refresh'), async ({ request }) => {
      await wait();
      const { refreshToken } = await readJson<{ refreshToken: string }>(request);
      const [kind, staffId] = refreshToken.split('.');
      const staff = kind === 'ref' ? db.staff.find((s) => s.id === staffId) : undefined;
      if (!staff) return error(401, 'REFRESH_INVALID', 'Refresh token rejected');
      return HttpResponse.json(issueTokens(staff.id));
    }),
    http.post(
      u('/auth/logout'),
      authed(() => HttpResponse.json({ ok: true })),
    ),
    http.get(
      u('/me'),
      authed(({ me }) => HttpResponse.json(userDto(me))),
    ),

    // ---------------------------------------------------------------- tables
    http.get(
      u('/tables'),
      authed(() => HttpResponse.json({ items: db.tables.map(tableDto) })),
    ),
    http.post(
      u('/tables'),
      authed(async ({ request, me }) => {
        const denied = managerOnly(me);
        if (denied) return denied;
        const body = await readJson<Omit<TableRow, 'id' | 'status'>>(request);
        if (db.tables.some((t) => t.name.toLowerCase() === body.name.toLowerCase())) {
          return error(409, 'TABLE_EXISTS', 'Table name already used', {
            fieldErrors: { name: 'duplicate' },
          });
        }
        const row: TableRow = { ...body, id: nextId('t'), status: 'free' };
        db.tables.push(row);
        return HttpResponse.json(tableDto(row), { status: 201 });
      }),
    ),
    http.patch(
      u('/tables/:id'),
      authed<{ id: string }>(async ({ request, params, me }) => {
        const denied = managerOnly(me);
        if (denied) return denied;
        const row = db.tables.find((t) => t.id === params.id);
        if (!row) return error(404, 'NOT_FOUND', 'Table not found');
        const body = await readJson<Partial<TableRow>>(request);
        if (
          body.name &&
          db.tables.some(
            (t) => t.id !== row.id && t.name.toLowerCase() === body.name?.toLowerCase(),
          )
        ) {
          return error(409, 'TABLE_EXISTS', 'Table name already used', {
            fieldErrors: { name: 'duplicate' },
          });
        }
        Object.assign(row, {
          name: body.name ?? row.name,
          seats: body.seats ?? row.seats,
          zone: body.zone ?? row.zone,
        });
        return HttpResponse.json(tableDto(row));
      }),
    ),
    http.delete(
      u('/tables/:id'),
      authed<{ id: string }>(({ params, me }) => {
        const denied = managerOnly(me);
        if (denied) return denied;
        const row = db.tables.find((t) => t.id === params.id);
        if (!row) return error(404, 'NOT_FOUND', 'Table not found');
        if (row.status !== 'free') return error(409, 'TABLE_BUSY', 'Table is in service');
        db.tables = db.tables.filter((t) => t.id !== row.id);
        return new HttpResponse(null, { status: 204 });
      }),
    ),
    http.post(
      u('/tables/:id/request-bill'),
      authed<{ id: string }>(({ params }) => {
        const row = db.tables.find((t) => t.id === params.id);
        if (!row) return error(404, 'NOT_FOUND', 'Table not found');
        if (row.status === 'free') return error(409, 'TABLE_FREE', 'Table has no orders');
        row.status = 'billing';
        return HttpResponse.json(tableDto(row));
      }),
    ),
    http.get(
      u('/tables/:id/bill'),
      authed<{ id: string }>(({ params }) => {
        if (!db.tables.some((t) => t.id === params.id))
          return error(404, 'NOT_FOUND', 'Table not found');
        return HttpResponse.json(billFor(params.id));
      }),
    ),

    // ---------------------------------------------------------------- menu
    http.get(
      u('/categories'),
      authed(() =>
        HttpResponse.json({ items: [...db.categories].sort((a, b) => a.sortOrder - b.sortOrder) }),
      ),
    ),
    http.get(
      u('/dishes'),
      authed(({ url }) => {
        const categoryId = url.searchParams.get('categoryId');
        const inStock = url.searchParams.get('inStock');
        const list = db.dishes.filter(
          (d) =>
            (!categoryId || d.categoryId === categoryId) &&
            (inStock === null || d.inStock === (inStock === 'true')),
        );
        return HttpResponse.json(paginate(list, url));
      }),
    ),
    http.get(
      u('/dishes/:id'),
      authed<{ id: string }>(({ params }) => {
        const row = db.dishes.find((d) => d.id === params.id);
        return row ? HttpResponse.json(row) : error(404, 'NOT_FOUND', 'Dish not found');
      }),
    ),
    http.post(
      u('/dishes'),
      authed(async ({ request, me }) => {
        const denied = managerOnly(me);
        if (denied) return denied;
        const body = await readJson<Omit<DishRow, 'id' | 'imageUrl'>>(request);
        const row: DishRow = { ...body, id: nextId('d'), imageUrl: null };
        db.dishes.push(row);
        return HttpResponse.json(row, { status: 201 });
      }),
    ),
    http.patch(
      u('/dishes/:id'),
      authed<{ id: string }>(async ({ request, params, me }) => {
        const denied = managerOnly(me);
        if (denied) return denied;
        const row = db.dishes.find((d) => d.id === params.id);
        if (!row) return error(404, 'NOT_FOUND', 'Dish not found');
        Object.assign(row, await readJson<Partial<DishRow>>(request), { id: row.id });
        return HttpResponse.json(row);
      }),
    ),
    http.patch(
      u('/dishes/:id/stock'),
      authed<{ id: string }>(async ({ request, params, me }) => {
        const denied = managerOnly(me);
        if (denied) return denied;
        const row = db.dishes.find((d) => d.id === params.id);
        if (!row) return error(404, 'NOT_FOUND', 'Dish not found');
        row.inStock = (await readJson<{ inStock: boolean }>(request)).inStock;
        return HttpResponse.json(row);
      }),
    ),
    http.delete(
      u('/dishes/:id'),
      authed<{ id: string }>(({ params, me }) => {
        const denied = managerOnly(me);
        if (denied) return denied;
        if (!db.dishes.some((d) => d.id === params.id))
          return error(404, 'NOT_FOUND', 'Dish not found');
        db.dishes = db.dishes.filter((d) => d.id !== params.id);
        return new HttpResponse(null, { status: 204 });
      }),
    ),

    // ---------------------------------------------------------------- orders
    http.get(
      u('/orders'),
      authed(({ url }) => {
        const statuses = url.searchParams.get('status')?.split(',').filter(Boolean);
        const tableId = url.searchParams.get('tableId');
        const list = db.orders
          .filter(
            (o) =>
              (!statuses?.length || statuses.includes(o.status)) &&
              (!tableId || o.tableId === tableId),
          )
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          .map(orderDto);
        return HttpResponse.json({ items: list });
      }),
    ),
    http.post(
      u('/orders'),
      authed(async ({ request, me }) => {
        const body = await readJson<{
          tableId: string;
          items: { dishId: string; qty: number; notes: NoteCode[] }[];
        }>(request);
        const table = db.tables.find((t) => t.id === body.tableId);
        if (!table) return error(404, 'NOT_FOUND', 'Table not found');
        if (!body.items?.length) return error(422, 'EMPTY_ORDER', 'Order has no items');
        const items = [];
        for (const line of body.items) {
          const dish = db.dishes.find((d) => d.id === line.dishId);
          if (!dish) return error(404, 'NOT_FOUND', `Dish ${line.dishId} not found`);
          if (!dish.inStock)
            return error(409, 'OUT_OF_STOCK', `${dish.nameVi} is out of stock`, {
              dishId: dish.id,
            });
          items.push({
            dishId: dish.id,
            nameVi: dish.nameVi,
            nameEn: dish.nameEn,
            qty: line.qty,
            notes: line.notes ?? [],
            price: dish.price,
          });
        }
        db.seq += 1;
        const order: OrderRow = {
          id: `o${db.seq}`,
          number: `#${db.seq}`,
          tableId: table.id,
          status: 'pending',
          waiterId: me.id,
          createdAt: new Date().toISOString(),
          items,
        };
        db.orders.unshift(order);
        if (table.status === 'free') table.status = 'serving';
        return HttpResponse.json(orderDto(order), { status: 201 });
      }),
    ),
    ...(
      [
        ['accept', 'pending', 'cooking'],
        ['complete', 'cooking', 'ready'],
        ['serve', 'ready', 'served'],
      ] as const
    ).map(([action, from, to]) =>
      http.post(
        u(`/orders/:id/${action}`),
        authed<{ id: string }>(({ params }) => {
          const order = db.orders.find((o) => o.id === params.id);
          if (!order) return error(404, 'NOT_FOUND', 'Order not found');
          if (order.status !== from)
            return error(409, 'INVALID_TRANSITION', `Order is ${order.status}`);
          order.status = to;
          return HttpResponse.json(orderDto(order));
        }),
      ),
    ),
    http.get(
      u('/settings/kitchen'),
      authed(() => HttpResponse.json({ lateThresholdMinutes: db.lateThresholdMinutes })),
    ),

    // ---------------------------------------------------------------- billing
    http.post(
      u('/payments'),
      authed(async ({ request }) => {
        const { tableId, method } = await readJson<{ tableId: string; method: PaymentMethod }>(
          request,
        );
        const table = db.tables.find((t) => t.id === tableId);
        if (!table) return error(404, 'NOT_FOUND', 'Table not found');
        const bill = billFor(tableId);
        if (!bill.lines.length) return error(409, 'EMPTY_BILL', 'Nothing to pay');
        const payment = {
          id: nextId('p'),
          invoiceNo: `HD${7400 + db.orderCount}`,
          tableId,
          tableName: table.name,
          method,
          total: bill.total,
          paidAt: new Date().toISOString(),
        };
        db.payments.push(payment);
        db.revenue += bill.total;
        db.orderCount += 1;
        table.status = 'free';
        db.orders = db.orders.filter((o) => o.tableId !== tableId);
        return HttpResponse.json(payment, { status: 201 });
      }),
    ),
    http.get(
      u('/payments/:id'),
      authed<{ id: string }>(({ params }) => {
        const p = db.payments.find((x) => x.id === params.id);
        return p ? HttpResponse.json(p) : error(404, 'NOT_FOUND', 'Payment not found');
      }),
    ),
    http.post(
      u('/payments/:id/print'),
      authed(() => HttpResponse.json({ ok: true })),
    ),
    http.post(
      u('/payments/:id/send'),
      authed(() => HttpResponse.json({ ok: true })),
    ),

    // ---------------------------------------------------------------- staff
    http.get(
      u('/staff'),
      authed(
        ({ url, me }) =>
          managerOnly(me) ??
          HttpResponse.json(
            paginate(
              db.staff.map(({ pin: _pin, ...s }) => s),
              url,
            ),
          ),
      ),
    ),
    http.post(
      u('/staff'),
      authed(async ({ request, me }) => {
        const denied = managerOnly(me);
        if (denied) return denied;
        const body = await readJson<Omit<StaffRow, 'id'>>(request);
        const row: StaffRow = { ...body, pin: body.pin || '0000', id: nextId('s') };
        db.staff.push(row);
        const { pin: _pin, ...dto } = row;
        return HttpResponse.json(dto, { status: 201 });
      }),
    ),
    http.get(
      u('/staff/:id'),
      authed<{ id: string }>(({ params, me }) => {
        const denied = managerOnly(me);
        if (denied) return denied;
        const row = db.staff.find((s) => s.id === params.id);
        if (!row) return error(404, 'NOT_FOUND', 'Staff not found');
        const { pin: _pin, ...dto } = row;
        return HttpResponse.json(dto);
      }),
    ),
    http.patch(
      u('/staff/:id'),
      authed<{ id: string }>(async ({ request, params, me }) => {
        const denied = managerOnly(me);
        if (denied) return denied;
        const row = db.staff.find((s) => s.id === params.id);
        if (!row) return error(404, 'NOT_FOUND', 'Staff not found');
        const body = await readJson<Partial<StaffRow>>(request);
        Object.assign(row, body, { id: row.id, pin: body.pin || row.pin });
        const { pin: _pin, ...dto } = row;
        return HttpResponse.json(dto);
      }),
    ),
    http.delete(
      u('/staff/:id'),
      authed<{ id: string }>(({ params, me }) => {
        const denied = managerOnly(me);
        if (denied) return denied;
        if (params.id === me.id) return error(409, 'SELF_DELETE', 'Cannot delete yourself');
        db.staff = db.staff.filter((s) => s.id !== params.id);
        return new HttpResponse(null, { status: 204 });
      }),
    ),

    // ---------------------------------------------------------------- dashboard
    http.get(
      u('/dashboard/summary'),
      authed(({ me }) => {
        const denied = managerOnly(me);
        if (denied) return denied;
        const count = (s: TableRow['status']) => db.tables.filter((t) => t.status === s).length;
        const inKitchen = db.orders.filter(
          (o) => o.status === 'pending' || o.status === 'cooking',
        ).length;
        return HttpResponse.json({
          revenueToday: db.revenue,
          revenueDeltaPct: 12,
          orderCount: db.orderCount,
          avgPerOrder: Math.round(db.revenue / Math.max(db.orderCount, 1)),
          tablesTotal: db.tables.length,
          tablesFree: count('free'),
          tablesServing: count('serving'),
          tablesBilling: count('billing'),
          ticketsInKitchen: inKitchen,
          readyCount: db.orders.filter((o) => o.status === 'ready').length,
        });
      }),
    ),
    http.get(
      u('/dashboard/revenue-by-hour'),
      authed(({ me }) => {
        const raw = [18, 26, 42, 58, 96, 74, 52, 88];
        return (
          managerOnly(me) ??
          HttpResponse.json({ items: raw.map((v, i) => ({ hour: 11 + i, amount: v * 50_000 })) })
        );
      }),
    ),
    http.get(
      u('/dashboard/top-dishes'),
      authed(({ me }) => {
        const top = [
          ['d201', 24],
          ['d301', 18],
          ['d302', 15],
          ['d401', 41],
        ] as const;
        const items = top.map(([id, sold], i) => {
          const dish = db.dishes.find((d) => d.id === id);
          return { rank: i + 1, nameVi: dish?.nameVi ?? id, nameEn: dish?.nameEn ?? id, sold };
        });
        return managerOnly(me) ?? HttpResponse.json({ items });
      }),
    ),

    // ---------------------------------------------------------------- notifications
    http.post(
      u('/devices'),
      authed(async ({ request, me }) => {
        const body = await readJson<{ token: string; platform: string }>(request);
        db.devices.set(body.token, { platform: body.platform, staffId: me.id });
        return HttpResponse.json({ ok: true }, { status: 201 });
      }),
    ),
    http.delete(
      u('/devices/:token'),
      authed<{ token: string }>(({ params }) => {
        db.devices.delete(decodeURIComponent(params.token));
        return new HttpResponse(null, { status: 204 });
      }),
    ),
    http.get(
      u('/me/notification-prefs'),
      authed(({ me }) =>
        HttpResponse.json(
          db.notificationPrefs.get(me.id) ?? {
            orderReady: true,
            orderCreated: true,
            orderLate: true,
            payment: me.role === 'manager',
          },
        ),
      ),
    ),
    http.put(
      u('/me/notification-prefs'),
      authed(async ({ request, me }) => {
        const prefs = await readJson<
          JsonBodyType & {
            orderReady: boolean;
            orderCreated: boolean;
            orderLate: boolean;
            payment: boolean;
          }
        >(request);
        db.notificationPrefs.set(me.id, prefs);
        return HttpResponse.json(prefs);
      }),
    ),
  ];
};
