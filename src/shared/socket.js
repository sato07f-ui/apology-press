// WebSocket の接続。担当：A
// 仕様：docs/要件定義書.md §6

/**
 * 中継サーバー（/ws）に接続する。切断されたら 1 秒おきに自動で再接続する。
 *
 * @param {'pc' | 'side'} role
 * @param {{ onMessage?: (msg: object) => void, onStatusChange?: (connected: boolean) => void }} handlers
 * @returns {{ send: (msg: object) => void, close: () => void }}
 */
export function connectSocket(role, handlers = {}) {
  // TODO(A): 実装する
  // - URL は `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`
  // - 接続したら helloMessage(role) を送る
  // - 届いたメッセージは JSON.parse して handlers.onMessage に渡す
  // - 切断されたら 1 秒後に再接続。close() が呼ばれたら再接続しない
  void role
  void handlers
  return {
    send: () => {},
    close: () => {},
  }
}
