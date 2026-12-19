// 表情の取得（MediaPipe FaceLandmarker の blendshapes）。担当：B
// 仕様：docs/要件定義書.md §4.5

/**
 * 表情の解析を始める。約 10 回/秒で onSample を呼ぶ。
 *
 * @param {HTMLVideoElement} video
 * @param {(sample: { t: number, detected: boolean, smile: number, browInnerUp: number }) => void} onSample
 * @returns {Promise<{ stop: () => void }>}
 */
export async function startFaceTracker(video, onSample) {
  // TODO(B): shared/mediapipe.js の getVisionFileset と MODEL_PATHS.face を使う
  // smile = (mouthSmileLeft + mouthSmileRight) / 2
  void video
  void onSample
  return { stop: () => {} }
}
