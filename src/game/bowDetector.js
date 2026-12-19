// お辞儀の判定。担当：D
// 仕様：docs/要件定義書.md §4.2、データの形：docs/ディレクトリ構成.md §4.2
// 純粋な関数。画面やセンサーに依存させないこと。

import { BOW_END_DEG, BOW_MAX_GAP_MS, BOW_START_DEG, BOW_VALID_DEG } from '../config/bow.js'
import { PRESS_END_DELAY_MS } from '../config/app.js'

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
   * 会見を終了してよいか（§4.3 の 1）。
   * BOW_VALID_DEG 以上のお辞儀のあと、BOW_END_DEG まで戻ってから PRESS_END_DELAY_MS 経過した。
   * @param {number} now
   */
  function isFinished(now) {
    return (
      best !== null &&
      best.maxAngle >= BOW_VALID_DEG &&
      current === null &&
      lastEndAt !== null &&
      now - lastEndAt >= PRESS_END_DELAY_MS
    )
  }

  return { push, result, isFinished }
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
