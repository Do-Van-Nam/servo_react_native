/**
 * App entry. Order matters:
 * 1. polyfills needed by MSW / URL parsing on Hermes,
 * 2. bootstrap side effects (theme registration, mock API) that must run before any screen module,
 * 3. Expo Router entry.
 */
import 'fast-text-encoding';
import 'react-native-url-polyfill/auto';
import './src/bootstrap';
import 'expo-router/entry';
