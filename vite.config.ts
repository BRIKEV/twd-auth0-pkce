import path from "path"
import tailwindcss from "@tailwindcss/vite"
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
// add plugin for code coverage
import istanbul from 'vite-plugin-istanbul';
import { twd } from 'twd-js/vite-plugin';

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react({
      babel: {
        plugins: [['babel-plugin-react-compiler']],
      },
    }),
    tailwindcss(),
    // configure istanbul plugin
    istanbul({
      include: 'src/**/*',
      exclude: ['node_modules', 'tests/'],
      extension: ['.ts', '.tsx'],
      requireEnv: true,
      checkProd: false,
    }),
    twd({
      testFilePattern: '/**/*.twd.test.ts',
      search: true, // filter box
      pace: true, // speed selector
    }),
  ],
  // Only the tests import sinon. Bundling it up front saves a page reload on the first run.
  optimizeDeps: { include: ['sinon'] },
  server: {
    port: 5173,
    // twd-cli writes its report here; it must not reload an open page
    watch: { ignored: ['**/.twd/**'] },
    proxy: {
      "/api": {
        target: "http://localhost:3000",
        changeOrigin: true,
      },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
})
