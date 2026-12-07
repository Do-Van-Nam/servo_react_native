import Svg, { Path } from 'react-native-svg';
import { useUnistyles } from 'react-native-unistyles';

import { glyphs, type IconName } from './glyphs';

export interface IconProps {
  name: IconName;
  size?: number;
  /** Defaults to the primary text color. */
  color?: string;
  strokeWidth?: number;
  /** Set to make the icon meaningful to screen readers; otherwise it is decorative. */
  accessibilityLabel?: string;
  testID?: string;
}

export function Icon({
  name,
  size = 24,
  color,
  strokeWidth = 1.8,
  accessibilityLabel,
  testID,
}: IconProps) {
  const { theme } = useUnistyles();
  const glyph = glyphs[name];
  const tint = color ?? theme.colors.text.primary;
  return (
    <Svg
      width={size}
      height={size}
      viewBox={glyph.viewBox}
      fill={glyph.solid ? tint : 'none'}
      stroke={glyph.solid ? 'none' : tint}
      strokeWidth={glyph.solid ? 0 : strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      fillRule="evenodd"
      clipRule="evenodd"
      accessible={Boolean(accessibilityLabel)}
      accessibilityLabel={accessibilityLabel}
      accessibilityElementsHidden={!accessibilityLabel}
      importantForAccessibility={accessibilityLabel ? 'yes' : 'no-hide-descendants'}
      testID={testID}
    >
      {glyph.paths.map((d) => (
        <Path key={d} d={d} />
      ))}
    </Svg>
  );
}
