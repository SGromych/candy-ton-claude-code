// @ts-check
const base = require('@90s-match/eslint-config');

/** @type {import('eslint').Linter.FlatConfig[]} */
module.exports = [
  ...base,
  {
    ignores: [
      'node_modules/**',
      '**/dist/**',
      '**/build/**',
      'packages/eslint-config/**',
      'packages/tsconfig/**',
    ],
  },
];
