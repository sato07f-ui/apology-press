// 謝罪ワードの照合。担当：D
// 仕様：docs/要件定義書.md §5.2
// 純粋な関数。画面やセンサーに依存させないこと。

import { MAX_COUNT_PER_WORD, WORDS } from '../config/words.js'

// 長い言葉から先に照合する（「深く反省」を「反省」より先に）
const SORTED_WORDS = [...WORDS].sort((a, b) => b.word.length - a.word.length)

/**
 * @param {string} transcript 認識した文章
 * @returns {{ total: number, matched: { word: string, points: number, count: number }[] }}
 *   points はその言葉で入った点（MAX_COUNT_PER_WORD 回まで）、count は実際に言った回数
 */
export function matchWords(transcript) {
  let rest = (transcript ?? '').replace(/\s+/g, '')
  const matched = []
  let total = 0

  for (const { word, points: unit } of SORTED_WORDS) {
    let count = 0
    let index = rest.indexOf(word)
    while (index !== -1) {
      count += 1
      // 照合済みの部分は塗りつぶし、短い言葉で二重に数えないようにする
      rest = rest.slice(0, index) + '\u0000'.repeat(word.length) + rest.slice(index + word.length)
      index = rest.indexOf(word)
    }
    if (count === 0) continue
    const points = Math.min(count, MAX_COUNT_PER_WORD) * unit
    matched.push({ word, points, count })
    total += points
  }

  return { total, matched }
}
