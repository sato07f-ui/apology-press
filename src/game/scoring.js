// 採点。担当：D
// 仕様：docs/要件定義書.md §5、データの形：docs/ディレクトリ構成.md §4.1（入力）・§4.3（出力）
// 純粋な関数。画面やセンサーに依存させないこと。

import {
  BOW_DEPTH_FULL_DEG,
  BOW_DURATION_FULL_SEC,
  FACE,
  TITLES,
  WEIGHTS,
  WORDS_FULL_POINTS,
} from '../config/scoring.js'
import { detectBow } from './bowDetector.js'
import { measureComposure } from './composure.js'
import { matchWords } from './wordMatcher.js'

const clamp01 = (v) => Math.min(1, Math.max(0, Number.isFinite(v) ? v : 0))
const average = (list) => (list.length ? list.reduce((s, v) => s + v, 0) / list.length : 0)

// faceRatio は、採点の検証ページ（/debug/scoring）でも途中の値を見るために export している

/** 表情の 0〜1。顔が検出できた割合が少なすぎるときは 0 */
export function faceRatio(faceSamples) {
  const samples = faceSamples ?? []
  const detected = samples.filter((s) => s.detected)
  const detectedRatio = samples.length ? detected.length / samples.length : 0
  if (detectedRatio < FACE.MIN_DETECTED_RATIO) return 0
  const smileAvg = average(detected.map((s) => s.smile ?? 0))
  const browAvg = average(detected.map((s) => s.browInnerUp ?? 0))
  return clamp01(FACE.BASE - smileAvg * FACE.SMILE_PENALTY + browAvg * FACE.BROW_BONUS)
}

/**
 * 会見の記録から採点結果を作る。
 *
 * @param {object} session docs/ディレクトリ構成.md §4.1 の「会見の記録」
 * @returns {object} docs/ディレクトリ構成.md §4.3 の「採点結果」。
 *   §4.3 に加えて warnings（'bow'：お辞儀が測れなかった）を返す
 */
export function scoreSession(session) {
  const bow = detectBow(session.bowSamples)
  const words = matchWords(session.transcript)

  // 落ち着き：お辞儀中を除いた時間の、頭と視線の動きの少なさ（0〜1）。顔が 2 秒以上測れなければ 0
  const composure = measureComposure(session.faceSamples, session.bowSamples)

  const breakdown = {
    bowDepth: Math.round(clamp01(bow.maxAngle / BOW_DEPTH_FULL_DEG) * WEIGHTS.bowDepth),
    bowDuration: Math.round(
      clamp01(bow.validDurationMs / 1000 / BOW_DURATION_FULL_SEC) * WEIGHTS.bowDuration,
    ),
    words: Math.round(clamp01(words.total / WORDS_FULL_POINTS) * WEIGHTS.words),
    composure: Math.round(composure.ratio * WEIGHTS.composure),
    face: Math.round(faceRatio(session.faceSamples) * WEIGHTS.face),
  }

  const total = Math.min(
    100,
    Object.values(breakdown).reduce((sum, v) => sum + v, 0),
  )
  const title = TITLES.find((t) => total >= t.min).title

  // スマホがつながっていない・人が映っていないなどで、角度が 1 つも届かなかった
  const warnings = []
  if (!(session.bowSamples ?? []).some((s) => s.angle != null)) warnings.push('bow')

  return { total, title, breakdown, bow, composure, matchedWords: words.matched, warnings }
}
