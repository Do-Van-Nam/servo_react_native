import { appError, err, ok, type AppError, type Result } from '@/core/types';

import {
  addDish,
  applyAction,
  canApply,
  cartCount,
  cartTotal,
  changeQty,
  countByStatus,
  createOrdersUseCases,
  groupByStatus,
  lateness,
  lineAmount,
  nextAction,
  qtyOf,
  toggleNote,
  toNewOrder,
  type Cart,
  type Order,
  type OrderAction,
  type OrderFilter,
  type OrdersRepository,
} from '..';

const NOW = Date.parse('2026-12-07T12:00:00.000Z');
const ago = (minutes: number) => new Date(NOW - minutes * 60_000).toISOString();

const order = (over: Partial<Order> = {}): Order => ({
  id: 'o1',
  number: '#1',
  tableId: 't1',
  tableName: 'B01',
  status: 'pending',
  waiterName: 'Lan',
  createdAt: ago(5),
  items: [],
  ...over,
});

const pho = { id: 'd1', nameVi: 'Phở', nameEn: 'Pho', price: 50_000 };
const tea = { id: 'd2', nameVi: 'Trà', nameEn: 'Tea', price: 20_000 };

describe('order transitions', () => {
  it('moves pending → cooking → ready → served', () => {
    let o = order();
    for (const action of ['accept', 'complete', 'serve'] as const) {
      expect(nextAction(o.status)).toBe(action);
      expect(canApply(o, action)).toBe(true);
      o = applyAction(o, action);
    }
    expect(o.status).toBe('served');
    expect(nextAction(o.status)).toBeNull();
  });

  it('refuses actions from the wrong status', () => {
    expect(canApply(order({ status: 'pending' }), 'complete')).toBe(false);
    expect(canApply(order({ status: 'ready' }), 'accept')).toBe(false);
    expect(canApply(order({ status: 'served' }), 'serve')).toBe(false);
  });
});

describe('lateness', () => {
  it('counts whole minutes and flags orders at or past the threshold', () => {
    expect(lateness(order({ createdAt: ago(14) }), 15, NOW)).toEqual({
      minutes: 14,
      late: false,
      overdue: false,
    });
    expect(lateness(order({ status: 'cooking', createdAt: ago(15) }), 15, NOW)).toEqual({
      minutes: 15,
      late: true,
      overdue: true,
    });
  });

  it('keeps ready orders red but without the TRỄ badge, and ignores served ones', () => {
    expect(lateness(order({ status: 'ready', createdAt: ago(30) }), 15, NOW)).toMatchObject({
      late: false,
      overdue: true,
    });
    expect(lateness(order({ status: 'served', createdAt: ago(30) }), 15, NOW)).toMatchObject({
      late: false,
      overdue: false,
    });
  });
});

describe('kitchen grouping', () => {
  it('groups active orders by status, oldest first, and drops served ones', () => {
    const list = [
      order({ id: 'a', status: 'pending', createdAt: ago(2) }),
      order({ id: 'b', status: 'pending', createdAt: ago(9) }),
      order({ id: 'c', status: 'cooking' }),
      order({ id: 'd', status: 'served' }),
    ];
    const groups = groupByStatus(list);
    expect(groups.pending.map((o) => o.id)).toEqual(['b', 'a']);
    expect(groups.cooking.map((o) => o.id)).toEqual(['c']);
    expect(groups.ready).toEqual([]);
    expect(countByStatus(list)).toEqual({ pending: 2, cooking: 1, ready: 0, served: 1 });
  });
});

describe('cart', () => {
  it('adds dishes, merging repeats into one line', () => {
    const cart = addDish(addDish(addDish([], pho), tea), pho);
    expect(cart.map((l) => [l.dishId, l.qty])).toEqual([
      ['d1', 2],
      ['d2', 1],
    ]);
    expect(qtyOf(cart, 'd1')).toBe(2);
    expect(qtyOf(cart, 'nope')).toBe(0);
    expect(cartCount(cart)).toBe(3);
    expect(cartTotal(cart)).toBe(120_000);
    expect(lineAmount(cart[0]!)).toBe(100_000);
  });

  it('removes a line when its quantity reaches 0', () => {
    const cart = changeQty(addDish([], pho), 'd1', -1);
    expect(cart).toEqual([]);
    expect(changeQty(addDish([], pho), 'd1', 2)[0]?.qty).toBe(3);
  });

  it('toggles kitchen notes per line', () => {
    let cart: Cart = addDish([], pho);
    cart = toggleNote(cart, 'd1', 'notSpicy');
    cart = toggleNote(cart, 'd1', 'lessIce');
    expect(cart[0]?.notes).toEqual(['notSpicy', 'lessIce']);
    cart = toggleNote(cart, 'd1', 'notSpicy');
    expect(cart[0]?.notes).toEqual(['lessIce']);
  });

  it('becomes the POST /orders body', () => {
    const cart = toggleNote(addDish([], pho), 'd1', 'extraVeg');
    expect(toNewOrder('t3', cart)).toEqual({
      tableId: 't3',
      items: [{ dishId: 'd1', qty: 1, notes: ['extraVeg'] }],
    });
  });
});

describe('use cases', () => {
  const repo = () => {
    const list = jest.fn((_filter: OrderFilter) => Promise.resolve(ok([order()])));
    const create = jest.fn((_body: ReturnType<typeof toNewOrder>) => Promise.resolve(ok(order())));
    const apply = jest.fn((_id: string, _action: OrderAction): Promise<Result<Order, AppError>> =>
      Promise.resolve(ok(order({ status: 'cooking' }))),
    );
    const getKitchenSettings = jest.fn(() => Promise.resolve(ok({ lateThresholdMinutes: 15 })));
    const repository: OrdersRepository = { list, create, apply, getKitchenSettings };
    return { repository, list, create, apply };
  };

  it('lists only active statuses', async () => {
    const { repository, list } = repo();
    await createOrdersUseCases(repository).listActive();
    expect(list).toHaveBeenCalledWith({ statuses: ['pending', 'cooking', 'ready'] });
  });

  it('refuses an empty cart without calling the API', async () => {
    const { repository, create } = repo();
    const res = await createOrdersUseCases(repository).placeOrder('t1', []);
    expect(res).toMatchObject({ ok: false, error: { kind: 'validation', code: 'EMPTY_ORDER' } });
    expect(create).not.toHaveBeenCalled();
  });

  it('sends the cart as a new order', async () => {
    const { repository, create } = repo();
    await createOrdersUseCases(repository).placeOrder('t1', addDish([], pho));
    expect(create).toHaveBeenCalledWith({
      tableId: 't1',
      items: [{ dishId: 'd1', qty: 1, notes: [] }],
    });
  });

  it('refuses an invalid transition locally', async () => {
    const { repository, apply } = repo();
    const res = await createOrdersUseCases(repository).apply(order({ status: 'ready' }), 'accept');
    expect(res).toMatchObject({
      ok: false,
      error: { kind: 'conflict', code: 'ORDER_INVALID_TRANSITION' },
    });
    expect(apply).not.toHaveBeenCalled();
  });

  it('applies a valid transition', async () => {
    const { repository, apply } = repo();
    const res = await createOrdersUseCases(repository).apply(order(), 'accept');
    expect(apply).toHaveBeenCalledWith('o1', 'accept');
    expect(res).toMatchObject({ ok: true, value: { status: 'cooking' } });
  });

  it('passes repository errors through', async () => {
    const { repository, apply } = repo();
    apply.mockResolvedValueOnce(err(appError('network', 'offline')));
    const res = await createOrdersUseCases(repository).apply(order(), 'accept');
    expect(res).toMatchObject({ ok: false, error: { kind: 'network' } });
  });
});
