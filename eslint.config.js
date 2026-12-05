// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

const fromSrc = '^(@|\\.\\.)(/\\.\\.)*/';
const local = (folders) => `${fromSrc}(${folders})(/|$)`;

const storageDrivers = {
  group: ['expo-sqlite', 'expo-sqlite/*', 'drizzle-orm', 'drizzle-orm/*', 'better-sqlite3'],
  message: 'Screens reach data only through the core module (@/core).',
};
const coreInternals = {
  regex: `${fromSrc}core/`,
  message: 'Screens import the core module only through its public entry, @/core.',
};
const databaseLayer = {
  regex: local('database'),
  message: 'Only the root layout may mount the database provider.',
};

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'ios/*', 'android/*', '.expo/*', 'src/core/migrations/*'],
  },
  {
    files: ['src/**/*.tsx'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            "JSXElement[openingElement.name.name='Link']:has(JSXAttribute[name.name='asChild']) > JSXElement > JSXOpeningElement > JSXAttribute[name.name='style'] > JSXExpressionContainer > ArrayExpression",
          message:
            'expo-router throws in development when a Link asChild child gets a style array. Wrap it in StyleSheet.flatten().',
        },
      ],
    },
  },
  {
    files: ['src/app/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [storageDrivers, coreInternals, databaseLayer] },
      ],
    },
  },
  {
    files: ['src/app/_layout.tsx'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [storageDrivers, coreInternals] }],
    },
  },
  {
    files: ['src/core/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                'react-native',
                'react-native/*',
                'react-native-*',
                'expo',
                'expo/*',
                'expo-*',
                '@expo/*',
                'drizzle-orm/expo-sqlite',
                'drizzle-orm/expo-sqlite/*',
              ],
              message: 'The core module runs under Node in tests, so it imports no React Native or Expo code.',
            },
            {
              regex: local('app|components|database'),
              message: 'The core module does not depend on the app.',
            },
          ],
        },
      ],
    },
  },
]);
