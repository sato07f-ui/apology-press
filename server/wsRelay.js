// WebSocket の中継（Vite プラグイン。Node 側で動く）。担当：A
// 仕様：docs/要件定義書.md §6
import { WebSocketServer, WebSocket } from 'ws'
import { MSG, ROLE } from '../src/shared/messages.js'
/**
 * /ws で WebSocket を受け付け、届いたメッセージを送り主以外の全端末に転送する。
 * PC とスマホの接続状態が変わったら { type: 'presence', pc, side } を全端末に送る。
 * @returns {import('vite').Plugin}
 */
export function wsRelay() {
  return {
    name: 'ws-relay',
    configureServer(server) {
      const wss = new WebSocketServer({
        noServer: true //　既存viteサーバーを利用
      })
    },

  }
}


