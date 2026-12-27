import { defineConfig } from '@playwright/test'
export default defineConfig({
  testMatch: '**/*.spec.ts',
  timeout: 60000,
  workers: 2,
  use: {
    baseURL: 'http://127.0.0.1:4173/test-repo/',
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
  webServer: {
    command:
      'APP_BASE=/test-repo/ npm run build && APP_BASE=/test-repo/ npm run preview -- --host 127.0.0.1 --strictPort',
    url: 'http://127.0.0.1:4173/test-repo/',
  },
})
