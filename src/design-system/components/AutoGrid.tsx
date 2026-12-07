import { Children, useState, type ReactNode } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import type { SpaceToken } from '../tokens/spacing';

export interface AutoGridProps {
  children: ReactNode;
  /** Minimum item width (the `min` of CSS `minmax(min, 1fr)`). */
  minItemWidth: number;
  /** Gap between items (theme spacing key). Default 12. */
  gap?: SpaceToken;
  /**
   * `fill` (CSS `auto-fill`): as many columns as fit, even if some stay empty.
   * `fit` (CSS `auto-fit`): never more columns than items, so few items stretch.
   */
  mode?: 'fill' | 'fit';
  testID?: string;
}

/**
 * Wrapping grid whose column count follows its measured width, like the design's
 * `repeat(auto-fill | auto-fit, minmax(min, 1fr))`. For long lists use FlashList `numColumns`.
 */
export function AutoGrid({
  children,
  minItemWidth,
  gap: gapToken = 12,
  mode = 'fill',
  testID,
}: AutoGridProps) {
  const { theme } = useUnistyles();
  const gap = theme.space[gapToken];
  const [width, setWidth] = useState(0);
  const items = Children.toArray(children);
  const fit = Math.max(1, Math.floor((width + gap) / (minItemWidth + gap)));
  const columns = mode === 'fit' ? Math.max(1, Math.min(items.length, fit)) : fit;
  const itemWidth = width > 0 ? (width - gap * (columns - 1)) / columns : undefined;
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  return (
    <View style={[styles.grid, { gap }]} onLayout={onLayout} testID={testID}>
      {items.map((child, i) => (
        <View key={i} style={itemWidth === undefined ? styles.full : { width: itemWidth }}>
          {child}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  full: { width: '100%' },
});
