// マイクの音量と発話区間。担当：B
// 仕様：docs/要件定義書.md §4.4

/** 音量を測る間隔（ミリ秒）。約 30 回/秒 */
const SAMPLE_INTERVAL_MS = 33

/**
 * マイクの音量を測り始める。約 30 回/秒で onSample を呼ぶ。
 * 外付けマイクを Windows の「既定の録音デバイス」にしておけば、それが使われる。
 *
 * @param {{
 *   onSample: (sample: { t: number, rms: number }) => void,
 *   onSpeakingChange?: (speaking: boolean, t: number) => void,  // ステップ 4 で実装
 * }} handlers
 * @returns {Promise<{ stop: () => void, deviceLabel: string }>}
 */
export async function startAudioMeter(handlers) {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      // 自動音量調整を切る。オンのままだと小さい声も大きくされ、声の大きさで採点できない
      autoGainControl: false,
      // 会場の騒音対策としてノイズ除去は残す
      noiseSuppression: true,
      // このページ自身が鳴らす音（シャッター音）をマイクが拾わないようにする
      echoCancellation: true,
    },
    video: false,
  })

  // マイクの音を AnalyserNode に流す。スピーカーにはつながないので、自分の声は聞こえない
  const audioContext = new AudioContext()
  await audioContext.resume() // ボタンを押した直後なら再生が許可されている
  const source = audioContext.createMediaStreamSource(stream)
  const analyser = audioContext.createAnalyser()
  analyser.fftSize = 2048 // 一度に読む波形の長さ（約 43ms 分）
  source.connect(analyser)

  const buffer = new Float32Array(analyser.fftSize)

  const timer = setInterval(() => {
    // 波形（-1〜1 の値の列）を読み、RMS（二乗平均の平方根）＝音の大きさを出す
    analyser.getFloatTimeDomainData(buffer)
    let sum = 0
    for (const v of buffer) sum += v * v
    const rms = Math.sqrt(sum / buffer.length)

    handlers.onSample({ t: Date.now(), rms })
  }, SAMPLE_INTERVAL_MS)

  return {
    deviceLabel: stream.getAudioTracks()[0].label,
    stop: () => {
      clearInterval(timer)
      stream.getTracks().forEach((track) => track.stop())
      audioContext.close()
    },
  }
}
