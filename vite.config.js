import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Cloudflare Quick Tunnel の URL（https://xxxx.trycloudflare.com）からのアクセスを許可する。
    // Vite は知らないホスト名からのアクセスを拒否するため、この設定が必要。
    // 先頭の「.」は、すべてのサブドメインを許可するという意味。
    allowedHosts: ['.trycloudflare.com'],
  },
})
