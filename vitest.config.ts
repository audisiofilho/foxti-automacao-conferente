// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts', 'demo/**/*.test.ts'],
    environment: 'node',
  },
});
