module.exports = function (api) {
  api.cache(true);
  return {
    presets: [["babel-preset-expo", { jsxImportSource: "nativewind" }]],
    // React Native's LogBox UI must not go through NativeWind's JSX runtime:
    // css-interop drops function `style` props, which blanks the LogBox toast
    // (white text on white). Only LogBox: other RN Libraries components (e.g.
    // KeyboardAvoidingView) forward `className` to an inner View and rely on
    // that runtime to apply it.
    overrides: [
      {
        // A function, not a RegExp: Expo also loads this config without a
        // filename, and a RegExp `test` then throws a ConfigError.
        test: (filename) =>
          Boolean(filename) &&
          /node_modules[\\/]react-native[\\/]Libraries[\\/]LogBox[\\/]/.test(
            filename,
          ),
        presets: [["babel-preset-expo", { jsxImportSource: "react" }]],
      },
    ],
    plugins: [
      [
        "module-resolver",
        {
          alias: { "~": "./src" },
        },
      ],
      "react-native-reanimated/plugin", // must be last
    ],
  };
};
