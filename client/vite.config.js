import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// docker-compose では VITE_API_TARGET=http://server:3000 が入る
const apiTarget = process.env.VITE_API_TARGET || 'http://localhost:3000'
const proxy = { target: apiTarget, changeOrigin: true }

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    proxy: {
      '/api': proxy,
      // /auth/authorized と /auth/unauthorized は client 側のルートなので、
      // バックエンドに渡すのは connect / callback / logout だけに絞る
      '/auth/connect': proxy,
      '/auth/callback': proxy,
      '/auth/logout': proxy,
    },
  },
})
