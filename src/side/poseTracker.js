// 骨格推定とお辞儀角度の計算。担当：A
// 仕様：docs/要件定義書.md §4.1
import { PoseLandmarker } from '@mediapipe/tasks-vision'
import { createVisionTask, MODEL_PATHS } from '../shared/mediapipe.js'
import { ANGLE_SMOOTHING, SEND_RATE_HZ } from '../config/bow.js'
/**

 * 骨格推定を始める。角度を計算するたびに onAngle を呼ぶ。
 * 角度 = visiliyが高い方の肩と腰を使用して計算（直立 0°、水平 90°）。
 * config/bow.js の ANGLE_SMOOTHING で平滑化する。
 *
 * @param {HTMLVideoElement} video
 * @param {{
 *   onAngle: (angle: number | null, confidence: number) => void,
 *   onLandmarks?: (landmarks: object[] | null) => void,  // 骨格を画面に描く用
 * }} handlers
 * @returns {Promise<{ stop: () => void }>}
 */
export async function startPoseTracker(video, handlers) {
  //MediaPipeの初期化(共通関数を使用)
  const { task: poseLandmarker } = await createVisionTask(
    PoseLandmarker,
    MODEL_PATHS.pose,
    {
      runningMode: 'VIDEO'
    }
  )

  //骨格推定の感覚
  const interval = 1000 / SEND_RATE_HZ

  let nextTime = 0
  let lastVideoTime = -1
  let smoothedAngle = null
  let animationId
  let stopped = false

  //骨格推定の繰り返し処理
  function detect(now) {
    if (stopped) return

    animationId = requestAnimationFrame(detect)

    // カメラ映像の準備ができていない場合は処理しない
    if (video.readyState < 2) return

    // 同じ映像フレームの重複処理を防止
    if (video.currentTime === lastVideoTime) return

    // 骨格推定の頻度を制御
    if (now < nextTime) return

    if (nextTime === 0 || now - nextTime >= interval) {
      nextTime = now
    }

    nextTime += interval
    lastVideoTime = video.currentTime

    // 骨格推定を実行
    const result = poseLandmarker.detectForVideo(video, now)
    const landmarks = result.landmarks[0]

    // 人物が検出できなかった場合
    if (!landmarks) {
      smoothedAngle = null
      handlers.onAngle(null, 0)
      handlers.onLandmarks?.(null)
      return
    }

    // 骨格情報を画面側に渡す
    handlers.onLandmarks?.(landmarks)

    // 左右の肩と腰を取得
    const leftShoulder = landmarks[11]
    const rightShoulder = landmarks[12]
    const leftHip = landmarks[23]
    const rightHip = landmarks[24]

    // visibilityの高い肩を選択
    const shoulder =
      leftShoulder.visibility >= rightShoulder.visibility
        ? leftShoulder
        : rightShoulder

    // visibilityの高い腰を選択
    const hip =
      leftHip.visibility >= rightHip.visibility
        ? leftHip
        : rightHip

    // 映像の縦横比を考慮して座標差を計算
    const dx = Math.abs(shoulder.x - hip.x) * video.videoWidth
    const dy = Math.abs(shoulder.y - hip.y) * video.videoHeight

    // 鉛直方向からのお辞儀角度を計算（0〜90度）
    const angle = Math.atan2(dx, dy) * (180 / Math.PI)

    // 指数移動平均による角度の平滑化
    if (smoothedAngle === null) {
      smoothedAngle = angle
    } else {
      smoothedAngle =
        ANGLE_SMOOTHING * angle +
        (1 - ANGLE_SMOOTHING) * smoothedAngle
    }

    // 肩と腰のvisibilityの低い方を信頼度として使用
    const confidence = Math.min(
      shoulder.visibility,
      hip.visibility
    )

    // 角度と信頼度を画面側に渡す
    handlers.onAngle(smoothedAngle, confidence)
  }

  // 骨格推定を開始
  animationId = requestAnimationFrame(detect)

  return {
    // 骨格推定を停止
    stop() {
      if (stopped) return

      stopped = true
      cancelAnimationFrame(animationId)
      poseLandmarker.close()
    },
  }
}

