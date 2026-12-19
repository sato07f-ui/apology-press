/* oxlint-disable no-unused-vars -- 雛形のため引数が未使用。実装したらこの行を消す */
// 会見中画面。担当：C
// 仕様：docs/要件定義書.md §3.2（PRESS）、§7.1〜7.2

/**
 * @param {{
 *   name: string,
 *   scandal: string,
 *   videoRef: import("react").RefObject<HTMLVideoElement> | null,  // B がカメラ映像を映す video 要素
 *   interimText: string,         // 字幕の途中経過
 *   latestAngle: number | null,  // 現在のお辞儀角度（フラッシュの激しさに使う）
 *   sideConnected: boolean,      // false なら警告を出す
 * }} props
 */
export default function PressScreen({ name, scandal, videoRef, interimText, latestAngle, sideConnected }) {
  // TODO(C): 実装する
  return (
    <main style={{ padding: 24 }}>
      <h1>会見中画面</h1>
      <p>（担当 C が実装）</p>
    </main>
  )
}
