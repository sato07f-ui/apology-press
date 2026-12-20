// 会見中にセンサーをまとめて動かし、記録を集める。担当：B
// データの形：docs/ディレクトリ構成.md §4.1
// 角度・音量・表情のように何度も届く値は useRef に溜める（state に入れない）。

import { useCallback, useEffect, useRef, useState } from 'react'
import { startAudioMeter } from '../sensors/audioMeter.js'
import { describeMediaError, startCamera } from '../sensors/camera.js'
import { preloadFaceTracker, startFaceTracker } from '../sensors/faceTracker.js'
import { startSpeech } from '../sensors/speech.js'
import { useSideConnection } from './useSideConnection.js'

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

    bowSamples: [], // { t, angle }   信頼度が低い角度は angle: null
    audioSamples: [], // { t, rms }
    speakingSegments: [], // { start, end }
    faceSamples: [], // { t, detected, smile, browInnerUp, yaw, pitch, roll, noseX, noseY, gazeX }
    transcript: '', // 確定した認識結果をつなげたもの
  }
}

/**
 * 開発中だけ、会見の開始から各センサーの最初のデータが届くまでの時間をコンソールに出す（#37）。
 * 同じ名前は 1 回だけ出す。
 * @param {number} startedAt
 */
function createTimingLogger(startedAt) {
  const logged = new Set()
  return (label) => {
    if (!import.meta.env.DEV || logged.has(label)) return
    logged.add(label)
    console.info(`[sensor-timing] ${label}：会見の開始から ${Date.now() - startedAt}ms`)
  }
}

/**
 * @param {{
 *   videoRef: import('react').RefObject<HTMLVideoElement> | null,
 *   onAngle?: (sample: { t: number, angle: number | null }) => void,
 * }} options
 *   videoRef：カメラ映像を映す video 要素。start を呼ぶ時点で画面に置かれている（ref に要素が入っている）こと。
 *             null なら、カメラと表情解析は使わない。
 *   onAngle：スマホから角度が届くたびに呼ばれる（記録中かどうかに関係なく）。D がお辞儀の判定に使う。
 * @returns {{
 *   start: (info: { name: string, scandal: string }) => void,
 *   stop: (endReason: 'bow' | 'timeout') => object | null,  // §4.1 の「会見の記録」を返す
 *   recording: boolean,                                    // 記録中かどうか
 *   interimText: string,                                   // 字幕の途中経過
 *   sensorError: string | null,                            // センサーが起動できなかったときのメッセージ
 *   sideConnected: boolean,                                // スマホがつながっているか（記録中でなくても）
 *   sideReceiving: boolean,                                // スマホから角度が届き続けているか（画面が消えると false）
 *   latestAngle: number | null,                            // 現在のお辞儀角度（表示・演出用、10 回/秒に間引き）
 *   getSpeechState: () => { speaking: boolean, lastSpeechEndAt: number | null },
 *                                                          // 今話しているか・最後に話し終えた時刻（会見の終了判定用）
 * }}
 */
export function usePressSession(options) {
  const videoRef = options?.videoRef ?? null

  // 記録中の会見。センサーから何度も書き足すので ref に入れる
  const sessionRef = useRef(null)

  // --- スマホの角度 ---
  // スマホとの接続は、会見中だけでなく画面を開いている間ずっと保つ（待機画面でも接続状態を出すため）。
  // 角度は届くたびに呼び出し側へ渡し、記録中ならその会見の記録にも書き足す。
  const onAngleRef = useRef(options?.onAngle)
  useEffect(() => {
    onAngleRef.current = options?.onAngle
  })
  const handleAngle = useCallback((sample) => {
    sessionRef.current?.bowSamples.push(sample)
    onAngleRef.current?.(sample)
  }, [])
  const { connected: sideConnected, receiving: sideReceiving, latestAngle } = useSideConnection(handleAngle)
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

  // 表情解析の準備（モデルの読み込みなど）は時間がかかるので、画面を開いたらすぐに始めておく（#37）。
  // 失敗しても、会見の開始時（startFaceTracker）にもう一度やり直すので、ここでは警告だけ出す
  useEffect(() => {
    if (!videoRef) return
    preloadFaceTracker().catch((error) =>
      console.warn('[usePressSession] 表情解析の準備に失敗しました。会見の開始時にやり直します', error),
    )
  }, [videoRef])

  const start = useCallback((info) => {
    if (sessionRef.current) return // 記録中なら何もしない（二重に始めない）
    const session = createEmptySession(info, Date.now())
    sessionRef.current = session
    setRecording(true)
    setInterimText('')
    setSensorError(null)

    // この会見の記録中かどうか。stop したあとに遅れて届いたデータを捨てるために使う
    const isCurrent = () => sessionRef.current === session
    const logTiming = createTimingLogger(session.startedAt)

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
      onSample: (sample) => {
        if (!isCurrent()) return
        logTiming('音量の最初のデータ')
        session.audioSamples.push(sample)
      },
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
        logTiming('マイクの起動')
        stoppersRef.current.push(meter.stop)
      })
      .catch((error) => setSensorError(`マイク：${describeMediaError(error)}`))

    // --- カメラと表情 ---
    // 表情解析はカメラの映像が必要なので、カメラ → 表情の順に起動する
    const video = videoRef?.current
    if (!video) {
      console.warn('[usePressSession] video 要素がないため、カメラと表情解析は使いません')
      return
    }
    startCamera(video)
      .then((camera) => {
        if (!isCurrent()) {
          camera.stop()
          return
        }
        logTiming('カメラの起動')
        stoppersRef.current.push(camera.stop)
        return startFaceTracker(video, (sample) => {
          if (!isCurrent()) return
          logTiming('表情の最初のデータ')
          session.faceSamples.push(sample)
        })
      })
      .then((face) => {
        if (!face) return // カメラの時点で中止した
        if (!isCurrent()) {
          face.stop()
          return
        }
        stoppersRef.current.push(face.stop)
      })
      .catch((error) => {
        console.error(error)
        setSensorError(`カメラ・表情：${describeMediaError(error)}`)
      })
  }, [videoRef])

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

  /**
   * 今話しているか、最後に話し終えた時刻（Date.now() の値）を返す。会見の終了判定に使う。
   * 何度も呼ばれる（100ms ごと）ので state にはせず、記録中の発話区間から毎回読み出す。
   * 記録していない・まだ一度も話していないときは { speaking: false, lastSpeechEndAt: null }。
   */
  const getSpeechState = useCallback(() => {
    const last = sessionRef.current?.speakingSegments.at(-1)
    return {
      speaking: last != null && last.end == null, // 終わりが入っていない区間＝話している途中
      lastSpeechEndAt: last?.end ?? null,
    }
  }, [])

  // 画面を離れたら（コンポーネントが消えたら）センサーを止める
  useEffect(() => stopSensors, [stopSensors])

  return {
    start,
    stop,
    recording,
    interimText,
    sensorError,
    sideConnected,
    sideReceiving,
    latestAngle,
    getSpeechState,
  }
}
