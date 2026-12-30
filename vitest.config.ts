import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
      'server-only': path.resolve(__dirname, 'src/tests/mocks/server-only.ts'),
    },
  },
  test: {
    environment: 'node',
    globals: true,
    include: ['src/tests/**/*.test.ts'],
    testTimeout: 30000,
    hookTimeout: 60000,
    sequence: {
      concurrent: false,
    },
  },
});
