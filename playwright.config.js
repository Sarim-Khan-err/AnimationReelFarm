import { spawnSync } from 'node:child_process';
import { defineConfig, devices, firefox, webkit } from '@playwright/test';

// Our own port, never shared. On a common port the tests could open another project's page by mistake.
const PORT = 41730;

// On Linux, Chrome without a window draws 3D in software, at about 1 frame a second. This turns the graphics chip on.
// Video is still decoded in software, because that kind of Chrome fails to do it on the chip. A normal window is fine.
// The test machines on GitHub have no chip, so nothing changes there.
const chip = process.platform === 'linux' && !process.env.CI;
const args = chip ? ['--enable-gpu', '--use-angle=gl', '--disable-accelerated-video-decode'] : [];
const chrome = { channel: process.env.PW_CHANNEL, launchOptions: { args } };

// Firefox and WebKit run a smaller set, and only where they are installed: npx playwright install firefox webkit
// Asking for the version also finds a browser that is installed but misses a system library.
const starts = (browser) =>
  spawnSync(browser.executablePath(), ['--headless', '--version'], { timeout: 5000 }).status === 0;
const others = Object.entries({ firefox, webkit })
  .filter(([, browser]) => starts(browser))
  .map(([name]) => ({
    name,
    use: {
      ...devices[name === 'firefox' ? 'Desktop Firefox' : 'Desktop Safari'],
      // Chrome without a window is silent by itself. Firefox plays the reels out loud unless it is told not to.
      ...(name === 'firefox' && { launchOptions: { firefoxUserPrefs: { 'media.volume_scale': '0.0' } } }),
    },
    grep: /every browser/,
  }));

export default defineConfig({
  testDir: 'tests',
  testMatch: '*.spec.js',
  fullyParallel: true, // the tests do not depend on each other
  workers: process.env.CI ? 1 : 4,
  timeout: 90_000,
  expect: { timeout: 30_000 }, // the 3D looks load slowly on computers without a graphics chip
  use: {
    serviceWorkers: 'block',
    baseURL: `http://localhost:${PORT}`,
  },
  webServer: {
    command: `npm run build:pages && npm run preview -- --port ${PORT} --strictPort`,
    port: PORT,
    reuseExistingServer: false,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], ...chrome } },
    { name: 'phone', use: { ...devices['Pixel 7'], ...chrome }, grep: /layout/ },
    ...others,
  ],
});
