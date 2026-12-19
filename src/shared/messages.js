// PC ⇔ スマホ間のメッセージの定義。担当：A（形を変えるときは A と B で相談する）
// 仕様：docs/要件定義書.md §6.2

export const MSG = {
  HELLO: 'hello', // 接続直後に役割を名乗る
  BOW: 'bow', // スマホ → PC：お辞儀角度
  PRESENCE: 'presence', // 中継サーバー → 全端末：接続状態
}

export const ROLE = {
  PC: 'pc',
  SIDE: 'side',
}

/** @param {'pc' | 'side'} role */
export const helloMessage = (role) => ({ type: MSG.HELLO, role })

/**
 * @param {number | null} angle 度。人物が検出できないときは null
 * @param {number} confidence 0〜1
 */
export const bowMessage = (angle, confidence) => ({
  type: MSG.BOW,
  angle,
  confidence,
  t: Date.now(),
})
