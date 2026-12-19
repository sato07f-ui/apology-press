// ランキングの読み書き（localStorage）。担当：D
// 仕様：docs/要件定義書.md §5.4

import { RANKING_MAX_ENTRIES } from '../config/app.js'

export const STORAGE_KEY = 'apology-press:ranking'

/**
 * @typedef {{ name: string, total: number, title: string, playedAt: number }} RankingEntry
 */

/** 許し度の高い順。同点なら先に遊んだ人が上 */
function sortEntries(list) {
  return [...list].sort((a, b) => b.total - a.total || a.playedAt - b.playedAt)
}

function save(entries) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries))
  } catch {
    // 容量オーバーや無効化されている場合は保存しない（ゲームは続ける）
  }
}

/** @returns {RankingEntry[]} 許し度の高い順 */
export function loadRanking() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const data = raw ? JSON.parse(raw) : []
    return Array.isArray(data) ? sortEntries(data) : []
  } catch {
    return []
  }
}

/**
 * 結果を保存し、今回の順位（1 始まり）を返す。
 * 保存するのは上位 RANKING_MAX_ENTRIES 件まで。順位は切り捨て前の全体で数える。
 * @param {RankingEntry} entry
 * @returns {number}
 */
export function saveResult(entry) {
  const record = { ...entry, playedAt: entry.playedAt ?? Date.now() }
  const entries = sortEntries([...loadRanking(), record])
  save(entries.slice(0, RANKING_MAX_ENTRIES))
  return entries.indexOf(record) + 1
}

/** ランキングを全部消す（運営用） */
export function resetRanking() {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // 消せなくても続ける
  }
}
