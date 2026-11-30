import { defineConfig } from 'vitest/config'

// Only the pure rules are unit-tested here (what may follow what); the routes
// are exercised against a real database.
export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
