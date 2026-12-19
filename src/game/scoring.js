// 採点。担当：D
// 仕様：docs/要件定義書.md §5、データの形：docs/ディレクトリ構成.md §4.1（入力）・§4.3（出力）
// 純粋な関数。画面やセンサーに依存させないこと。

/**
 * 会見の記録から採点結果を作る。
 *
 * @param {object} session docs/ディレクトリ構成.md §4.1 の「会見の記録」
 * @returns {object} docs/ディレクトリ構成.md §4.3 の「採点結果」
 */
export function scoreSession(session) {
  // TODO(D): detectBow・matchWords と config/scoring.js を使って実装する
  void session
  return {
    total: 0,
    title: '炎上不可避',
    breakdown: { bowDepth: 0, bowDuration: 0, words: 0, voice: 0, face: 0 },
    bow: { startAt: null, peakAt: null, endAt: null, maxAngle: 0, validDurationMs: 0 },
    matchedWords: [],
  }
}
