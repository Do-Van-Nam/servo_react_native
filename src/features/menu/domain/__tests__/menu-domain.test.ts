import { err, appError, ok } from '@/core/types';

import {
  createMenuUseCases,
  dishName,
  DishFormSchema,
  emptyDishForm,
  fromDishForm,
  hasNextPage,
  toDishForm,
  toDraft,
  type Dish,
  type DishDraft,
  type MenuRepository,
} from '..';

const dish: Dish = {
  id: 'd1',
  nameVi: 'Bò lúc lắc',
  nameEn: 'Shaking beef',
  price: 185_000,
  categoryId: 'mains',
  inStock: true,
  imageUrl: null,
};

describe('menu entities', () => {
  it('names a dish in the UI language, falling back to Vietnamese', () => {
    expect(dishName(dish, 'en')).toBe('Shaking beef');
    expect(dishName(dish, 'vi')).toBe('Bò lúc lắc');
    expect(dishName({ ...dish, nameEn: '' }, 'en')).toBe('Bò lúc lắc');
  });

  it('knows when more pages exist', () => {
    expect(hasNextPage({ items: [], page: 1, limit: 20, total: 21 })).toBe(true);
    expect(hasNextPage({ items: [], page: 2, limit: 20, total: 40 })).toBe(false);
  });
});

describe('dish form', () => {
  it('requires a Vietnamese name, a positive price and a category', () => {
    const result = DishFormSchema.safeParse(emptyDishForm());
    expect(result.success).toBe(false);
    const messages = Object.fromEntries(
      (result.error?.issues ?? []).map((i) => [String(i.path[0]), i.message]),
    );
    expect(messages).toEqual({ nameVi: 'required', price: 'price', categoryId: 'required' });
  });

  it('parses a formatted price and trims names', () => {
    const values = { ...toDishForm(toDraft(dish)), nameVi: '  Phở bò ', price: '65.000đ' };
    expect(DishFormSchema.safeParse(values).success).toBe(true);
    expect(fromDishForm(values)).toMatchObject({ nameVi: 'Phở bò', price: 65_000 });
  });
});

describe('menu use cases', () => {
  const repository: jest.Mocked<MenuRepository> = {
    getCategories: jest.fn(),
    getDishes: jest.fn(async (filter: { inStock?: boolean }, page: number, limit: number) =>
      ok({ items: [], page, limit, total: filter.inStock === false ? 2 : 12 }),
    ),
    getDish: jest.fn(),
    createDish: jest.fn(async (_draft: DishDraft) => ok(dish)),
    updateDish: jest.fn(async (_id: string, _draft: DishDraft) => ok(dish)),
    setStock: jest.fn(),
    deleteDish: jest.fn(),
  };
  const menu = createMenuUseCases(repository);

  beforeEach(() => jest.clearAllMocks());

  it('counts all and sold-out dishes for the header', async () => {
    await expect(menu.getStats()).resolves.toEqual(ok({ total: 12, soldOut: 2 }));
  });

  it('reports the first failure of the counts', async () => {
    const failure = appError('network', 'offline');
    repository.getDishes.mockResolvedValueOnce(err(failure));
    await expect(menu.getStats()).resolves.toEqual(err(failure));
  });

  it('creates without an id and updates with one', async () => {
    const draft = toDraft(dish);
    await menu.saveDish(undefined, draft);
    await menu.saveDish('d1', draft);
    expect(repository.createDish).toHaveBeenCalledWith(draft);
    expect(repository.updateDish).toHaveBeenCalledWith('d1', draft);
  });
});
