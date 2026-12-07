/**
 * Unistyles registration. Must be imported before any module that calls StyleSheet.create
 * (src/bootstrap imports it first).
 */
import { StyleSheet } from 'react-native-unistyles';

import { readThemePreference } from './theme-preference';
import { breakpoints, darkTheme, lightTheme } from './themes';

type AppThemes = { dark: typeof darkTheme; light: typeof lightTheme };
type AppBreakpoints = typeof breakpoints;

declare module 'react-native-unistyles' {
  // Interface merging is how Unistyles types themes/breakpoints.
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  export interface UnistylesThemes extends AppThemes {}
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  export interface UnistylesBreakpoints extends AppBreakpoints {}
}

const preference = readThemePreference();

StyleSheet.configure({
  themes: { dark: darkTheme, light: lightTheme },
  breakpoints,
  settings: preference === 'system' ? { adaptiveThemes: true } : { initialTheme: preference },
});
