// 謝罪ワードの照合。担当：D
// 仕様：docs/要件定義書.md §5.2
// 純粋な関数。画面やセンサーに依存させないこと。

/**
 * @param {string} transcript 認識した文章
 * @returns {{ total: number, matched: { word: string, points: number }[] }}
 */
export function matchWords(transcript) {
  // TODO(D): config/words.js の辞書で照合する（同じ言葉は MAX_COUNT_PER_WORD 回まで）
  void transcript
  return { total: 0, matched: [] }
}
