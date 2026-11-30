import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'

// Only pure modules are unit-tested: what the invoice screen may offer, what a
// server refusal means in words, how the client treats an expired session.
// None of them needs a DOM — the screens are checked in a real browser.
export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
