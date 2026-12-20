// マイクの音量と発話区間。担当：B
// 仕様：docs/要件定義書.md §4.4

import {
  SPEAKING_END_RMS,
  SPEAKING_SILENCE_MS,
  SPEAKING_START_MS,
  SPEAKING_START_RATIO,
  SPEAKING_START_RMS,
} from '../../config/audio.js'

/** 音量を測る間隔（ミリ秒）。約 30 回/秒 */
const SAMPLE_INTERVAL_MS = 33

/**
 * 音量の列から「喋り始めた」「黙った」を判定する。
 * マイクに依存しない純粋なロジックなので、数値を入れるだけで動作を確かめられる。
 *
 * - 喋り始め：直近 SPEAKING_START_MS の間に、START_RMS 以上のサンプルが SPEAKING_START_RATIO の割合以上あり、
 *   今のサンプルも START_RMS 以上のとき。声の大きさは音節ごとに上下するので、「ずっと超えていたら」だと
 *   話していても判定されないことが多かった（#38）。
 * - 黙った：喋っている間、END_RMS 未満が SPEAKING_SILENCE_MS 続いたとき。
 *
 * 通知する時刻は、判定が確定した時刻ではなく、実際に喋り始めた／最後に声が出ていた時刻。
 * （喋り始めは直近の中で最初に START_RMS を超えた時刻、黙ったのは最後に END_RMS 以上だった時刻にさかのぼる）
 *
 * @param {(speaking: boolean, t: number) => void} onChange
 * @returns {{ update: (t: number, rms: number) => void, flush: () => void }}
 */
export function createSpeakingDetector(onChange) {
  let speaking = false
  let recent = [] // 喋っていない間の、直近 START_MS のサンプル { t, loud }
  let watchingSince = null // 喋っていない状態で、サンプルを見始めた時刻
  let lastLoudAt = null // 最後に END_RMS 以上だった時刻

  const update = (t, rms) => {
    if (!speaking) {
      const loud = rms >= SPEAKING_START_RMS
      watchingSince ??= t
      recent.push({ t, loud })
      recent = recent.filter((s) => t - s.t < SPEAKING_START_MS)

      // 見始めてから START_MS 経っていないと、直近の割合を正しく出せない（サンプルが少なすぎる）
      if (!loud || t - watchingSince < SPEAKING_START_MS) return
      const loudCount = recent.filter((s) => s.loud).length
      if (loudCount / recent.length < SPEAKING_START_RATIO) return

      speaking = true
      lastLoudAt = t
      onChange(true, recent.find((s) => s.loud).t)
    } else {
      if (rms >= SPEAKING_END_RMS) {
        lastLoudAt = t
      } else if (t - lastLoudAt >= SPEAKING_SILENCE_MS) {
        speaking = false
        recent = []
        watchingSince = null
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
 * マイクを開く（使用許可・音を読む AnalyserNode の準備）。測るのは startAudioMeter。
 * 起動には 1〜3 秒ほどかかるので、/pc では画面を開いたときに 1 回だけ開き、会見ごとに使い回す（#37）。
 * 外付けマイクを Windows の「既定の録音デバイス」にしておけば、それが使われる。
 *
 * @returns {Promise<{
 *   audioContext: AudioContext,
 *   analyser: AnalyserNode,
 *   deviceLabel: string,
 *   isLive: () => boolean,  // まだ使えるか（マイクが抜かれるなどで止まっていないか）
 *   close: () => void,      // マイクを止める
 * }>}
 */
export async function openMicrophone() {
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

  // マイクの音を AnalyserNode に流す。スピーカーにはつながないので、自分の声は聞こえない。
  // 画面を開いた直後（まだクリックやキー操作がない）に作ると、AudioContext は止まった状態（suspended）で
  // 作られる。動かすのは startAudioMeter（会見の開始時）で行う
  const audioContext = new AudioContext()
  const source = audioContext.createMediaStreamSource(stream)
  const analyser = audioContext.createAnalyser()
  analyser.fftSize = 2048 // 一度に読む波形の長さ（約 43ms 分）
  source.connect(analyser)

  return {
    audioContext,
    analyser,
    deviceLabel: stream.getAudioTracks()[0].label,
    isLive: () => stream.getAudioTracks().some((track) => track.readyState === 'live'),
    close: () => {
      stream.getTracks().forEach((track) => track.stop())
      // AudioContext は 2 回 close するとエラーになるので、閉じていないときだけ
      if (audioContext.state !== 'closed') audioContext.close()
    },
  }
}

/**
 * マイクの音量を測り始める。約 30 回/秒で onSample を呼ぶ。
 *
 * @param {{
 *   onSample: (sample: { t: number, rms: number }) => void,
 *   onSpeakingChange?: (speaking: boolean, t: number) => void,  // 喋り始めた（true）／黙った（false）
 * }} handlers
 * @param {Awaited<ReturnType<typeof openMicrophone>>} [microphone]
 *   openMicrophone で開いたマイク。渡したときは使い回し、stop してもマイクは止めない。
 *   渡さないときは、ここで開いて stop で止める（/debug/sensors 用）。
 * @returns {Promise<{ stop: () => void, deviceLabel: string }>}
 */
export async function startAudioMeter(handlers, microphone) {
  const mic = microphone ?? (await openMicrophone())
  const { audioContext, analyser } = mic

  // 止まっていたら動かす。会見はキー操作のあとに始まるので、ここでは動かすことが許可されている。
  // 動き出すまでの一瞬は音量 0 が記録されるだけなので、待たない
  //（許可されていないと resume は終わらないまま待たされるため、await すると測り始められなくなる）
  if (audioContext.state !== 'running') {
    audioContext.resume().catch((error) => console.warn('[audioMeter] AudioContext を動かせません', error))
  }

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
    deviceLabel: mic.deviceLabel,
    stop: () => {
      clearInterval(timer)
      detector.flush()
      if (!microphone) mic.close() // 自分で開いたマイクだけ止める
    },
  }
}
