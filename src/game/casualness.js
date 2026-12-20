// 【検証中・パターン2】言葉遣い：くだけた口調かどうか。担当：D
// 設定：config/scoring.js の CASUAL、辞書：config/casualWords.js。今は /debug/scoring で比べるだけで、合計点には入れていない。
// 文字起こしだけで計算する。語尾の伸ばし（「反省してま〜す」）は文字にほとんど出ないので測らない。
// 純粋な関数。画面やセンサーに依存させないこと。

import { CASUAL_WORDS } from '../config/casualWords.js'
import { CASUAL } from '../config/scoring.js'

const clamp01 = (v) => Math.min(1, Math.max(0, v))

const SORTED_WORDS = [...CASUAL_WORDS].sort((a, b) => b.length - a.length)

/** 文末が丁寧な形（です・ます調）か。文末の記号や「ね」「よ」は取り除いてから見る */
const POLITE_ENDING = /(です|ます|ました|ません|でした|ませんでした|ございます|ございません|ございました|申し上げます|いたします|しました)$/

/** くだけた言葉を数える。照合した部分は塗りつぶし、短い言葉で二重に数えない */
function countCasualWords(text) {
  let rest = text
  const hits = []
  for (const word of SORTED_WORDS) {
    let count = 0
    let index = rest.indexOf(word)
    while (index !== -1) {
      count += 1
      rest = rest.slice(0, index) + '\u0000'.repeat(word.length) + rest.slice(index + word.length)
      index = rest.indexOf(word)
    }
    if (count > 0) hits.push({ word, count })
  }
  return hits
}

/**
 * 文に分け、です・ます調で終わっている文の割合を出す。
 * 音声認識は「この度、は。」のように途中で「。」を入れることがあるので、短すぎる文（MIN_SENTENCE_CHARS 未満）は数えない。
 * @returns {{ sentences: number, polite: number, ratio: number | null }}
 */
function politeEndings(text) {
  const sentences = text
    .split(/[。．.!?！？\n]/)
    .map((s) => s.replace(/[、，,\s]/g, '').replace(/[ねよなわ]+$/, ''))
    .filter((s) => s.length >= CASUAL.MIN_SENTENCE_CHARS)
  const polite = sentences.filter((s) => POLITE_ENDING.test(s)).length
  return { sentences: sentences.length, polite, ratio: sentences.length ? polite / sentences.length : null }
}

/**
 * 言葉遣いを測る。
 *
 * @param {string} transcript 認識した文章
 * @returns {{
 *   hits: { word: string, count: number }[],  // 見つかったくだけた言葉
 *   casualCount: number,                       // くだけた言葉の回数の合計
 *   sentences: number,                         // 数えた文の数
 *   politeRatio: number | null,                // です・ます調で終わっている文の割合。文がなければ null
 *   ratio: number,                             // 0〜1。文字起こしがなければ 0
 * }}
 */
export function measureCasualness(transcript) {
  const text = (transcript ?? '').trim()
  if (!text) return { hits: [], casualCount: 0, sentences: 0, politeRatio: null, ratio: 0 }

  const hits = countCasualWords(text.replace(/\s+/g, ''))
  const casualCount = hits.reduce((sum, h) => sum + h.count, 0)
  const { sentences, ratio: politeRatio } = politeEndings(text)

  const wordPart = clamp01(1 - casualCount * CASUAL.PENALTY_PER_WORD)
  const ratio =
    (1 - CASUAL.POLITE_SHARE) * wordPart + CASUAL.POLITE_SHARE * (politeRatio ?? 0)

  return { hits, casualCount, sentences, politeRatio, ratio }
}
