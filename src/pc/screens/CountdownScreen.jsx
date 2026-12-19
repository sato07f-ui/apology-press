/* oxlint-disable no-unused-vars -- 雛形のため引数が未使用。実装したらこの行を消す */
// 開始前画面（不祥事の発表とカウントダウン）。担当：C
// 仕様：docs/要件定義書.md §3.2（COUNTDOWN）

/**
 * @param {{
 *   name: string,
 *   scandal: string,
 *   onDone: () => void,  // カウントダウンが終わったら呼ぶ
 * }} props
 */
export default function CountdownScreen({ name, scandal, onDone }) {
  // TODO(C): 実装する
  return (
    <main style={{ padding: 24 }}>
      <h1>開始前画面（不祥事の発表とカウントダウン）</h1>
      <p>（担当 C が実装）</p>
    </main>
  )
}
