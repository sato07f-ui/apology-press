/* oxlint-disable no-unused-vars -- 雛形のため引数が未使用。実装したらこの行を消す */
// 結果画面。担当：C
// 仕様：docs/要件定義書.md §3.2（RESULT）、§5.3

/**
 * @param {{
 *   name: string,
 *   result: object,     // docs/ディレクトリ構成.md §4.3 の「採点結果」
 *   rank: number,       // 今回の順位（1 始まり）
 *   onDone: () => void, // 待機画面に戻るときに呼ぶ
 * }} props
 */
export default function ResultScreen({ name, result, rank, onDone }) {
  // TODO(C): 実装する
  return (
    <main style={{ padding: 24 }}>
      <h1>結果画面</h1>
      <p>（担当 C が実装）</p>
    </main>
  )
}
