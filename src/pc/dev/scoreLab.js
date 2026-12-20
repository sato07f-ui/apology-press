// 開発用：保存した会見の記録を採点し直し、比べるための計算。担当：B（採点の検証用）
// 表示：src/pc/dev/ScoringLab.jsx（/debug/scoring）
// 新しい採点パターンを試すときは、analyzeRecord に値を足し、COLUMNS に列を足す。

import { WEIGHTS } from '../../config/scoring.js'
import { measureCasualness } from '../../game/casualness.js'
import { measureComposure } from '../../game/composure.js'
import { faceRatio, scoreSession, speakingSec, volumeStability } from '../../game/scoring.js'
import { measureThemeMatch } from '../../game/themeMatch.js'
import { matchWords } from '../../game/wordMatcher.js'
import { createSpeakingDetector } from '../sensors/audioMeter.js'

const average = (list) => (list.length ? list.reduce((s, v) => s + v, 0) / list.length : null)

/** 記録の開始から、その配列の最初のデータが届くまでの秒数。1 件もなければ null */
const delaySec = (samples, startedAt) => (samples?.length ? (samples[0].t - startedAt) / 1000 : null)

/**
 * 保存した音量（audioSamples）を、今の発話判定（config/audio.js の設定）でつけ直し、発話区間を返す。
 * 記録の speakingSegments は記録したときの判定なので、判定や設定を変えたときの効果をこれで確かめる（#38）
 */
function redetectSpeaking(audioSamples) {
  const segments = []
  const detector = createSpeakingDetector((speaking, t) => {
    if (speaking) segments.push({ start: t, end: null })
    else segments.at(-1).end = t
  })
  for (const { t, rms } of audioSamples ?? []) detector.update(t, rms)
  detector.flush()
  return segments
}

/**
 * 1 回分の記録を採点し直し、項目の点と、点のもとになった値をまとめて返す。
 * @param {object} record 会見の記録（docs/ディレクトリ構成.md §4.1）
 */
export function analyzeRecord(record) {
  const result = scoreSession(record)
  const words = matchWords(record.transcript ?? '')
  const faceSamples = record.faceSamples ?? []
  const detected = faceSamples.filter((s) => s.detected)
  // パターン1：落ち着き（頭・視線の動き）。今の「声」15 点と置き換えたときの点と合計も出す
  const composure = measureComposure(faceSamples, record.bowSamples)
  const composurePoints = Math.round(composure.ratio * WEIGHTS.voice)
  // パターン2：言葉遣い（くだけた口調）、パターン3：不祥事のテーマに沿っているか。どちらも文字起こしだけで計算する。
  // 比べやすいよう、P1 と同じく「声」15 点と置き換えたときの点と合計を出す
  const casual = measureCasualness(record.transcript)
  const casualPoints = Math.round(casual.ratio * WEIGHTS.voice)
  const theme = measureThemeMatch(record.transcript, record.scandal)
  const themePoints = Math.round(theme.ratio * WEIGHTS.voice)
  const withoutVoice = result.total - result.breakdown.voice

  return {
    result,
    words,
    patterns: {
      p1: {
        ...composure,
        points: composurePoints,
        total: Math.min(100, withoutVoice + composurePoints),
      },
      p2: { ...casual, points: casualPoints, total: Math.min(100, withoutVoice + casualPoints) },
      p3: { ...theme, points: themePoints, total: Math.min(100, withoutVoice + themePoints) },
    },
    metrics: {
      // --- 記録そのもの ---
      durationSec: (record.endedAt - record.startedAt) / 1000,
      transcriptChars: (record.transcript ?? '').length,
      // センサーが動き出すまでの遅れ（大きいと、その項目は会見の一部しか測れていない）
      bowDelaySec: delaySec(record.bowSamples, record.startedAt),
      audioDelaySec: delaySec(record.audioSamples, record.startedAt),
      faceDelaySec: delaySec(faceSamples, record.startedAt),
      // --- 点のもとになった値 ---
      maxAngle: result.bow.maxAngle,
      validBowSec: result.bow.validDurationMs / 1000,
      wordPoints: words.total,
      speakingSec: speakingSec(record.speakingSegments),
      speakingSecRedetected: speakingSec(redetectSpeaking(record.audioSamples)),
      volumeStability: volumeStability(record.audioSamples, record.speakingSegments),
      faceDetectedRatio: faceSamples.length ? detected.length / faceSamples.length : 0,
      smileAvg: average(detected.map((s) => s.smile ?? 0)),
      browAvg: average(detected.map((s) => s.browInnerUp ?? 0)),
      faceRatio: faceRatio(faceSamples),
    },
  }
}

/**
 * 一覧表の列。group は見出しのまとまり、get は analyzeRecord の戻り値から値を取り出す。
 * digits は小数の桁数（数値の列だけ。平均の行もこの列だけ出す）。
 */
export const COLUMNS = [
  { group: '記録', label: '長さ(秒)', get: (a) => a.metrics.durationSec, digits: 1 },
  { group: '記録', label: '終了', get: (a, rec) => rec.endReason },
  { group: '記録', label: '文字数', get: (a) => a.metrics.transcriptChars, digits: 0 },
  { group: '遅れ(秒)', label: '角度', get: (a) => a.metrics.bowDelaySec, digits: 1 },
  { group: '遅れ(秒)', label: '音量', get: (a) => a.metrics.audioDelaySec, digits: 1 },
  { group: '遅れ(秒)', label: '表情', get: (a) => a.metrics.faceDelaySec, digits: 1 },

  { group: '点', label: '合計', get: (a) => a.result.total, digits: 0, strong: true },
  { group: '点', label: `深さ/${WEIGHTS.bowDepth}`, get: (a) => a.result.breakdown.bowDepth, digits: 0 },
  { group: '点', label: `長さ/${WEIGHTS.bowDuration}`, get: (a) => a.result.breakdown.bowDuration, digits: 0 },
  { group: '点', label: `ワード/${WEIGHTS.words}`, get: (a) => a.result.breakdown.words, digits: 0 },
  { group: '点', label: `声/${WEIGHTS.voice}`, get: (a) => a.result.breakdown.voice, digits: 0 },
  { group: '点', label: `表情/${WEIGHTS.face}`, get: (a) => a.result.breakdown.face, digits: 0 },

  { group: 'もとの値', label: '最大角度', get: (a) => a.metrics.maxAngle, digits: 1 },
  { group: 'もとの値', label: '30°以上(秒)', get: (a) => a.metrics.validBowSec, digits: 1 },
  { group: 'もとの値', label: 'ワード点', get: (a) => a.metrics.wordPoints, digits: 0 },
  { group: 'もとの値', label: '発話(秒)', get: (a) => a.metrics.speakingSec, digits: 1 },
  { group: 'もとの値', label: '発話・今の判定(秒)', get: (a) => a.metrics.speakingSecRedetected, digits: 1 },
  { group: 'もとの値', label: '音量安定', get: (a) => a.metrics.volumeStability, digits: 2 },
  { group: 'もとの値', label: '顔検出率', get: (a) => a.metrics.faceDetectedRatio, digits: 2 },
  { group: 'もとの値', label: '笑み', get: (a) => a.metrics.smileAvg, digits: 2 },
  { group: 'もとの値', label: '困り眉', get: (a) => a.metrics.browAvg, digits: 2 },

  // パターン1：落ち着き（頭・視線の動き）を「声」の代わりに入れたら
  { group: 'P1 頭・視線', label: '測れた(秒)', get: (a) => a.patterns.p1.measuredSec, digits: 1 },
  { group: 'P1 頭・視線', label: '頭(°/秒)', get: (a) => a.patterns.p1.headSpeed, digits: 1 },
  { group: 'P1 頭・視線', label: '視線(/秒)', get: (a) => a.patterns.p1.gazeSpeed, digits: 2 },
  { group: 'P1 頭・視線', label: `点/${WEIGHTS.voice}`, get: (a) => a.patterns.p1.points, digits: 0 },
  { group: 'P1 頭・視線', label: '合計(声→P1)', get: (a) => a.patterns.p1.total, digits: 0, strong: true },

  // パターン2：言葉遣い（くだけた口調）を「声」の代わりに入れたら
  { group: 'P2 言葉遣い', label: 'くだけた(回)', get: (a) => a.patterns.p2.casualCount, digits: 0 },
  { group: 'P2 言葉遣い', label: 'です・ます', get: (a) => a.patterns.p2.politeRatio, digits: 2 },
  { group: 'P2 言葉遣い', label: `点/${WEIGHTS.voice}`, get: (a) => a.patterns.p2.points, digits: 0 },
  { group: 'P2 言葉遣い', label: '合計(声→P2)', get: (a) => a.patterns.p2.total, digits: 0, strong: true },

  // パターン3：不祥事のテーマに沿っているか（B 案）を「声」の代わりに入れたら
  { group: 'P3 テーマ', label: '重なり', get: (a) => a.patterns.p3.coverage, digits: 2 },
  { group: 'P3 テーマ', label: `点/${WEIGHTS.voice}`, get: (a) => a.patterns.p3.points, digits: 0 },
  { group: 'P3 テーマ', label: '合計(声→P3)', get: (a) => a.patterns.p3.total, digits: 0, strong: true },
]

/** 列の値を表示用の文字にする */
export function formatCell(column, value) {
  if (value == null) return '—'
  if (column.digits == null || typeof value !== 'number') return String(value)
  return value.toFixed(column.digits)
}

/** 数値の列について、記録全体の平均を出す（値がない記録は除く） */
export function columnAverage(column, rows) {
  if (column.digits == null) return null
  return average(
    rows.map((row) => column.get(row.analysis, row.record)).filter((v) => typeof v === 'number'),
  )
}
