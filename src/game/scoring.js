// 採点。担当：D
// 仕様：docs/要件定義書.md §5、データの形：docs/ディレクトリ構成.md §4.1（入力）・§4.3（出力）
// 純粋な関数。画面やセンサーに依存させないこと。

import {
  BOW_DEPTH_FULL_DEG,
  BOW_DURATION_FULL_SEC,
  FACE,
  TITLES,
  VOICE_CV_ZERO,
  VOICE_FULL_SPEAKING_SEC,
  WEIGHTS,
  WORDS_FULL_POINTS,
} from '../config/scoring.js'
import { detectBow } from './bowDetector.js'
import { matchWords } from './wordMatcher.js'

const clamp01 = (v) => Math.min(1, Math.max(0, Number.isFinite(v) ? v : 0))
const average = (list) => (list.length ? list.reduce((s, v) => s + v, 0) / list.length : 0)

// speakingSec・volumeStability・faceRatio は、採点の検証ページ（/debug/scoring）でも途中の値を見るために export している

/** 発話時間（秒）。発話区間の長さの合計 */
export function speakingSec(segments) {
  return (segments ?? []).reduce((sum, { start, end }) => sum + Math.max(0, end - start), 0) / 1000
}

/**
 * 発話中の音量の安定度（0〜1）。ばらつき（変動係数）が小さいほど高い。
 * 発話区間の中の音量だけを使う。2 つ未満しかなければ 0。
 */
export function volumeStability(audioSamples, segments) {
  const inSpeech = (audioSamples ?? [])
    .filter(({ t }) => (segments ?? []).some(({ start, end }) => t >= start && t <= end))
    .map(({ rms }) => rms)
  if (inSpeech.length < 2) return 0
  const mean = average(inSpeech)
  if (mean <= 0) return 0
  const sd = Math.sqrt(average(inSpeech.map((v) => (v - mean) ** 2)))
  return clamp01(1 - sd / mean / VOICE_CV_ZERO)
}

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

  const voice =
    clamp01(speakingSec(session.speakingSegments) / VOICE_FULL_SPEAKING_SEC) * 0.5 +
    volumeStability(session.audioSamples, session.speakingSegments) * 0.5

  const breakdown = {
    bowDepth: Math.round(clamp01(bow.maxAngle / BOW_DEPTH_FULL_DEG) * WEIGHTS.bowDepth),
    bowDuration: Math.round(
      clamp01(bow.validDurationMs / 1000 / BOW_DURATION_FULL_SEC) * WEIGHTS.bowDuration,
    ),
    words: Math.round(clamp01(words.total / WORDS_FULL_POINTS) * WEIGHTS.words),
    voice: Math.round(voice * WEIGHTS.voice),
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

  return { total, title, breakdown, bow, matchedWords: words.matched, warnings }
}
