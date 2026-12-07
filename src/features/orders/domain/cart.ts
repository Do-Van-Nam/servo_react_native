import type { NoteCode } from './order';

/** One dish in the waiter's cart (local until "Gửi bếp"). */
export interface CartLine {
  readonly dishId: string;
  readonly nameVi: string;
  readonly nameEn: string;
  /** VND per unit, as shown when the dish was added. */
  readonly price: number;
  readonly qty: number;
  readonly notes: readonly NoteCode[];
}

export type Cart = readonly CartLine[];

export type CartDish = Pick<CartLine, 'nameVi' | 'nameEn' | 'price'> & { readonly id: string };

/** ＋ on a dish card: a new line with qty 1, or one more of an existing line. */
export const addDish = (cart: Cart, dish: CartDish): Cart =>
  cart.some((l) => l.dishId === dish.id)
    ? cart.map((l) => (l.dishId === dish.id ? { ...l, qty: l.qty + 1 } : l))
    : [
        ...cart,
        {
          dishId: dish.id,
          nameVi: dish.nameVi,
          nameEn: dish.nameEn,
          price: dish.price,
          qty: 1,
          notes: [],
        },
      ];

/** −/＋ in the cart sheet; a line that reaches 0 is removed. */
export const changeQty = (cart: Cart, dishId: string, delta: number): Cart =>
  cart
    .map((l) => (l.dishId === dishId ? { ...l, qty: l.qty + delta } : l))
    .filter((l) => l.qty > 0);

export const toggleNote = (cart: Cart, dishId: string, note: NoteCode): Cart =>
  cart.map((l) =>
    l.dishId === dishId
      ? {
          ...l,
          notes: l.notes.includes(note) ? l.notes.filter((n) => n !== note) : [...l.notes, note],
        }
      : l,
  );

export const qtyOf = (cart: Cart, dishId: string): number =>
  cart.find((l) => l.dishId === dishId)?.qty ?? 0;

export const lineAmount = (line: Pick<CartLine, 'price' | 'qty'>): number => line.price * line.qty;

/** Number of portions (the cart bar's count). */
export const cartCount = (cart: Cart): number => cart.reduce((sum, l) => sum + l.qty, 0);

export const cartTotal = (cart: Cart): number => cart.reduce((sum, l) => sum + lineAmount(l), 0);

/** Body of `POST /orders`. */
export interface NewOrder {
  readonly tableId: string;
  readonly items: readonly { dishId: string; qty: number; notes: readonly NoteCode[] }[];
}

export const toNewOrder = (tableId: string, cart: Cart): NewOrder => ({
  tableId,
  items: cart.map((l) => ({ dishId: l.dishId, qty: l.qty, notes: l.notes })),
});
