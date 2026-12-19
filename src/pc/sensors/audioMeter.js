// マイクの音量と発話区間。担当：B
// 仕様：docs/要件定義書.md §4.4

import {
  SPEAKING_END_RMS,
  SPEAKING_SILENCE_MS,
  SPEAKING_START_MS,
  SPEAKING_START_RMS,
} from '../../config/audio.js'

/** 音量を測る間隔（ミリ秒）。約 30 回/秒 */
const SAMPLE_INTERVAL_MS = 33

/**
 * 音量の列から「喋り始めた」「黙った」を判定する。
 * マイクに依存しない純粋なロジックなので、数値を入れるだけで動作を確かめられる。
 *
 * 通知する時刻は、判定が確定した時刻ではなく、実際に喋り始めた／最後に声が出ていた時刻。
 * （喋り始めは 100ms、黙ったのは 600ms 遅れて確定するため、その分をさかのぼる）
 *
 * @param {(speaking: boolean, t: number) => void} onChange
 * @returns {{ update: (t: number, rms: number) => void, flush: () => void }}
 */
export function createSpeakingDetector(onChange) {
  let speaking = false
  let loudSince = null // START_RMS 以上になった時刻（喋り始めの候補）
  let lastLoudAt = null // 最後に END_RMS 以上だった時刻

  const update = (t, rms) => {
    if (!speaking) {
      if (rms < SPEAKING_START_RMS) {
        loudSince = null // 一瞬の音だったので候補を捨てる
        return
      }
      loudSince ??= t
      if (t - loudSince >= SPEAKING_START_MS) {
        speaking = true
        lastLoudAt = t
        onChange(true, loudSince)
      }
    } else {
      if (rms >= SPEAKING_END_RMS) {
        lastLoudAt = t
      } else if (t - lastLoudAt >= SPEAKING_SILENCE_MS) {
        speaking = false
        loudSince = null
        onChange(false, lastLoudAt)
      }
    }
  }

  // 計測を止めるときに、喋っている途中なら区間を閉じる
  const flush = () => {
    if (speaking) {
      speaking = false
      onChange(false, lastLoudAt)
    }
  }

  return { update, flush }
}

/**
 * マイクの音量を測り始める。約 30 回/秒で onSample を呼ぶ。
 * 外付けマイクを Windows の「既定の録音デバイス」にしておけば、それが使われる。
 *
 * @param {{
 *   onSample: (sample: { t: number, rms: number }) => void,
 *   onSpeakingChange?: (speaking: boolean, t: number) => void,  // 喋り始めた（true）／黙った（false）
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
  const detector = createSpeakingDetector((speaking, t) => handlers.onSpeakingChange?.(speaking, t))

  const timer = setInterval(() => {
    // 波形（-1〜1 の値の列）を読み、RMS（二乗平均の平方根）＝音の大きさを出す
    analyser.getFloatTimeDomainData(buffer)
    let sum = 0
    for (const v of buffer) sum += v * v
    const rms = Math.sqrt(sum / buffer.length)

    const t = Date.now()
    handlers.onSample({ t, rms })
    detector.update(t, rms)
  }, SAMPLE_INTERVAL_MS)

  return {
    deviceLabel: stream.getAudioTracks()[0].label,
    stop: () => {
      clearInterval(timer)
      detector.flush()
      stream.getTracks().forEach((track) => track.stop())
      audioContext.close()
    },
  }
}
