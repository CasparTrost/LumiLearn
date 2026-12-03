import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.js'

// vite.config.js is a function of the mode (the web app or the Android app's
// web part); the tests run the web app's
export default mergeConfig(viteConfig({ mode: 'test', command: 'serve' }), defineConfig({
  test: { include: ['tests/unit/**/*.test.{js,jsx}'], environment: 'node' },
}))
