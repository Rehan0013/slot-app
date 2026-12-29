require('dotenv').config();

module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    [
      'module-resolver',
      {
        root: ['./'],
        alias: {
          '@': './src',
        },
      },
    ],
    [
      'transform-inline-environment-variables',
      {
        include: ['EXPO_PUBLIC_API_URL', 'EXPO_PUBLIC_ALLOW_CLEARTEXT'],
      },
    ],
    '@babel/plugin-transform-export-namespace-from',
    'react-native-worklets/plugin',
  ],
};
