// 会見中にセンサーをまとめて動かし、記録を集める。担当：B
// データの形：docs/ディレクトリ構成.md §4.1
// 角度・音量・表情のように何度も届く値は useRef に溜める（state に入れない）。

import { useCallback, useEffect, useRef, useState } from 'react'
import { openMicrophone, startAudioMeter } from '../sensors/audioMeter.js'
import { attachCamera, describeMediaError, openCamera } from '../sensors/camera.js'
import { acquireDevice, releaseDevice } from '../sensors/deviceRef.js'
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
  // カメラとマイク。開く処理の Promise を入れておき、画面を開いている間は会見ごとに使い回す（#37）
  const cameraRef = useRef(null)
  const microphoneRef = useRef(null)
  // 画面の表示に使うものだけ state にする
  const [recording, setRecording] = useState(false)
  const [interimText, setInterimText] = useState('')
  const [sensorError, setSensorError] = useState(null)

  /** 動いているセンサーをすべて止める */
  const stopSensors = useCallback(() => {
    stoppersRef.current.forEach((stopSensor) => stopSensor())
    stoppersRef.current = []
  }, [])

  // マイク・カメラ・表情解析は起動に数秒かかるので、画面を開いたらすぐに準備しておく（#37）。
  // 使用許可のダイアログも、体験する人が来る前（準備のとき）に出る。
  // 失敗しても会見の開始時にもう一度やり直すので、ここでは警告だけ出す。
  // 記録するのは会見中だけ（start〜stop）。準備しておくだけでは何も記録しない
  useEffect(() => {
    const warn = (what) => (error) =>
      console.warn(`[usePressSession] ${what}の準備に失敗しました。会見の開始時にやり直します`, error)

    acquireDevice(microphoneRef, openMicrophone).catch(warn('マイク'))
    if (videoRef) {
      acquireDevice(cameraRef, openCamera).catch(warn('カメラ'))
      preloadFaceTracker().catch(warn('表情解析'))
    }
    // 画面を離れたら、カメラとマイクを止める（ランプが消える）
    return () => {
      releaseDevice(microphoneRef)
      releaseDevice(cameraRef)
    }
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
    // マイクは画面を開いたときに開いてあるので、ふつうはすぐ測り始められる。
    // 開けていなかったときはここで開く。待ち時間（許可ダイアログなど）があるので、終わるのを待たずに start は戻る
    acquireDevice(microphoneRef, openMicrophone)
      .then((microphone) => {
        if (!isCurrent()) return null // 待っている間に stop された
        return startAudioMeter(
          {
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
          },
          microphone,
        )
      })
      .then((meter) => {
        if (!meter) return
        // 起動を待っている間に stop されていたら、すぐ止める（測るのを止めるだけで、マイクは止めない）
        if (!isCurrent()) {
          meter.stop()
          return
        }
        logTiming('マイクの起動')
        stoppersRef.current.push(meter.stop)
      })
      .catch((error) => setSensorError(`マイク：${describeMediaError(error)}`))

    // --- カメラと表情 ---
    // 表情解析はカメラの映像が必要なので、カメラ → 表情の順に始める。
    // カメラはマイクと同じく、画面を開いたときに開いてある。ここでは会見画面の video 要素に映すだけ
    const video = videoRef?.current
    if (!video) {
      console.warn('[usePressSession] video 要素がないため、カメラと表情解析は使いません')
      return
    }
    acquireDevice(cameraRef, openCamera)
      .then(async (camera) => {
        if (!isCurrent()) return null
        await attachCamera(video, camera.stream)
        if (!isCurrent()) return null
        logTiming('カメラの起動')
        // 止めるときは映すのをやめるだけ。カメラは次の会見でも使うので止めない
        stoppersRef.current.push(() => {
          video.srcObject = null
        })
        return startFaceTracker(video, (sample) => {
          if (!isCurrent()) return
          logTiming('表情の最初のデータ')
          session.faceSamples.push(sample)
        })
      })
      .then((face) => {
        if (!face) return // 途中で中止した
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
