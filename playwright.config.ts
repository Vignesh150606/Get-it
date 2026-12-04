import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  use: { baseURL: 'http://127.0.0.1:4198', channel: 'chrome', viewport: {width:375,height:812}, serviceWorkers:'block' },
  webServer: {command:'pnpm preview --host 127.0.0.1 --port 4198 --strictPort',url:'http://127.0.0.1:4198',reuseExistingServer:false},
})
