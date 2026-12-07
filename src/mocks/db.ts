/**
 * In-memory mock database seeded with the prototype's sample data.
 * Shapes mirror the API contract (camelCase JSON) documented in docs/DESIGN_ANALYSIS.md §5.
 */
export type Role = 'waiter' | 'chef' | 'manager';
export type Shift = 'morning' | 'afternoon' | 'evening' | 'fullTime';
export type Zone = 'indoor' | 'outdoor' | 'vip';
export type TableStatus = 'free' | 'serving' | 'billing';
export type OrderStatus = 'pending' | 'cooking' | 'ready' | 'served';
export type NoteCode = 'notSpicy' | 'lessIce' | 'noOnion' | 'extraVeg' | 'serveFirst';
export type PaymentMethod = 'cash' | 'transfer' | 'card' | 'ewallet';

export interface StaffRow {
  id: string;
  name: string;
  phone: string;
  role: Role;
  shift: Shift;
  pin: string;
}
export interface TableRow {
  id: string;
  name: string;
  seats: number;
  zone: Zone;
  status: TableStatus;
}
export interface CategoryRow {
  id: string;
  nameVi: string;
  nameEn: string;
  sortOrder: number;
}
export interface DishRow {
  id: string;
  nameVi: string;
  nameEn: string;
  price: number;
  categoryId: string;
  inStock: boolean;
  imageUrl: string | null;
}
export interface OrderItemRow {
  dishId: string;
  nameVi: string;
  nameEn: string;
  qty: number;
  notes: NoteCode[];
  price: number;
}
export interface OrderRow {
  id: string;
  number: string;
  tableId: string;
  status: OrderStatus;
  waiterId: string;
  createdAt: string;
  items: OrderItemRow[];
}
export interface PaymentRow {
  id: string;
  invoiceNo: string;
  tableId: string;
  tableName: string;
  method: PaymentMethod;
  total: number;
  paidAt: string;
}
export interface NotificationPrefsRow {
  orderReady: boolean;
  orderCreated: boolean;
  orderLate: boolean;
  payment: boolean;
}

export const SHIFT_HOURS: Record<Shift, string> = {
  morning: '06:00–14:00',
  afternoon: '14:00–22:00',
  evening: '17:00–23:00',
  fullTime: '08:00–22:00',
};

const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();

const item = (dish: DishRow, qty: number, notes: NoteCode[] = []): OrderItemRow => ({
  dishId: dish.id,
  nameVi: dish.nameVi,
  nameEn: dish.nameEn,
  qty,
  notes,
  price: dish.price,
});

const seed = () => {
  const staff: StaffRow[] = [
    {
      id: 's1',
      name: 'Nguyễn Thị Linh',
      role: 'waiter',
      phone: '0903118274',
      shift: 'afternoon',
      pin: '1234',
    },
    {
      id: 's2',
      name: 'Trần Văn Khoa',
      role: 'waiter',
      phone: '0912445809',
      shift: 'morning',
      pin: '1111',
    },
    {
      id: 's3',
      name: 'Lê Minh Đức',
      role: 'chef',
      phone: '0987220134',
      shift: 'afternoon',
      pin: '2345',
    },
    {
      id: 's4',
      name: 'Phạm Hoài An',
      role: 'chef',
      phone: '0935771620',
      shift: 'evening',
      pin: '2222',
    },
    {
      id: 's5',
      name: 'Võ Thanh Hà',
      role: 'manager',
      phone: '0977300512',
      shift: 'fullTime',
      pin: '3456',
    },
  ];
  const tables: TableRow[] = [
    { id: 't1', name: 'B01', seats: 2, zone: 'indoor', status: 'free' },
    { id: 't2', name: 'B02', seats: 4, zone: 'indoor', status: 'serving' },
    { id: 't3', name: 'B03', seats: 4, zone: 'indoor', status: 'billing' },
    { id: 't4', name: 'B04', seats: 6, zone: 'indoor', status: 'free' },
    { id: 't5', name: 'B05', seats: 2, zone: 'indoor', status: 'serving' },
    { id: 't6', name: 'B06', seats: 8, zone: 'indoor', status: 'free' },
    { id: 't7', name: 'T01', seats: 4, zone: 'outdoor', status: 'serving' },
    { id: 't8', name: 'T02', seats: 4, zone: 'outdoor', status: 'free' },
    { id: 't9', name: 'T03', seats: 6, zone: 'outdoor', status: 'billing' },
  ];
  const categories: CategoryRow[] = [
    { id: 'starters', nameVi: 'Khai vị', nameEn: 'Starters', sortOrder: 1 },
    { id: 'mains', nameVi: 'Món chính', nameEn: 'Mains', sortOrder: 2 },
    { id: 'hotpot-grill', nameVi: 'Lẩu & Nướng', nameEn: 'Hotpot & Grill', sortOrder: 3 },
    { id: 'drinks', nameVi: 'Đồ uống', nameEn: 'Drinks', sortOrder: 4 },
    { id: 'desserts', nameVi: 'Tráng miệng', nameEn: 'Desserts', sortOrder: 5 },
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
    nameVi,
    nameEn,
    price,
    categoryId,
    inStock,
    imageUrl: null,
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
  const orders: OrderRow[] = [
    {
      id: 'o1042',
      number: '#1042',
      tableId: 't2',
      status: 'cooking',
      waiterId: 's1',
      createdAt: minutesAgo(14),
      items: [item(byId('d201'), 2, ['notSpicy']), item(byId('d203'), 1)],
    },
    {
      id: 'o1043',
      number: '#1043',
      tableId: 't5',
      status: 'pending',
      waiterId: 's2',
      createdAt: minutesAgo(4),
      items: [item(byId('d301'), 1, ['extraVeg']), item(byId('d403'), 4, ['lessIce'])],
    },
    {
      id: 'o1044',
      number: '#1044',
      tableId: 't7',
      status: 'ready',
      waiterId: 's1',
      createdAt: minutesAgo(21),
      items: [item(byId('d302'), 2)],
    },
    {
      id: 'o1045',
      number: '#1045',
      tableId: 't3',
      status: 'served',
      waiterId: 's2',
      createdAt: minutesAgo(38),
      items: [item(byId('d204'), 1), item(byId('d401'), 3, ['lessIce']), item(byId('d501'), 2)],
    },
    {
      id: 'o1046',
      number: '#1046',
      tableId: 't9',
      status: 'served',
      waiterId: 's1',
      createdAt: minutesAgo(52),
      items: [item(byId('d202'), 2), item(byId('d101'), 2)],
    },
  ];
  return {
    staff,
    tables,
    categories,
    dishes,
    orders,
    payments: [] as PaymentRow[],
    devices: new Map<string, { platform: string; staffId: string }>(),
    notificationPrefs: new Map<string, NotificationPrefsRow>(),
    seq: 1048,
    revenue: 18_420_000,
    orderCount: 42,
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
