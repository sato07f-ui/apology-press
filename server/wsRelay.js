// WebSocket の中継（Vite プラグイン。Node 側で動く）。担当：A
// 仕様：docs/要件定義書.md §6
import { WebSocketServer, WebSocket } from 'ws' //パッケージから読み込み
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

      // 接続端末と役割を管理
      const roles = new Map()


      // WebSocketへの接続要求を受け付ける
      server.httpServer.on('upgrade', (request, socket, head) => {
        if (request.url !== '/ws') return

        wss.handleUpgrade(request, socket, head, (ws) => {
          wss.emit('connection', ws, request)
        })
      })

      //接続状態を全端末に通知
      function broadcastPresence() {
        const connectedRoles = [...roles.values()]

        const message = JSON.stringify({
          type: MSG.PRESENCE,
          pc: connectedRoles.includes(ROLE.PC),
          side: connectedRoles.includes(ROLE.SIDE),
        })

        for (const client of wss.clients) {
          if (client.readyState === WebSocket.OPEN) {
            client.send(message)
          }
        }
      }

      // 端末が接続したときの処理
      wss.on('connection', (ws) => {
        // メッセージを受信したときの処理
        ws.on('message', (data) => {
          let msg

          try {
            msg = JSON.parse(data.toString())
          } catch {
            return
          }

          // PCかスマホかを登録
          if (msg?.type === MSG.HELLO) {
            if (msg.role === ROLE.PC || msg.role === ROLE.SIDE) {
              roles.set(ws, msg.role)
              broadcastPresence()
            }
            return
          }

          // お辞儀のデータを送り主以外に転送
          if (msg?.type === MSG.BOW) {
            if (roles.get(ws) !== ROLE.SIDE) return

            for (const client of wss.clients) {
              if (client !== ws && client.readyState === WebSocket.OPEN) {
                client.send(JSON.stringify(msg))
              }
            }
          }
        })

        // 端末が切断されたときの処理
        ws.on('close', () => {
          roles.delete(ws)
          broadcastPresence()
        })

        // 通信エラーが発生したときの処理
        ws.on('error', (error) => {
          console.error('WebSocketエラー:', error)
        })
      })
    },
  }
}



