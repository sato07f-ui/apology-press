// 会見中にセンサーをまとめて動かし、記録を集める。担当：B
// データの形：docs/ディレクトリ構成.md §4.1
// 角度・音量・表情のように何度も届く値は useRef に溜める（state に入れない）。

/**
 * @param {{ videoRef: import('react').RefObject<HTMLVideoElement> }} options
 * @returns {{
 *   start: (info: { name: string, scandal: string }) => void,
 *   stop: (endReason: 'bow' | 'timeout') => object,  // §4.1 の「会見の記録」を返す
 *   interimText: string,                            // 字幕の途中経過
 *   latestAngle: number | null,                     // 現在のお辞儀角度（演出用）
 * }}
 */
export function usePressSession(options) {
  // TODO(B): camera / faceTracker / audioMeter / speech / useSideConnection をまとめる
  void options
  return {
    start: () => {},
    stop: () => null,
    interimText: '',
    latestAngle: null,
  }
}
