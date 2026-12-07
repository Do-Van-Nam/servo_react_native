import type { SemanticColors, ToneColors } from '@/design-system';

import type { TableStatus } from '../domain';

/** Status → tone: free green, serving orange, awaiting payment pink (design `stMeta`). */
export const tableStatusTone = (colors: SemanticColors, status: TableStatus): ToneColors => {
  switch (status) {
    case 'free':
      return colors.status.success;
    case 'serving':
      return colors.status.warning;
    case 'billing':
      return colors.status.attention;
  }
};
