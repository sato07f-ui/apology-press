// 骨格推定とお辞儀角度の計算。担当：A
// 仕様：docs/要件定義書.md §4.1

/**
 * 骨格推定を始める。角度を計算するたびに onAngle を呼ぶ。
 * 角度 = 肩の中点と腰の中点を結んだ線が、鉛直方向から何度傾いているか（直立 0°、水平 90°）。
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
  // TODO(A): shared/mediapipe.js の getVisionFileset と MODEL_PATHS.pose を使う
  void video
  void handlers
  return { stop: () => {} }
}
