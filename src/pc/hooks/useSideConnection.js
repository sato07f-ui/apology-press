// スマホの接続状態と、届いた角度の受け取り。担当：B
// 仕様：docs/要件定義書.md §6

/**
 * @param {(sample: { t: number, angle: number | null }) => void} [onAngle]
 *   角度が届くたびに呼ばれる。t は PC が受け取った時刻。
 * @returns {{ connected: boolean, latestAngle: number | null }}
 */
export function useSideConnection(onAngle) {
  // TODO(B): shared/socket.js の connectSocket('pc', ...) を使う
  // latestAngle を state にすると 15 回/秒で再描画されるので、表示に必要な分だけ間引く
  void onAngle
  return { connected: false, latestAngle: null }
}
