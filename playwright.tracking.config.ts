import { defineConfig } from '@playwright/test';
import base from './playwright.config';

export default defineConfig({
  ...base,
  testDir: './tests/tracking-integration',
  workers: 1,
  fullyParallel: false,
  globalTimeout: 10 * 60_000,
  outputDir: 'test-results/tracking-integration',
  reporter: [
    ['list'],
    ['json', { outputFile: 'test-results/tracking-integration/results.json' }],
  ],
  // The test starts the real gateway/session fixture at the already guarded API origin.
  // It deliberately does not reuse the single-client routeWebSocket mock.
});
