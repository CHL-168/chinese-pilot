import { defineConfig } from 'vite'
// base './'：可部署在 GitHub Pages 子路徑（/chinese_learning/chinese-pilot/）
export default defineConfig({ base: './', server: { host: true } })
