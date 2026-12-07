/** Public API of the menu feature (routes and other features import only this file). */
export { categoryName, dishName, type Category, type Dish } from './domain';
export {
  DishFormScreen,
  DishImage,
  MenuAdminScreen,
  menuKeys,
  useCategories,
  useDishes,
  type DishImageProps,
} from './presentation';
export type { MenuModule } from './di';
