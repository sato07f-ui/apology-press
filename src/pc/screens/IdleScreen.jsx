/* oxlint-disable no-unused-vars -- 雛形のため引数が未使用。実装したらこの行を消す */
// 待機画面。担当：C
// 仕様：docs/要件定義書.md §3.2（IDLE）

/**
 * @param {{
 *   ranking: import("../../game/ranking.js").RankingEntry[],
 *   sideConnected: boolean,
 *   sideUrl: string,       // QR コードにする URL
 *   onStart: () => void,
 * }} props
 */
export default function IdleScreen({ ranking, sideConnected, sideUrl, onStart }) {
  // TODO(C): 実装する
  return (
    <main style={{ padding: 24 }}>
      <h1>待機画面</h1>
      <p>（担当 C が実装）</p>
    </main>
  )
}
