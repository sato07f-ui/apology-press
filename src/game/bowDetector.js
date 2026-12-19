// お辞儀の判定。担当：D
// 仕様：docs/要件定義書.md §4.2、データの形：docs/ディレクトリ構成.md §4.2
// 純粋な関数。画面やセンサーに依存させないこと。

/**
 * 角度の列から、最も深かった 1 回のお辞儀を取り出す。
 *
 * @param {{ t: number, angle: number | null }[]} samples
 * @returns {{ startAt: number | null, peakAt: number | null, endAt: number | null, maxAngle: number, validDurationMs: number }}
 */
export function detectBow(samples) {
  // TODO(D): config/bow.js のしきい値を使って実装する
  void samples
  return { startAt: null, peakAt: null, endAt: null, maxAngle: 0, validDurationMs: 0 }
}
