import { defineConfig } from 'vitest/config'

export default defineConfig({
  root: import.meta.dirname,
  test: {
    environment: 'node',
    globals: true,
    include: ['tests/**/*.test.{ts,js}'],
    exclude: ['tests/e2e/**'],
    timeout: 10000,
  },
  resolve: {
    alias: {
      '@/': import.meta.dirname + '/',
      '@': import.meta.dirname,
    },
  },
})
