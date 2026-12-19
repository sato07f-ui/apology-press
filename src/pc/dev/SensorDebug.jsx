// センサーの確認用ページ（/debug/sensors）。担当：B
// 開発中だけ使う。センサーの出力をそのまま表示して、動いているかを目で確かめる。
// 本番の画面（screens/）とは関係ないので、見た目にはこだわらない。

import { useEffect, useRef, useState } from 'react'
import { startAudioMeter } from '../sensors/audioMeter.js'
import { describeMediaError, startCamera } from '../sensors/camera.js'
import styles from './SensorDebug.module.css'

/** メーターが振り切れる RMS。普通の声で 0.02〜0.2 くらい */
const METER_MAX_RMS = 0.3

function MicPanel() {
  const meterRef = useRef(null)
  const [status, setStatus] = useState('停止中')
  const [rms, setRms] = useState(0)

  const handleStart = async () => {
    if (meterRef.current) return
    setStatus('起動中…')
    try {
      const meter = await startAudioMeter({
        // 確認用ページなので、30 回/秒そのまま state に入れて表示する
        // （本番の usePressSession では ref に溜める）
        onSample: (sample) => setRms(sample.rms),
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
      <p>RMS：{rms.toFixed(3)}</p>
      <div className={styles.meter}>
        <div className={styles.meterBar} style={{ width: `${Math.min(rms / METER_MAX_RMS, 1) * 100}%` }} />
      </div>
      <p className={styles.todo}>発話区間はステップ 4 で実装</p>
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

      <section className={styles.panel}>
        <h2>音声認識</h2>
        <p className={styles.todo}>ステップ 5〜6 で実装</p>
      </section>

      <section className={styles.panel}>
        <h2>表情</h2>
        <p className={styles.todo}>ステップ 8 で実装</p>
      </section>

      <section className={styles.panel}>
        <h2>会見の記録</h2>
        <p className={styles.todo}>ステップ 9〜11 で実装</p>
      </section>

      <section className={styles.panel}>
        <h2>スマホの角度</h2>
        <p className={styles.todo}>ステップ 12 で実装</p>
      </section>
    </main>
  )
}
