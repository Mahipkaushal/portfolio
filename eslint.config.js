// @ts-check
import js from '@eslint/js';
import astro from 'eslint-plugin-astro';
import jsxA11y from 'eslint-plugin-jsx-a11y-x';
import reactHooks from 'eslint-plugin-react-hooks';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig(
  globalIgnores(['dist/', 'dist-fixtures/', '.astro/', 'node_modules/', 'docs/internal/']),

  js.configs.recommended,

  // Type-aware TypeScript rules: catch unsafe `any` flow, floating promises, etc.
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      globals: { ...globals.node },
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
        extraFileExtensions: ['.astro'],
      },
    },
  },

  // Astro components, plus accessibility rules for their markup.
  astro.configs.recommended,
  astro.configs['jsx-a11y-recommended'],
  {
    // astro-eslint-parser does not support `projectService`; point it at the tsconfig.
    files: ['**/*.astro'],
    languageOptions: {
      parserOptions: { projectService: false, project: './tsconfig.json' },
    },
    rules: {
      // The parser cannot type JSX elements in templates, so `items.map(i => <li/>)`
      // reports an "error"-typed return. Templates are fully type-checked by
      // `astro check` instead; frontmatter is still covered by every other rule.
      '@typescript-eslint/no-unsafe-return': 'off',
    },
  },

  // React components (shadcn/ui and our own): hooks rules and accessibility rules.
  // eslint-plugin-react is not used: it does not support ESLint 10 (see ADR 0007).
  {
    files: ['**/*.tsx'],
    extends: [reactHooks.configs.flat.recommended, jsxA11y.configs.recommended],
    languageOptions: { globals: { ...globals.browser } },
  },

  // Inline <script> blocks inside .astro files are linted as virtual files
  // that the TypeScript project service cannot see; skip type-aware rules there.
  {
    files: ['**/*.astro/*.js', '**/*.astro/*.ts'],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: { globals: { ...globals.browser } },
  },

  {
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      // Allow role="list" on <ul> and <ol>: Safari/VoiceOver drops list semantics
      // when `list-style: none` is applied, and the explicit role restores them.
      'astro/jsx-a11y/no-redundant-roles': ['error', { ul: ['list'], ol: ['list'] }],
    },
  },
);
