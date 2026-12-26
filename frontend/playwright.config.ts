import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';

const cachedShell =
  '/home/zoro/.cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';

export default defineConfig({
  testDir: './e2e',
  timeout: 30000,
  use: {
    baseURL: 'http://127.0.0.1:4102',
    headless: true,
    launchOptions: {
      executablePath:
        process.env.PLAYWRIGHT_CHROMIUM_PATH || (existsSync(cachedShell) ? cachedShell : '/usr/bin/chromium'),
    },
  },
});
