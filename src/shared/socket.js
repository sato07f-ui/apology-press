// WebSocket の接続。担当：A
// 仕様：docs/要件定義書.md §6
import { helloMessage } from "./messages.js"
/**
 * 中継サーバー（/ws）に接続する。切断されたら 1 秒おきに自動で再接続する。
 *
 * @param {'pc' | 'side'} role
 * @param {{ onMessage?: (msg: object) => void, onStatusChange?: (connected: boolean) => void }} handlers
 * @returns {{ send: (msg: object) => void, close: () => void }}
 */
export function connectSocket(role, handlers = {}) {
  const url = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`
  let ws
  let reconnectTimer
  let closed = false
  // WebSocketに接続
  function connect() {
    if (closed) return

    ws = new WebSocket(url)

    // 接続成功時
    ws.onopen = () => {
      if (closed) return

      ws.send(JSON.stringify(helloMessage(role)))
      handlers.onStatusChange?.(true)
    }

    // メッセージ受信時
    ws.onmessage = (event) => {
      if (closed) return

      let msg

      try {
        msg = JSON.parse(event.data)
      } catch {
        return
      }

      handlers.onMessage?.(msg)
    }

    // 切断時
    ws.onclose = () => {
      if (closed) return

      handlers.onStatusChange?.(false)

      // 1秒後に再接続
      reconnectTimer = setTimeout(connect, 1000)
    }
  }

  // 初回接続
  connect()

  return {
    send(msg) {
        if (!closed && ws.readyState === WebSocket.OPEN) {
           ws.send(JSON.stringify(msg))
        }
    },
    close(){
      if(closed) return

      closed = true
      clearTimeout(reconnectTimer)
      ws.close()
      handlers.onStatusChange?.(false)
    },
  }
}
