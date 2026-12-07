// Sentry wraps Expo's default Metro config to emit debug IDs for source maps.
const { getSentryExpoConfig } = require('@sentry/react-native/metro');

const config = getSentryExpoConfig(__dirname);

module.exports = config;
