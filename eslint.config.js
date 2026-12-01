// @ts-check
import js from '@eslint/js';
import astro from 'eslint-plugin-astro';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig(
  globalIgnores(['dist/', '.astro/', 'node_modules/', 'docs/internal/']),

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
    },
  },
);
