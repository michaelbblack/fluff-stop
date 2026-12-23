import js from '@eslint/js';
import globals from 'globals';
export default [
  { ignores: ['dist/', 'shots/', 'node_modules/', 'src/web/'] },
  js.configs.recommended,
  { files: ['src/**/*.js'], languageOptions: { globals: globals.browser } },
  {
    files: ['tools/**/*', '*.js'],
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.browser,
        __game: 'readonly',
        __pads: 'writable',
        __kids: 'readonly',
        __run: 'readonly',
        __mk: 'readonly',
        __focus: 'writable',
        PUPIL: 'readonly',
        A: 'readonly',
        render: 'readonly',
      },
    },
  },
  {
    rules: {
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }],
      'no-cond-assign': 'off',
    },
  },
];
