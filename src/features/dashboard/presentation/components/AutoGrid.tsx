import { Children, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

interface AutoGridProps {
  children: ReactNode;
  /** Minimum column width (CSS `repeat(auto-fit, minmax(min, 1fr))`). */
  minColumnWidth: number;
  testID?: string;
}

/** Grid that fits as many equal columns of at least `minColumnWidth` as the width allows. */
export function AutoGrid({ children, minColumnWidth, testID }: AutoGridProps) {
  const { theme } = useUnistyles();
  const gap = theme.space[12];
  const [width, setWidth] = useState(0);
  const items = Children.toArray(children);
  const fit = Math.floor((width + gap) / (minColumnWidth + gap));
  const columns = Math.max(1, Math.min(items.length, fit));
  const itemWidth = width > 0 ? (width - gap * (columns - 1)) / columns : undefined;
  return (
    <View
      style={styles.grid}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      testID={testID}
    >
      {items.map((child, i) => (
        <View key={i} style={itemWidth === undefined ? styles.full : { width: itemWidth }}>
          {child}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.space[12] },
  full: { width: '100%' },
}));
