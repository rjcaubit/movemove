import { defineConfig } from '@playwright/test';

const externalPreview = process.env.MOVEMOVE_E2E_URL;
const baseURL = externalPreview ?? 'http://127.0.0.1:4174';

export default defineConfig({
  testDir: './e2e',
  testMatch: 'coach.spec.ts',
  timeout: 60_000,
  fullyParallel: false,
  reporter: [['list']],
  use: {
    baseURL,
    headless: true,
    launchOptions: {
      args: [
        '--use-fake-ui-for-media-stream',
        '--use-fake-device-for-media-stream',
      ],
    },
  },
  webServer: externalPreview ? undefined : {
    command: 'node node_modules/vite/bin/vite.js preview --configLoader runner --host 127.0.0.1 --strictPort --port 4174',
    url: baseURL,
    reuseExistingServer: false,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 4000 },
    timeout: 60_000,
  },
});
