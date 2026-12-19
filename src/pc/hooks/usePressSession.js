// 会見中にセンサーをまとめて動かし、記録を集める。担当：B
// データの形：docs/ディレクトリ構成.md §4.1
// 角度・音量・表情のように何度も届く値は useRef に溜める（state に入れない）。

import { useCallback, useEffect, useRef, useState } from 'react'
import { startAudioMeter } from '../sensors/audioMeter.js'
import { describeMediaError } from '../sensors/camera.js'
import { startSpeech } from '../sensors/speech.js'

/**
 * 空の「会見の記録」を作る。形は docs/ディレクトリ構成.md §4.1 と一致させること。
 * @param {{ name: string, scandal: string }} info
 * @param {number} startedAt
 */
export function createEmptySession({ name, scandal }, startedAt) {
  return {
    name,
    scandal,
    startedAt,
    endedAt: null,
    endReason: null,

    bowSamples: [], // { t, angle }          ステップ 12 でつなぐ
    audioSamples: [], // { t, rms }
    speakingSegments: [], // { start, end }
    faceSamples: [], // { t, detected, smile, browInnerUp }  ステップ 11 でつなぐ
    transcript: '', // 確定した認識結果をつなげたもの
  }
}

/**
 * @param {{ videoRef: import('react').RefObject<HTMLVideoElement> }} options
 * @returns {{
 *   start: (info: { name: string, scandal: string }) => void,
 *   stop: (endReason: 'bow' | 'timeout') => object | null,  // §4.1 の「会見の記録」を返す
 *   recording: boolean,                                    // 記録中かどうか
 *   interimText: string,                                   // 字幕の途中経過
 *   sensorError: string | null,                            // センサーが起動できなかったときのメッセージ
 *   latestAngle: number | null,                            // 現在のお辞儀角度（ステップ 12）
 * }}
 */
export function usePressSession(options) {
  void options // videoRef はステップ 11（表情）で使う

  // 記録中の会見。センサーから何度も書き足すので ref に入れる
  const sessionRef = useRef(null)
  // 動いているセンサーを止める関数の一覧
  const stoppersRef = useRef([])
  // 画面の表示に使うものだけ state にする
  const [recording, setRecording] = useState(false)
  const [interimText, setInterimText] = useState('')
  const [sensorError, setSensorError] = useState(null)

  /** 動いているセンサーをすべて止める */
  const stopSensors = useCallback(() => {
    stoppersRef.current.forEach((stopSensor) => stopSensor())
    stoppersRef.current = []
  }, [])

  const start = useCallback((info) => {
    if (sessionRef.current) return // 記録中なら何もしない（二重に始めない）
    const session = createEmptySession(info, Date.now())
    sessionRef.current = session
    setRecording(true)
    setInterimText('')
    setSensorError(null)

    // この会見の記録中かどうか。stop したあとに遅れて届いたデータを捨てるために使う
    const isCurrent = () => sessionRef.current === session

    // --- 音声認識 ---
    const speech = startSpeech({
      onInterim: (text) => isCurrent() && setInterimText(text),
      onFinal: (text) => {
        if (!isCurrent()) return
        session.transcript += text // 日本語なので区切りは入れずにつなげる
        setInterimText('')
      },
      onError: (message) => setSensorError(`音声認識：${message}`),
    })
    stoppersRef.current.push(speech.stop)

    // --- 音量と発話区間 ---
    // マイクの起動は待ち時間がある（許可ダイアログなど）ので、終わるのを待たずに start は戻る
    startAudioMeter({
      onSample: (sample) => isCurrent() && session.audioSamples.push(sample),
      onSpeakingChange: (speaking, t) => {
        if (!isCurrent()) return
        if (speaking) {
          session.speakingSegments.push({ start: t, end: null }) // 終わりは黙ったときに入れる
        } else {
          const last = session.speakingSegments.at(-1)
          if (last) last.end = t
        }
      },
    })
      .then((meter) => {
        // 起動を待っている間に stop されていたら、すぐ止める
        if (!isCurrent()) {
          meter.stop()
          return
        }
        stoppersRef.current.push(meter.stop)
      })
      .catch((error) => setSensorError(`マイク：${describeMediaError(error)}`))
  }, [])

  const stop = useCallback(
    (endReason) => {
      const session = sessionRef.current
      if (!session) return null // 記録していないのに止めた

      // 先にセンサーを止める。音量メーターは止めるときに、喋っている途中の区間を閉じてくれる
      stopSensors()
      sessionRef.current = null
      setRecording(false)
      setInterimText('')

      // 配列もコピーして返す（返したあとに中身が書き換わらないように）
      return {
        ...session,
        bowSamples: [...session.bowSamples],
        audioSamples: [...session.audioSamples],
        speakingSegments: session.speakingSegments.map((s) => ({ ...s })),
        faceSamples: [...session.faceSamples],
        endedAt: Date.now(),
        endReason,
      }
    },
    [stopSensors],
  )

  // 画面を離れたら（コンポーネントが消えたら）センサーを止める
  useEffect(() => stopSensors, [stopSensors])

  return {
    start,
    stop,
    recording,
    interimText,
    sensorError,
    latestAngle: null,
  }
}
