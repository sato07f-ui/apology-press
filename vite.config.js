// Vite の設定。担当：A（ほかの担当が変えたいときは A に頼む）
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { wsRelay } from './server/wsRelay.js'
import basicSsl from '@vitejs/plugin-basic-ssl'

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    // PC ⇔ スマホの WebSocket 中継（/ws）
    wsRelay(),
    // TODO(A): 予備（同じ Wi-Fi ＋ 自己署名 HTTPS）用に @vitejs/plugin-basic-ssl を、
    // 環境変数などで切り替えて有効にできるようにする
    mode === 'lan' && basicSsl(),
  ],
  server: {
    // Cloudflare Quick Tunnel の URL（https://xxxx.trycloudflare.com）からのアクセスを許可する。
    // Vite は知らないホスト名からのアクセスを拒否するため、この設定が必要。
    // 先頭の「.」は、すべてのサブドメインを許可するという意味。
    allowedHosts: ['.trycloudflare.com'],
  },
}))
