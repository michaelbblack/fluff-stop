import js from '@eslint/js';
import globals from 'globals';
export default [
  { ignores: ['dist/', 'shots/', 'node_modules/', 'src/web/'] },
  js.configs.recommended,
  { files: ['src/**/*.js'], languageOptions: { globals: globals.browser } },
  {
    files: ['tools/**/*.mjs', '*.js'],
    languageOptions: { globals: { ...globals.node, ...globals.browser, __game: 'readonly' } },
  },
  {
    rules: {
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }],
      'no-cond-assign': 'off',
    },
  },
];
