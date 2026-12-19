// ランキングの読み書き（localStorage）。担当：D
// 仕様：docs/要件定義書.md §5.4

export const STORAGE_KEY = 'apology-press:ranking'

/**
 * @typedef {{ name: string, total: number, title: string, playedAt: number }} RankingEntry
 */

/** @returns {RankingEntry[]} 許し度の高い順 */
export function loadRanking() {
  // TODO(D): 実装する
  return []
}

/**
 * 結果を保存し、今回の順位（1 始まり）を返す。
 * @param {RankingEntry} entry
 * @returns {number}
 */
export function saveResult(entry) {
  // TODO(D): 実装する
  void entry
  return 1
}

/** ランキングを全部消す（運営用） */
export function resetRanking() {
  // TODO(D): 実装する
}
