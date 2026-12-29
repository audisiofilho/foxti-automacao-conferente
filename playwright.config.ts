// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { defineConfig } from '@playwright/test';

const PORT = 4320;
const ADDRESS = `http://localhost:${PORT}/foxti-automacao-conferente/`;

/** Usa o Chrome que já está no computador e testa a versão publicada, não a de desenvolvimento. */
export default defineConfig({
  testDir: 'tests/navegador',
  timeout: 30_000,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: ADDRESS,
    channel: 'chrome',
    locale: 'pt-BR',
    timezoneId: 'America/Fortaleza',
    launchOptions: { args: ['--no-proxy-server'] },
  },
  webServer: {
    command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
    url: ADDRESS,
    reuseExistingServer: false,
  },
});
