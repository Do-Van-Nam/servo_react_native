import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { appStorage, STORAGE_KEYS, toZustandStorage } from '@/core/storage';

import {
  addDish,
  changeQty,
  toggleNote,
  type Cart,
  type CartDish,
  type NoteCode,
} from '../../domain';

interface CartState {
  /** One cart per table, so switching tables never mixes orders. */
  carts: Record<string, Cart>;
  /** Table the waiter ordered for last: reopened when the order tab is opened without one (G5). */
  lastTableId: string | null;
}

const initialState: CartState = { carts: {}, lastTableId: null };

const EMPTY_CART: Cart = [];

/** Waiter carts, persisted in MMKV (user-scoped key, wiped on sign-out with the in-memory state). */
export const useCartStore = create<CartState>()(
  persist(() => initialState, {
    name: STORAGE_KEYS.cart,
    storage: createJSONStorage(() => toZustandStorage(appStorage)),
    version: 1,
  }),
);

const updateCart = (tableId: string, fn: (cart: Cart) => Cart) =>
  useCartStore.setState((s) => {
    const next = fn(s.carts[tableId] ?? EMPTY_CART);
    const carts = { ...s.carts };
    if (next.length === 0) delete carts[tableId];
    else carts[tableId] = next;
    return { carts };
  });

export const cartActions = {
  add: (tableId: string, dish: CartDish) => updateCart(tableId, (c) => addDish(c, dish)),
  changeQty: (tableId: string, dishId: string, delta: number) =>
    updateCart(tableId, (c) => changeQty(c, dishId, delta)),
  toggleNote: (tableId: string, dishId: string, note: NoteCode) =>
    updateCart(tableId, (c) => toggleNote(c, dishId, note)),
  clear: (tableId: string) => updateCart(tableId, () => EMPTY_CART),
  setLastTable: (tableId: string) => useCartStore.setState({ lastTableId: tableId }),
  reset: () => useCartStore.setState(initialState),
};

export const useCart = (tableId: string | undefined): Cart =>
  useCartStore((s) => (tableId ? (s.carts[tableId] ?? EMPTY_CART) : EMPTY_CART));

export const useLastTableId = () => useCartStore((s) => s.lastTableId);
