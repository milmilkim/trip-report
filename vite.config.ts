import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // 스티커 SVG(가장 큰 것이 4.5KB)를 전부 번들에 넣는다. 기본 한도 4KB를 넘는 것만 따로 받아오다 한 개가 깨져 보였다
  build: {chunkSizeWarningLimit: 1500, assetsInlineLimit: 8192},
})
