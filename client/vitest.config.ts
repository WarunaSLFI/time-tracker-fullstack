import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.ts'

// https://vitest.dev/config/
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      // All times are local times, so the tests use a fixed time zone (with
      // daylight saving time) to give the same results on every machine.
      env: { TZ: 'Europe/Helsinki' },
    },
  }),
)
