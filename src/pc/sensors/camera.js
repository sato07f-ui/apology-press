// 内蔵カメラの起動。担当：B

/**
 * カメラを起動して video 要素に映す。
 * @param {HTMLVideoElement} video
 * @returns {Promise<{ stop: () => void }>}
 */
export async function startCamera(video) {
  // TODO(B): getUserMedia({ video: { width: 1280, height: 720 }, audio: false }) で起動する
  void video
  return { stop: () => {} }
}
