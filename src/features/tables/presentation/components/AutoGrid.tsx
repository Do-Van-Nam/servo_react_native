import { Children, useState, type ReactNode } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

interface AutoGridProps {
  children: ReactNode;
  /** CSS `repeat(auto-fill, minmax(minItemWidth, 1fr))`. */
  minItemWidth: number;
  gap: number;
  testID?: string;
}

/** Wrapping grid whose column count follows the measured width, like the design's CSS grid. */
export function AutoGrid({ children, minItemWidth, gap, testID }: AutoGridProps) {
  const [width, setWidth] = useState(0);
  const columns = width > 0 ? Math.max(1, Math.floor((width + gap) / (minItemWidth + gap))) : 1;
  const itemWidth = width > 0 ? (width - gap * (columns - 1)) / columns : undefined;
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  return (
    <View style={[styles.grid, { gap }]} onLayout={onLayout} testID={testID}>
      {Children.map(children, (child) => (
        <View style={itemWidth === undefined ? styles.full : { width: itemWidth }}>{child}</View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  full: { width: '100%' },
});
