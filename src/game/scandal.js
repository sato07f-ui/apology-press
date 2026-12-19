// 不祥事の選択。担当：D
// 仕様：docs/要件定義書.md §7.3

import { SCANDALS } from '../config/scandals.js'

/**
 * 不祥事をランダムに 1 つ選ぶ。
 * @param {string} [previous] 直前の不祥事（同じものが続かないようにする）
 * @returns {string}
 */
export function pickScandal(previous) {
  const candidates = SCANDALS.length > 1 ? SCANDALS.filter((s) => s !== previous) : SCANDALS
  return candidates[Math.floor(Math.random() * candidates.length)]
}
