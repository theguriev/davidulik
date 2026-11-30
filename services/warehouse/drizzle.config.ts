import { defineConfig } from 'drizzle-kit'

const url =
  process.env['WAREHOUSE_DATABASE_URL'] ??
  (() => {
    throw new Error('WAREHOUSE_DATABASE_URL is required — set it in .env or the environment')
  })()

export default defineConfig({
  schema: './src/schema/index.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: { url },
})
