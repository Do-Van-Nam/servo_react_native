// Sentry wraps Expo's default Metro config to emit debug IDs for source maps.
const { getSentryExpoConfig } = require('@sentry/react-native/metro');
// Unistyles resolves `react-native` imports to its own components and tracks style dependencies
// at runtime (replaces the deprecated Babel plugin).
const { withUnistylesConfig } = require('react-native-unistyles/metro');

module.exports = withUnistylesConfig(getSentryExpoConfig(__dirname));
