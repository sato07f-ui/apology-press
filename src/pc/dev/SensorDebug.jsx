// センサーの確認用ページ（/debug/sensors）。担当：B
// 開発中だけ使う。センサーの出力をそのまま表示して、動いているかを目で確かめる。
// 本番の画面（screens/）とは関係ないので、見た目にはこだわらない。

import { useEffect, useRef, useState } from 'react'
import { describeMediaError, startCamera } from '../sensors/camera.js'
import styles from './SensorDebug.module.css'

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

      <section className={styles.panel}>
        <h2>マイク（音量・発話区間）</h2>
        <p className={styles.todo}>ステップ 3〜4 で実装</p>
      </section>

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
