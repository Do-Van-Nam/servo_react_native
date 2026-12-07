module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      // Must see every file that calls StyleSheet.create from react-native-unistyles.
      ['react-native-unistyles/plugin', { root: 'src' }],
    ],
  };
};
