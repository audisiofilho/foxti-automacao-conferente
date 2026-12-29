// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const PURE_DOMAIN_MESSAGE =
  'O domínio é puro: receba o relógio, os dados e os arquivos de quem chama (veja CLAUDE.md).';

export default tseslint.config(
  { ignores: ['dist', 'loja', 'loja-*', 'test-results', 'playwright-report'] },
  js.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    extends: [tseslint.configs.strictTypeChecked, tseslint.configs.stylisticTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      '@typescript-eslint/switch-exhaustiveness-check': [
        'error',
        { considerDefaultExhaustiveForUnions: true },
      ],
      '@typescript-eslint/consistent-type-definitions': ['error', 'interface'],
      'no-console': 'error',
    },
  },
  {
    files: ['demo/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat['recommended-latest']],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ['src/domain/**/*.ts'],
    ignores: ['**/*.test.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [{ regex: '^(?!\\./)', message: PURE_DOMAIN_MESSAGE }] },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: "NewExpression[callee.name='Date'][arguments.length=0]",
          message: PURE_DOMAIN_MESSAGE,
        },
        {
          selector: "MemberExpression[object.name='Date'][property.name='now']",
          message: PURE_DOMAIN_MESSAGE,
        },
        {
          selector: "MemberExpression[object.name='Math'][property.name='random']",
          message: PURE_DOMAIN_MESSAGE,
        },
      ],
    },
  },
  {
    files: ['**/*.{js,mjs}'],
    languageOptions: { globals: globals.node },
  },
);
