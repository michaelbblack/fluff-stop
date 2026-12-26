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
    // the rules read the plans while they are still being loaded: a plan that pulls in all of sim.js would go round in a circle
    files: ['src/plans/**/plan.js', 'src/plans/index.js', 'src/plans/old.js'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/sim.js', '**/bot.js', '**/games/**', 'three', 'three/**'],
              message: 'Take it from sim/<part>.js.',
            },
          ],
        },
      ],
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
