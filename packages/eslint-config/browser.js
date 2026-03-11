// @ts-check
const base = require('./index.js');

/** @type {import('eslint').Linter.FlatConfig[]} */
const browserConfig = [
  ...base,
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: {
      globals: {
        window: 'readonly',
        document: 'readonly',
        navigator: 'readonly',
        fetch: 'readonly',
      },
    },
    rules: {
      'no-console': 'warn',
    },
  },
];

module.exports = browserConfig;
