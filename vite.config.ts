import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // 相對路徑，方便部署到 GitHub Pages 等子路徑環境
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        // 第三方套件獨立成檔：改網站內容時這些檔名不變，瀏覽器可沿用快取
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          // 圖表只有模擬器頁用到，單獨一包
          if (/[\\/]node_modules[\\/](recharts|d3-[^\\/]+|victory-vendor|decimal\.js-light|eventemitter3|lodash|react-smooth|recharts-scale|tiny-invariant|fast-equals)[\\/]/.test(id)) {
            return 'charts';
          }
          return 'vendor';
        },
      },
    },
  },
});
