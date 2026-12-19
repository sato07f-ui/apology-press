// マイクの音量と発話区間。担当：B
// 仕様：docs/要件定義書.md §4.4

/**
 * マイクの音量を測り始める。約 30 回/秒で onSample を呼ぶ。
 * getUserMedia では autoGainControl: false を指定する（声の大きさを正しく比べるため）。
 *
 * @param {{
 *   onSample: (sample: { t: number, rms: number }) => void,
 *   onSpeakingChange?: (speaking: boolean, t: number) => void,
 * }} handlers
 * @returns {Promise<{ stop: () => void }>}
 */
export async function startAudioMeter(handlers) {
  // TODO(B): Web Audio API の AnalyserNode で RMS を取る
  void handlers
  return { stop: () => {} }
}
