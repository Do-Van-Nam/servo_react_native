/**
 * In-memory mock database seeded with the prototype's sample data. Rows use the shapes and
 * enums of the Servo API (servo-web `@servo/contracts`), so the handlers answer exactly what the
 * real backend does.
 */
export type ApiRole = 'WAITER' | 'CHEF' | 'MANAGER' | 'ADMIN';
export type ApiShift = 'MORNING' | 'AFTERNOON' | 'EVENING' | 'FULL_TIME';
export type ApiZone = 'INDOOR' | 'OUTDOOR' | 'VIP';
export type ApiTableStatus = 'FREE' | 'SERVING' | 'BILLING';
export type ApiOrderStatus = 'PENDING' | 'COOKING' | 'READY' | 'SERVED' | 'CANCELLED';
export type ApiPaymentMethod = 'CASH' | 'BANK_QR' | 'CARD' | 'EWALLET';
export type ApiNotificationType =
  | 'ORDER_CREATED'
  | 'ORDER_READY'
  | 'ORDER_LATE'
  | 'TABLE_CALL_STAFF'
  | 'TABLE_BILL_REQUESTED'
  | 'RESERVATION_CREATED'
  | 'ACCOUNT_SECURITY';
export type ApiChannel = 'IN_APP' | 'EMAIL' | 'PUSH';

export interface StaffRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: ApiRole;
  shift: ApiShift | null;
  pin: string;
  createdAt: string;
}
export interface TableRow {
  id: string;
  name: string;
  seats: number;
  zone: ApiZone;
  status: ApiTableStatus;
  qrToken: string;
}
export interface CategoryRow {
  id: string;
  slug: string;
  nameVi: string;
  nameEn: string;
  sortOrder: number;
}
export interface DishRow {
  id: string;
  categoryId: string;
  nameVi: string;
  nameEn: string;
  price: number;
  inStock: boolean;
  featured: boolean;
  imageUrl: string | null;
  updatedAt: string;
}
export interface OrderItemRow {
  id: string;
  dishId: string;
  nameVi: string;
  nameEn: string;
  unitPrice: number;
  qty: number;
  /** Preset keys shared with the web app (`not_spicy`…) or free text. */
  notes: string[];
}
export interface OrderRow {
  id: string;
  number: number;
  status: ApiOrderStatus;
  tableId: string;
  waiterId: string;
  paid: boolean;
  createdAt: string;
  acceptedAt: string | null;
  readyAt: string | null;
  servedAt: string | null;
  items: OrderItemRow[];
}
export interface BillLineRow {
  dishId: string;
  nameVi: string;
  nameEn: string;
  qty: number;
  unitPrice: number;
  total: number;
}
export interface PaymentRow {
  id: string;
  number: number;
  code: string;
  tableId: string | null;
  tableName: string | null;
  method: ApiPaymentMethod;
  lines: BillLineRow[];
  subtotal: number;
  vat: number;
  total: number;
  cashierName: string | null;
  createdAt: string;
}

export const NOTIFICATION_TYPES: readonly ApiNotificationType[] = [
  'ORDER_CREATED',
  'ORDER_READY',
  'ORDER_LATE',
  'TABLE_CALL_STAFF',
  'TABLE_BILL_REQUESTED',
  'RESERVATION_CREATED',
  'ACCOUNT_SECURITY',
];

/** Server defaults when a user has no stored override (servo-web notifications/domain). */
const PUSH_BY_DEFAULT = new Set<ApiNotificationType>([
  'ORDER_READY',
  'ORDER_LATE',
  'TABLE_CALL_STAFF',
  'TABLE_BILL_REQUESTED',
]);
const EMAIL_BY_DEFAULT = new Set<ApiNotificationType>(['ACCOUNT_SECURITY', 'RESERVATION_CREATED']);

export const defaultPrefs = (): Record<ApiNotificationType, Record<ApiChannel, boolean>> =>
  Object.fromEntries(
    NOTIFICATION_TYPES.map((type) => [
      type,
      { IN_APP: true, EMAIL: EMAIL_BY_DEFAULT.has(type), PUSH: PUSH_BY_DEFAULT.has(type) },
    ]),
  ) as Record<ApiNotificationType, Record<ApiChannel, boolean>>;

const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();
const SEED_TIME = minutesAgo(60 * 24 * 30);

let itemSeq = 0;
const item = (dish: DishRow, qty: number, notes: string[] = []): OrderItemRow => ({
  id: `oi${++itemSeq}`,
  dishId: dish.id,
  nameVi: dish.nameVi,
  nameEn: dish.nameEn,
  unitPrice: dish.price,
  qty,
  notes,
});

const seed = () => {
  const s = (
    id: string,
    name: string,
    email: string,
    role: ApiRole,
    phone: string,
    shift: ApiShift,
    pin: string,
  ): StaffRow => ({ id, name, email, role, phone, shift, pin, createdAt: SEED_TIME });
  const staff: StaffRow[] = [
    s('s1', 'Nguyễn Thị Linh', 'linh@servo.vn', 'WAITER', '0903118274', 'AFTERNOON', '1234'),
    s('s2', 'Trần Văn Khoa', 'khoa@servo.vn', 'WAITER', '0912445809', 'MORNING', '1111'),
    s('s3', 'Lê Minh Đức', 'duc@servo.vn', 'CHEF', '0987220134', 'AFTERNOON', '2345'),
    s('s4', 'Phạm Hoài An', 'an@servo.vn', 'CHEF', '0935771620', 'EVENING', '2222'),
    s('s5', 'Võ Thanh Hà', 'ha@servo.vn', 'MANAGER', '0977300512', 'FULL_TIME', '3456'),
  ];
  const t = (
    id: string,
    name: string,
    seats: number,
    zone: ApiZone,
    status: ApiTableStatus,
  ): TableRow => ({ id, name, seats, zone, status, qrToken: `qr-${id}` });
  const tables: TableRow[] = [
    t('t1', 'B01', 2, 'INDOOR', 'FREE'),
    t('t2', 'B02', 4, 'INDOOR', 'SERVING'),
    t('t3', 'B03', 4, 'INDOOR', 'BILLING'),
    t('t4', 'B04', 6, 'INDOOR', 'FREE'),
    t('t5', 'B05', 2, 'INDOOR', 'SERVING'),
    t('t6', 'B06', 8, 'INDOOR', 'FREE'),
    t('t7', 'T01', 4, 'OUTDOOR', 'SERVING'),
    t('t8', 'T02', 4, 'OUTDOOR', 'FREE'),
    t('t9', 'T03', 6, 'OUTDOOR', 'BILLING'),
  ];
  const categories: CategoryRow[] = [
    { id: 'starters', slug: 'starters', nameVi: 'Khai vị', nameEn: 'Starters', sortOrder: 1 },
    { id: 'mains', slug: 'mains', nameVi: 'Món chính', nameEn: 'Mains', sortOrder: 2 },
    {
      id: 'hotpot-grill',
      slug: 'hotpot-grill',
      nameVi: 'Lẩu & Nướng',
      nameEn: 'Hotpot & Grill',
      sortOrder: 3,
    },
    { id: 'drinks', slug: 'drinks', nameVi: 'Đồ uống', nameEn: 'Drinks', sortOrder: 4 },
    { id: 'desserts', slug: 'desserts', nameVi: 'Tráng miệng', nameEn: 'Desserts', sortOrder: 5 },
  ];
  const d = (
    id: string,
    nameVi: string,
    nameEn: string,
    price: number,
    categoryId: string,
    inStock = true,
  ): DishRow => ({
    id,
    categoryId,
    nameVi,
    nameEn,
    price,
    inStock,
    featured: false,
    imageUrl: null,
    updatedAt: SEED_TIME,
  });
  const dishes: DishRow[] = [
    d('d101', 'Nem cuốn tôm thịt', 'Fresh spring rolls', 65000, 'starters'),
    d('d102', 'Chả giò hải sản', 'Seafood spring rolls', 78000, 'starters'),
    d('d103', 'Gỏi ngó sen tôm', 'Lotus stem salad', 95000, 'starters', false),
    d('d201', 'Bò lúc lắc', 'Shaking beef', 185000, 'mains'),
    d('d202', 'Cá kho tộ', 'Clay pot fish', 155000, 'mains'),
    d('d203', 'Cơm chiên cá mặn', 'Salted fish fried rice', 120000, 'mains'),
    d('d204', 'Gà nướng lá chanh', 'Lime leaf grilled chicken', 210000, 'mains'),
    d('d205', 'Canh chua cá bớp', 'Sour fish soup', 165000, 'mains', false),
    d('d301', 'Lẩu thái hải sản', 'Thai seafood hotpot', 350000, 'hotpot-grill'),
    d('d302', 'Sườn nướng mật ong', 'Honey grilled ribs', 245000, 'hotpot-grill'),
    d('d401', 'Trà đào cam sả', 'Peach lemongrass tea', 45000, 'drinks'),
    d('d402', 'Nước mía tắc', 'Sugarcane kumquat', 35000, 'drinks'),
    d('d403', 'Bia Saigon', 'Saigon beer', 28000, 'drinks'),
    d('d501', 'Chè khúc bạch', 'Panna cotta sweet soup', 45000, 'desserts'),
    d('d502', 'Kem dừa', 'Coconut ice cream', 55000, 'desserts'),
  ];
  const byId = (id: string) => dishes.find((x) => x.id === id) as DishRow;
  const o = (
    number: number,
    tableId: string,
    status: ApiOrderStatus,
    waiterId: string,
    ageMinutes: number,
    items: OrderItemRow[],
  ): OrderRow => ({
    id: `o${number}`,
    number,
    status,
    tableId,
    waiterId,
    paid: false,
    createdAt: minutesAgo(ageMinutes),
    acceptedAt: status === 'PENDING' ? null : minutesAgo(ageMinutes - 1),
    readyAt: status === 'READY' || status === 'SERVED' ? minutesAgo(1) : null,
    servedAt: status === 'SERVED' ? minutesAgo(1) : null,
    items,
  });
  itemSeq = 0;
  const orders: OrderRow[] = [
    o(1042, 't2', 'COOKING', 's1', 14, [
      item(byId('d201'), 2, ['not_spicy']),
      item(byId('d203'), 1),
    ]),
    o(1043, 't5', 'PENDING', 's2', 4, [
      item(byId('d301'), 1, ['extra_veggies']),
      item(byId('d403'), 4, ['less_ice']),
    ]),
    o(1044, 't7', 'READY', 's1', 21, [item(byId('d302'), 2)]),
    o(1045, 't3', 'SERVED', 's2', 38, [
      item(byId('d204'), 1),
      item(byId('d401'), 3, ['less_ice']),
      item(byId('d501'), 2),
    ]),
    o(1046, 't9', 'SERVED', 's1', 52, [item(byId('d202'), 2), item(byId('d101'), 2)]),
  ];
  return {
    staff,
    tables,
    categories,
    dishes,
    orders,
    payments: [] as PaymentRow[],
    devices: new Map<string, { platform: string; staffId: string }>(),
    /** Stored preference matrices per user (absent = server defaults). */
    notificationPrefs: new Map<string, Record<ApiNotificationType, Record<ApiChannel, boolean>>>(),
    seq: 1046,
    paymentSeq: 7441,
    revenueToday: 18_420_000,
    revenueYesterday: 16_450_000,
    ordersToday: 42,
    lateThresholdMinutes: 15,
    failedPins: new Map<string, { count: number; lockedUntil: number }>(),
  };
};

export type Db = ReturnType<typeof seed>;

export let db: Db = seed();

/** Restores the seed data (tests, "reset demo" in dev). */
export const resetDb = (): void => {
  db = seed();
};

export const nextId = (prefix: string): string =>
  `${prefix}${Date.now().toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`;
