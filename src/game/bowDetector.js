// お辞儀の判定。担当：D
// 仕様：docs/要件定義書.md §4.2、データの形：docs/ディレクトリ構成.md §4.2
// 純粋な関数。画面やセンサーに依存させないこと。

import { BOW_END_DEG, BOW_MAX_GAP_MS, BOW_START_DEG, BOW_VALID_DEG } from '../config/bow.js'

const EMPTY_RESULT = { startAt: null, peakAt: null, endAt: null, maxAngle: 0, validDurationMs: 0 }

/**
 * 角度を 1 つずつ受け取って、お辞儀を数える。
 * detectBow（会見後の採点）と、会見中の終了判定の両方で使う。
 */
export function createBowDetector() {
  let current = null // 進行中のお辞儀
  let best = null // 終わったお辞儀のうち、最も深かったもの
  let lastEndAt = null
  let prev = null

  /** @param {number | null} angle @param {number} t */
  function push(angle, t) {
    if (angle == null) {
      // 人物が検出できない間は長さに数えない
      prev = null
      return
    }
    if (!current && angle >= BOW_START_DEG) {
      current = { startAt: t, peakAt: t, endAt: null, maxAngle: angle, validDurationMs: 0 }
    }
    if (current) {
      if (angle > current.maxAngle) {
        current.maxAngle = angle
        current.peakAt = t
      }
      if (prev && prev.angle >= BOW_VALID_DEG) {
        current.validDurationMs += Math.min(t - prev.t, BOW_MAX_GAP_MS)
      }
      if (angle < BOW_END_DEG) {
        current.endAt = t
        lastEndAt = t
        if (!best || current.maxAngle > best.maxAngle) best = current
        current = null
      }
    }
    prev = { angle, t }
  }

  /** 最も深かった 1 回（§4.2 の形）。進行中のお辞儀も候補に入れる */
  function result() {
    const candidates = [best, current].filter(Boolean)
    if (candidates.length === 0) return { ...EMPTY_RESULT }
    const pick = candidates.reduce((a, b) => (b.maxAngle > a.maxAngle ? b : a))
    return { ...pick }
  }

  /**
   * 有効なお辞儀を済ませて、今は顔を上げているなら、顔を上げた時刻を返す。そうでなければ null。
   * 「有効なお辞儀」は BOW_VALID_DEG 以上まで下げたお辞儀。「顔を上げた」は BOW_END_DEG まで戻ったこと。
   * 会見の終了判定（src/game/pressEnd.js、§4.3 の 1）に使う。
   * @returns {number | null}
   */
  function uprightSince() {
    if (best === null || best.maxAngle < BOW_VALID_DEG) return null
    if (current !== null) return null // お辞儀の途中
    return lastEndAt
  }

  return { push, result, uprightSince }
}

/**
 * 角度の列から、最も深かった 1 回のお辞儀を取り出す。
 *
 * @param {{ t: number, angle: number | null }[]} samples
 * @returns {{ startAt: number | null, peakAt: number | null, endAt: number | null, maxAngle: number, validDurationMs: number }}
 */
export function detectBow(samples) {
  const detector = createBowDetector()
  for (const { t, angle } of samples ?? []) detector.push(angle, t)
  return detector.result()
}
