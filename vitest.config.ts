import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

/**
 * Unit tests for pure TypeScript modules (content provider, integrity rules,
 * helpers). Modules that import `astro:*` virtual modules are not unit-tested
 * here; their behaviour is covered by the build and the browser tests.
 */
export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
  },
});
