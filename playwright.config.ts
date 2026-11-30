/**
 * Testes de ponta a ponta na VERSÃO DE PRODUÇÃO (rode `npm run build` antes).
 * Três motores de navegador + um perfil de celular.
 */
import { defineConfig, devices } from '@playwright/test';

const PORT = 4180;

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 90_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  workers: 3,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:' + PORT + '/ColorLab/',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npx vite preview --port ' + PORT + ' --strictPort',
    url: 'http://localhost:' + PORT + '/ColorLab/',
    reuseExistingServer: false,
    timeout: 60_000,
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
});
