// スマホ画面（/side）。担当：A
// 仕様：docs/要件定義書.md §3.3
// 接続状態・カメラ映像・骨格・現在の角度を表示し、角度を PC に送り続ける。
import { useEffect, useRef, useState } from 'react'
import { DrawingUtils, PoseLandmarker } from '@mediapipe/tasks-vision'
import { connectSocket } from '../shared/socket.js'
import { bowMessage, MSG, ROLE } from '../shared/messages.js'
import { startPoseTracker } from './poseTracker.js'

export default function SideApp() {
  // カメラ映像と骨格描画用の要素
  const videoRef = useRef(null)
  const canvasRef = useRef(null)

  // 接続状態・現在の角度
  const [connected, setConnected] = useState(false)
  const [pcConnected, setPcConnected] = useState(false)
  const [angle, setAngle] = useState(null)

  // エラーメッセージの管理
  const [error, setError] = useState('')

   useEffect(() => {
    const video = videoRef.current
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const drawingUtils = new DrawingUtils(ctx)

    let stream
    let tracker

    // 独自追加：画面を離れた後の処理を防止
    let disposed = false

    // WebSocketに接続
    const socket = connectSocket(ROLE.SIDE, {
      onStatusChange(status) {
        if (disposed) return

        setConnected(status)

        // サーバー切断時はPC接続状態もリセット
        if (!status) {
          setPcConnected(false)
        }
      },

      // PCの接続状態を取得
      onMessage(msg) {
        if (disposed) return

        if (msg?.type === MSG.PRESENCE) {
          setPcConnected(msg.pc)
        }
      },
    })

    // カメラと骨格推定を開始
    async function start() {
      try {
        // 背面カメラを優先して取得
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
          },
          audio: false,
        })

            // 独自追加：カメラ取得中に画面を離れた場合の処理
       if (disposed) {
          stream.getTracks().forEach((track) => track.stop())
          return
        }

        // カメラ映像を表示
        video.srcObject = stream
        await video.play()


        if (disposed) return
      } catch (err) {
        // カメラ取得エラーの表示
        if (disposed) return

        console.error('カメラ起動エラー:', err)
        setError('カメラを起動できません。権限やHTTPS接続を確認してください。')
        return
      }

      try {
        // 骨格推定を開始
        tracker = await startPoseTracker(video, {
          // 角度と信頼度を取得
          onAngle(currentAngle, confidence) {
            if (disposed) return

            // 現在の角度を画面に反映
            setAngle(currentAngle)

            // PCに角度・信頼度・計測時刻を送信
            socket.send(bowMessage(currentAngle, confidence))
          },

          // カメラ映像の上に骨格を描画
          onLandmarks(landmarks) {
            if (disposed) return

            // カメラ映像と描画領域のサイズを合わせる
            if (
              canvas.width !== video.videoWidth ||
              canvas.height !== video.videoHeight
            ) {
              canvas.width = video.videoWidth
              canvas.height = video.videoHeight
            }

            // 前回の骨格描画を消去
            ctx.clearRect(0, 0, canvas.width, canvas.height)

            // 人物が検出されていない場合は描画しない
            if (!landmarks) return

            // 全身の骨格を線で描画
            drawingUtils.drawConnectors(
              landmarks,
              PoseLandmarker.POSE_CONNECTIONS,
              {
                color: '#00FF00',
                lineWidth: 4,
              }
            )

            // 各関節を点で描画
            drawingUtils.drawLandmarks(landmarks, {
              color: '#FF0000',
              radius: 4,
            })
          },
        })

        // 初期化中に画面を離れた場合の停止処理
        if (disposed) {
          tracker.stop()
        }
      } catch (err) {
        // MediaPipeの初期化エラーを表示
        if (disposed) return

        console.error('骨格推定エラー:', err)
        setError('骨格推定を開始できませんでした。')
      }
    }

    // ページを開いたら自動起動
    start()

    // 画面を離れた際の終了処理
    return () => {
      disposed = true

      // 骨格推定の停止
      tracker?.stop()

      // WebSocketの切断
      socket.close()

      // カメラの停止
      stream?.getTracks().forEach((track) => track.stop())
      video.srcObject = null

      // 描画用リソースの解放
      drawingUtils.close()
    }
  }, [])

  return (
    <main style={{ padding: 24 }}>
      <h1>スマホ：横カメラ</h1>

      {/* サーバーの接続状態 */}
      <p>
        サーバー：
        {connected ? '🟢 接続済み' : '🔴 接続待ち'}
      </p>

      {/* PCの接続状態 */}
      <p>
        PC：
        {pcConnected ? '🟢 接続済み' : '🔴 未接続'}
      </p>

      {/*エラーメッセージの表示 */}
      {error && <p style={{ color: 'red' }}>{error}</p>}

      {/* カメラ映像と骨格の表示 */}
      <div style={{ position: 'relative', width: '100%' }}>
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          style={{
            width: '100%',
            height: 'auto',
            display: 'block',
          }}
        />

        <canvas
          ref={canvasRef}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
          }}
        />
      </div>

      {/* 現在のお辞儀角度 */}
      {/* 独自追加：人物未検出時は --° を表示 */}
      <h2>
        現在の角度：
        {angle === null ? '--°' : `${angle.toFixed(1)}°`}
      </h2>
    </main>
  )
}


