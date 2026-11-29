import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['apps/**/?(*.)test.ts', 'apps/**/?(*.)spec.ts', 'packages/**/?(*.)test.ts', 'packages/**/?(*.)spec.ts'],
    clearMocks: true,
    restoreMocks: true,
  },
});
