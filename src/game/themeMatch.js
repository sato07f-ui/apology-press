// 【検証中・パターン3】不祥事のテーマに沿って謝っているか。担当：D
// 設定：config/scoring.js の THEME。今は /debug/scoring で比べるだけで、合計点には入れていない。
// 純粋な関数。画面やセンサーに依存させないこと。
//
// B 案（文字の並びの重なり）：不祥事の文から漢字・カタカナ・数字の 2 文字の並びを取り出し、
// そのうち何割が文字起こしに出てくるかを見る。不祥事ごとのキーワードを手で用意しなくてよい。
// 例：「図書館で借りた本を3か月返さなかった」→ 図書・書館・3カ・カ月

import { THEME } from '../config/scoring.js'

const clamp01 = (v) => Math.min(1, Math.max(0, v))

/** 内容を表す文字（漢字・カタカナ・数字・長音）の続き */
const CONTENT_RUN = /[\u4E00-\u9FFF々〆ヶ\u30A1-\u30FAー0-9]+/g

/**
 * 表記ゆれをそろえる。全角英数字を半角に、「か月・ヵ月・ヶ月」を「カ月」に。
 * @param {string} text
 */
function normalize(text) {
  return (text ?? '')
    .normalize('NFKC')
    .replace(/[かヵヶケ]月/g, 'カ月')
    .replace(/[\s、。，．,.!?！？「」『』（）()]/g, '')
}

/** 文の中の、内容を表す文字の 2 文字の並び（重なりなし・順番どおり） */
function contentBigrams(text) {
  const bigrams = new Set()
  for (const run of normalize(text).match(CONTENT_RUN) ?? []) {
    for (let i = 0; i + 1 < run.length; i++) bigrams.add(run.slice(i, i + 2))
  }
  return [...bigrams]
}

/**
 * 文字起こしが、その回の不祥事にどれだけ触れているかを測る。
 *
 * @param {string} transcript 認識した文章
 * @param {string} scandal その回の不祥事の文
 * @returns {{
 *   matched: string[],        // 文字起こしに出てきた 2 文字の並び
 *   missed: string[],         // 出てこなかった 2 文字の並び
 *   coverage: number | null,  // 出てきた割合（0〜1）。不祥事の文から並びが取れなければ null
 *   ratio: number,            // 0〜1。COVERAGE_ZERO 以下で 0、COVERAGE_FULL 以上で 1、その間は直線
 * }}
 */
export function measureThemeMatch(transcript, scandal) {
  const bigrams = contentBigrams(scandal)
  if (bigrams.length === 0) return { matched: [], missed: [], coverage: null, ratio: 0 }

  const text = normalize(transcript)
  const matched = bigrams.filter((b) => text.includes(b))
  const missed = bigrams.filter((b) => !text.includes(b))
  const coverage = matched.length / bigrams.length
  const ratio = clamp01(
    (coverage - THEME.COVERAGE_ZERO) / (THEME.COVERAGE_FULL - THEME.COVERAGE_ZERO),
  )
  return { matched, missed, coverage, ratio }
}
