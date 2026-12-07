import { useWindowDimensions } from 'react-native';

import { size } from '../tokens/size';

export interface DeviceLayout {
  /** ≥ 768dp wide: sidebar navigation, multi-column grids. */
  isTablet: boolean;
  width: number;
  height: number;
}

export const useDeviceLayout = (): DeviceLayout => {
  const { width, height } = useWindowDimensions();
  return { isTablet: width >= size.tabletMinWidth, width, height };
};
