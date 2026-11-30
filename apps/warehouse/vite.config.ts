import { fileURLToPath, URL } from 'node:url'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The warehouse app (apps/warehouse): what a storekeeper holds in their hands.
//
// The router plugin regenerates src/routeTree.gen.ts from src/routes/** on
// every dev start and build, and that file IS committed: `pnpm type-check`
// runs bare `tsc` with no Vite in the loop.
//
// React Compiler compiles every component, so `useMemo` / `useCallback` are
// banned by eslint here.
//
// The API is same-origin: `/api` is proxied to the warehouse service in dev
// (and by the web server in production), so there is no CORS and the camera's
// secure-context rule is the only reason to care about the origin.
const API_TARGET = process.env['WAREHOUSE_SERVICE_URL'] ?? 'http://localhost:4100'

export default defineConfig({
  plugins: [
    // Order matters: the router plugin splits each route into its own module
    // first; babel (React Compiler) must run AFTER it.
    tanstackRouter({ target: 'react', autoCodeSplitting: true }),
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss(),
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    port: 3010,
    proxy: { '/api': API_TARGET },
  },
  preview: {
    port: 3010,
    proxy: { '/api': API_TARGET },
  },
  build: {
    sourcemap: true,
  },
})
