// 音声認識（Web Speech API）。担当：B
// 仕様：docs/要件定義書.md §4.4

/**
 * 音声認識を始める（ja-JP、途中結果あり）。
 *
 * @param {{
 *   onInterim?: (text: string) => void,   // 途中経過（字幕用）
 *   onFinal?: (text: string, t: number) => void,  // 確定した文
 * }} handlers
 * @returns {{ stop: () => void }}
 */
export function startSpeech(handlers) {
  // TODO(B): webkitSpeechRecognition を使う。途中で止まったら自動で再開する
  void handlers
  return { stop: () => {} }
}
