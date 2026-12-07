import type { SemanticColors, ToneColors } from '@/design-system';

import type { OrderStatus } from '../domain';

/** Status → tone: pending grey, cooking orange, ready green, served grey (design `oMeta`). */
export const orderStatusTone = (colors: SemanticColors, status: OrderStatus): ToneColors => {
  switch (status) {
    case 'pending':
    case 'served':
      return colors.status.neutral;
    case 'cooking':
      return colors.status.warning;
    case 'ready':
      return colors.status.success;
  }
};
