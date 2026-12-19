// 会見の終了判定（お辞儀をして話し終えたか）。担当：D（#32 で sato07f-ui が変更）
// 仕様：docs/要件定義書.md §4.3
// 純粋な関数。画面やセンサーに依存させないこと。

import { PRESS_END_DELAY_MS } from '../config/app.js'

/**
 * 会見を終了してよいか（§4.3 の 1）。次をすべて満たしたら終了する。
 * - 有効なお辞儀を済ませて、今は顔を上げている（uprightSince が null でない）
 * - 今は話していない
 * - 顔を上げた時刻と、最後に話し終えた時刻の遅い方から、PRESS_END_DELAY_MS 経過した
 *
 * 礼のあとに説明や締めの謝罪を続けても、話している間は終わらない。
 * マイクが使えないとき（話した記録がない）は、顔を上げてから PRESS_END_DELAY_MS で終わる。
 *
 * @param {{
 *   now: number,
 *   uprightSince: number | null,      // bowDetector の uprightSince()
 *   speaking: boolean,                // 今話しているか
 *   lastSpeechEndAt: number | null,   // 最後に話し終えた時刻
 * }} state 時刻はすべて Date.now() の値
 * @returns {boolean}
 */
export function shouldEndPress({ now, uprightSince, speaking, lastSpeechEndAt }) {
  if (uprightSince == null || speaking) return false
  const quietSince = Math.max(uprightSince, lastSpeechEndAt ?? 0)
  return now - quietSince >= PRESS_END_DELAY_MS
}
