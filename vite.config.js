import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import mapPointsPlugin from './vite-map-points.js'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    // 개발 화면에서 저장한 지도 좌표를 src/data/simulation-data.json에 씁니다.
    mapPointsPlugin(),
    vueDevTools(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
