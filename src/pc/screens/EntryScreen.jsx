/* oxlint-disable no-unused-vars -- 雛形のため引数が未使用。実装したらこの行を消す */
// 名前入力画面。担当：C
// 仕様：docs/要件定義書.md §3.2（ENTRY）、§3.4（名前の入力制限）

/**
 * @param {{
 *   onSubmit: (name: string) => void,  // 空欄なら DEFAULT_NAME を入れて呼ぶ。文字数は NAME_MAX_LENGTH まで
 * }} props
 */
export default function EntryScreen({ onSubmit }) {
  // TODO(C): 実装する
  return (
    <main style={{ padding: 24 }}>
      <h1>名前入力画面</h1>
      <p>（担当 C が実装）</p>
    </main>
  )
}
