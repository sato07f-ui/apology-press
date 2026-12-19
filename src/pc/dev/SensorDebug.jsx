// センサーの確認用ページ（/debug/sensors）。担当：B
// 開発中だけ使う。センサーの出力をそのまま表示して、動いているかを目で確かめる。
// 本番の画面（screens/）とは関係ないので、見た目にはこだわらない。

import { FaceLandmarker } from '@mediapipe/tasks-vision'
import { useEffect, useRef, useState } from 'react'
import { SPEAKING_END_RMS, SPEAKING_START_RMS } from '../../config/audio.js'
import { createVisionTask, MODEL_PATHS } from '../../shared/mediapipe.js'
import { usePressSession } from '../hooks/usePressSession.js'
import { useSideConnection } from '../hooks/useSideConnection.js'
import { startAudioMeter } from '../sensors/audioMeter.js'
import { describeMediaError, startCamera } from '../sensors/camera.js'
import { startFaceTracker } from '../sensors/faceTracker.js'
import { isSpeechSupported, startSpeech } from '../sensors/speech.js'
import styles from './SensorDebug.module.css'

/**
 * スマホとの接続と、届いた角度の確認。ページを開いている間ずっとつないでいる。
 * 中継サーバー（server/wsRelay.js）が動いていないと、ずっと「未接続」のまま。
 */
function SidePanel() {
  const countsRef = useRef({ total: 0, rejected: 0 }) // 1 秒間に届いた数と、捨てた数
  const [rate, setRate] = useState({ total: 0, rejected: 0 })

  const { connected, receiving, latestAngle } = useSideConnection((sample) => {
    countsRef.current.total += 1
    if (sample.angle === null) countsRef.current.rejected += 1
  })

  useEffect(() => {
    const timer = setInterval(() => {
      setRate(countsRef.current)
      countsRef.current = { total: 0, rejected: 0 }
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <section className={styles.panel}>
      <h2>スマホの角度</h2>
      <p className={connected ? styles.speaking : styles.silent}>{connected ? '● スマホ接続中' : '○ スマホ未接続'}</p>
      <p className={receiving ? styles.speaking : styles.silent}>
        {receiving ? '● 角度が届いている' : '○ 角度が届いていない（画面オフ・カメラ起動中など）'}
      </p>
      <p>現在の角度：{latestAngle === null ? '—（検出できない、または信頼度が低い）' : `${latestAngle.toFixed(1)}°`}</p>
      <p>
        受信：{rate.total} 回/秒（うち使わなかった角度：{rate.rejected} 回）
      </p>
      <p className={styles.todo}>信頼度のしきい値は src/config/bow.js の MIN_POSE_CONFIDENCE</p>
    </section>
  )
}

/** 記録を表示用に要約する。配列は件数と最初の 1 件だけにする（全部出すと長すぎるため） */
const summarizeSession = (session) =>
  Object.fromEntries(
    Object.entries(session).map(([key, value]) =>
      Array.isArray(value) ? [key, `${value.length} 件　例：${JSON.stringify(value[0] ?? null)}`] : [key, value],
    ),
  )

/** usePressSession で「会見の記録」が作れるかを確かめる */
function SessionPanel() {
  const videoRef = useRef(null)
  const session = usePressSession({ videoRef })
  const [lastRecord, setLastRecord] = useState(null)

  const handleStart = () => {
    setLastRecord(null)
    session.start({ name: 'テスト', scandal: '確認用ページで記録を試した' })
  }

  const handleStop = () => setLastRecord(session.stop('timeout'))

  return (
    <section className={styles.panel}>
      <h2>会見の記録</h2>
      <div className={styles.buttons}>
        <button onClick={handleStart}>記録開始</button>
        <button onClick={handleStop}>記録終了</button>
      </div>
      <p>{session.recording ? '● 記録中（喋ってみてください）' : '○ 停止中'}</p>
      <p>
        スマホ：{session.sideConnected ? '接続中' : '未接続'}　角度：
        {session.latestAngle === null ? '—' : `${session.latestAngle.toFixed(1)}°`}
      </p>
      {session.sensorError && <p>エラー：{session.sensorError}</p>}
      {session.recording && (
        <p>
          字幕：<span className={styles.interim}>{session.interimText || '—'}</span>
        </p>
      )}
      {/* usePressSession がこの video 要素にカメラを映す。start の時点で画面にある必要があるので常に置いておく */}
      <video ref={videoRef} className={styles.videoSmall} />
      {lastRecord && <pre className={styles.pre}>{JSON.stringify(summarizeSession(lastRecord), null, 2)}</pre>}
      <p className={styles.todo}>つないでいるもの：音量・発話区間・音声認識・表情・スマホの角度（記録中に届いた分が bowSamples に入る）</p>
    </section>
  )
}

/** 0〜1 の値を横棒で表示する */
function Bar({ label, value }) {
  return (
    <div className={styles.barRow}>
      <span className={styles.barLabel}>{label}</span>
      <div className={styles.meter}>
        <div className={styles.meterBar} style={{ width: `${value * 100}%` }} />
      </div>
      <span>{value.toFixed(2)}</span>
    </div>
  )
}

/**
 * 表情の確認。カメラの枠とは別に、自分でカメラを起動する
 * （Chrome は同じカメラを複数の場所で同時に使える）。
 */
function FacePanel() {
  const videoRef = useRef(null)
  const runningRef = useRef(null) // { camera, face }
  const countRef = useRef(0) // 1 秒間に届いたサンプル数を数える
  const [status, setStatus] = useState('停止中')
  const [sample, setSample] = useState({ detected: false, smile: 0, browInnerUp: 0 })
  const [rate, setRate] = useState(0)

  const handleStart = async () => {
    if (runningRef.current) return
    setStatus('起動中…（初回はモデルの読み込みに数秒かかる）')
    let camera = null
    try {
      camera = await startCamera(videoRef.current)
      const face = await startFaceTracker(videoRef.current, (s) => {
        countRef.current += 1
        setSample(s)
      })
      runningRef.current = { camera, face }
      setStatus(`動作中（${face.delegate}）`)
    } catch (error) {
      camera?.stop() // 表情解析の起動に失敗したら、起動済みのカメラも止める
      console.error(error)
      setStatus(describeMediaError(error))
    }
  }

  const handleStop = () => {
    runningRef.current?.face.stop()
    runningRef.current?.camera.stop()
    runningRef.current = null
    setStatus('停止中')
  }

  // 1 秒ごとに「実際に何回/秒で届いているか」を表示する
  useEffect(() => {
    const timer = setInterval(() => {
      setRate(countRef.current)
      countRef.current = 0
    }, 1000)
    return () => {
      clearInterval(timer)
      runningRef.current?.face.stop()
      runningRef.current?.camera.stop()
    }
  }, [])

  return (
    <section className={styles.panel}>
      <h2>表情</h2>
      <div className={styles.buttons}>
        <button onClick={handleStart}>開始</button>
        <button onClick={handleStop}>停止</button>
      </div>
      <p>
        {status}　{rate} 回/秒　{sample.detected ? '顔：検出中' : '顔：見つからない'}
      </p>
      <Bar label="笑み（smile）" value={sample.smile} />
      <Bar label="困り眉（browInnerUp）" value={sample.browInnerUp} />
      <video ref={videoRef} className={styles.videoSmall} />
    </section>
  )
}

/** MediaPipe（wasm とモデル）が読み込めるかだけを確かめる */
function MediaPipePanel() {
  const [status, setStatus] = useState('未実行')

  const handleTest = async () => {
    setStatus('読み込み中…')
    const startedAt = performance.now()
    try {
      const { task, delegate } = await createVisionTask(FaceLandmarker, MODEL_PATHS.face, {
        runningMode: 'VIDEO',
      })
      const ms = Math.round(performance.now() - startedAt)
      setStatus(`成功：${delegate} で動作（${ms} ms）`)
      task.close() // 確かめるだけなので、すぐ片付ける
    } catch (error) {
      console.error(error)
      setStatus(`失敗：${error instanceof Error ? error.message : String(error)}`)
    }
  }

  return (
    <section className={styles.panel}>
      <h2>MediaPipe（読み込みテスト）</h2>
      <div className={styles.buttons}>
        <button onClick={handleTest}>FaceLandmarker を読み込む</button>
      </div>
      <p>{status}</p>
      <p className={styles.todo}>2 回目以降は wasm がキャッシュされるので速くなる</p>
    </section>
  )
}

function SpeechPanel() {
  const speechRef = useRef(null)
  const [status, setStatus] = useState(isSpeechSupported ? '停止中' : 'このブラウザは非対応です')
  const [finals, setFinals] = useState([]) // 確定した文 { t, text }
  const [interim, setInterim] = useState('') // 途中経過
  const [restartCount, setRestartCount] = useState(0)

  const handleStart = () => {
    if (speechRef.current) return
    setFinals([])
    setRestartCount(0)
    setStatus('認識中…（喋ってみてください）')
    speechRef.current = startSpeech({
      onInterim: setInterim,
      onFinal: (text, t) => setFinals((prev) => [...prev, { t, text }]),
      onError: (message) => setStatus(`エラー：${message}`),
      onRestart: () => setRestartCount((n) => n + 1),
      onEnd: () => {
        speechRef.current = null
        setStatus((prev) => (prev.startsWith('エラー') ? prev : '停止しました'))
      },
    })
  }

  const handleStop = () => speechRef.current?.stop()

  useEffect(() => () => speechRef.current?.stop(), [])

  return (
    <section className={styles.panel}>
      <h2>音声認識</h2>
      <div className={styles.buttons}>
        <button onClick={handleStart} disabled={!isSpeechSupported}>
          開始
        </button>
        <button onClick={handleStop}>停止</button>
      </div>
      <p>
        {status}（自動再開：{restartCount} 回）
      </p>
      <p>
        途中経過：<span className={styles.interim}>{interim || '—'}</span>
      </p>
      <ol>
        {finals.map((f) => (
          <li key={f.t}>
            {new Date(f.t).toLocaleTimeString()}：{f.text}
          </li>
        ))}
      </ol>
    </section>
  )
}

/** メーターが振り切れる RMS。普通の声で 0.02〜0.2 くらい */
const METER_MAX_RMS = 0.3
/** RMS → メーター上の位置（%） */
const toMeterPercent = (rms) => `${Math.min(rms / METER_MAX_RMS, 1) * 100}%`

function MicPanel() {
  const meterRef = useRef(null)
  const speakingStartRef = useRef(null) // 喋り始めた時刻（区間を閉じるまで覚えておく）
  const [status, setStatus] = useState('停止中')
  const [rms, setRms] = useState(0)
  const [speaking, setSpeaking] = useState(false)
  const [segments, setSegments] = useState([]) // 直近の発話区間 { start, end }

  const handleSpeakingChange = (isSpeaking, t) => {
    setSpeaking(isSpeaking)
    if (isSpeaking) {
      speakingStartRef.current = t
    } else {
      const segment = { start: speakingStartRef.current, end: t }
      setSegments((prev) => [segment, ...prev].slice(0, 5))
    }
  }

  const handleStart = async () => {
    if (meterRef.current) return
    setStatus('起動中…')
    setSegments([])
    try {
      const meter = await startAudioMeter({
        // 確認用ページなので、30 回/秒そのまま state に入れて表示する
        // （本番の usePressSession では ref に溜める）
        onSample: (sample) => setRms(sample.rms),
        onSpeakingChange: handleSpeakingChange,
      })
      meterRef.current = meter
      setStatus(`動作中：${meter.deviceLabel}`)
    } catch (error) {
      setStatus(describeMediaError(error))
    }
  }

  const handleStop = () => {
    meterRef.current?.stop()
    meterRef.current = null
    setRms(0)
    setStatus('停止中')
  }

  useEffect(() => () => meterRef.current?.stop(), [])

  return (
    <section className={styles.panel}>
      <h2>マイク（音量・発話区間）</h2>
      <div className={styles.buttons}>
        <button onClick={handleStart}>開始</button>
        <button onClick={handleStop}>停止</button>
      </div>
      <p>{status}</p>
      <p>
        RMS：{rms.toFixed(3)}
        <span className={speaking ? styles.speaking : styles.silent}>{speaking ? '● 発話中' : '○ 無音'}</span>
      </p>
      <div className={styles.meter}>
        <div className={styles.meterBar} style={{ width: toMeterPercent(rms) }} />
        {/* しきい値の目印：赤＝喋り始め（START）、黄＝黙った（END） */}
        <div className={styles.meterMark} style={{ left: toMeterPercent(SPEAKING_START_RMS), background: 'red' }} />
        <div className={styles.meterMark} style={{ left: toMeterPercent(SPEAKING_END_RMS), background: 'yellow' }} />
      </div>
      <p className={styles.todo}>
        赤線＝喋り始め（{SPEAKING_START_RMS}）、黄線＝黙った（{SPEAKING_END_RMS}）。値は src/config/audio.js
      </p>
      <ol>
        {segments.map((s) => (
          <li key={s.start}>
            {new Date(s.start).toLocaleTimeString()} から {((s.end - s.start) / 1000).toFixed(1)} 秒
          </li>
        ))}
      </ol>
    </section>
  )
}

function CameraPanel() {
  const videoRef = useRef(null)
  // startCamera が返す { stop } を覚えておく。画面の表示には使わないので state ではなく ref
  const cameraRef = useRef(null)
  const [status, setStatus] = useState('停止中')

  const handleStart = async () => {
    if (cameraRef.current) return // 二重起動を防ぐ
    setStatus('起動中…')
    try {
      const camera = await startCamera(videoRef.current)
      cameraRef.current = camera
      setStatus(`動作中（${camera.width}×${camera.height}）`)
    } catch (error) {
      setStatus(describeMediaError(error))
    }
  }

  const handleStop = () => {
    cameraRef.current?.stop()
    cameraRef.current = null
    setStatus('停止中')
  }

  // ページを離れたらカメラを止める
  useEffect(() => () => cameraRef.current?.stop(), [])

  return (
    <section className={styles.panel}>
      <h2>カメラ</h2>
      <div className={styles.buttons}>
        <button onClick={handleStart}>開始</button>
        <button onClick={handleStop}>停止</button>
      </div>
      <p>{status}</p>
      <video ref={videoRef} className={styles.video} />
    </section>
  )
}

export default function SensorDebug() {
  return (
    <main className={styles.root}>
      <h1 className={styles.title}>センサー確認用ページ（開発用）</h1>

      <CameraPanel />

      <MicPanel />

      <SpeechPanel />

      <MediaPipePanel />

      <FacePanel />

      <SessionPanel />

      <SidePanel />
    </main>
  )
}
