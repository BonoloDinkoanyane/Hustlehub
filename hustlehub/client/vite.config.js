import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // requests whose path starts with '/api' are forwarded to the target address
      // Vite will remove the '/api' prefix from the request path before forwarding 
      // it to the target Vite (n.d.)

      // changeOrigin rewrites the Host header to match the target.
      // dev only, so no CORS and no certificate warning
      '/api': { 
        target: 'https://localhost:3000', 
        secure: false, 
        changeOrigin: true 
      },
    },
  },
  test: {
    name: 'client',
    environment: 'jsdom',
    setupFiles: './tests/setupTests.js',
    include: ['./tests/**/*.{test,spec}.{js,jsx,ts,tsx}'],
    exclude: ['**/node_modules/**', '**/dist/**'],
    css: false,
    passWithNoTests: false,
  },
})

/*
 * References
 *
 * Vite, n.d. Server options. [online] Available at:
 * https://vite.dev/config/server-options#server-proxy 
 * [Accessed 11 October 2026]
 */
