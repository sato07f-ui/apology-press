// 内蔵カメラの起動。担当：B

/**
 * カメラを開く（映像を受け取れる状態にする）。映すのは attachCamera。
 * 起動には 1〜5 秒ほどかかるので、/pc では画面を開いたときに 1 回だけ開き、会見ごとに使い回す（#37）。
 * 映像だけを使う（音声は audioMeter.js が外付けマイクから別に取る）。
 *
 * @returns {Promise<{
 *   stream: MediaStream,
 *   width: number,
 *   height: number,
 *   isLive: () => boolean,  // まだ使えるか（カメラが抜かれるなどで止まっていないか）
 *   close: () => void,      // カメラを止める
 * }>}
 */
export async function openCamera() {
  // ブラウザにカメラの使用許可を求める。初回はダイアログが出る。
  // width / height は「できればこのサイズで」という希望で、カメラが対応していなければ近いサイズになる。
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
    audio: false,
  })
  const { width = 0, height = 0 } = stream.getVideoTracks()[0].getSettings()

  return {
    stream,
    width,
    height,
    isLive: () => stream.getVideoTracks().some((track) => track.readyState === 'live'),
    // トラックを止めないと、カメラのランプが点いたままになる
    close: () => stream.getTracks().forEach((track) => track.stop()),
  }
}

/**
 * 開いたカメラの映像を video 要素に映す。
 * @param {HTMLVideoElement} video
 * @param {MediaStream} stream openCamera の stream
 */
export async function attachCamera(video, stream) {
  video.srcObject = stream
  // iOS などでは playsInline がないと全画面再生になる。muted は自動再生の制限を避けるため。
  video.playsInline = true
  video.muted = true
  await video.play()
}

/**
 * カメラを開いて video 要素に映す（openCamera ＋ attachCamera）。stop でカメラも止める。
 * 使い回さなくてよいところ（/debug/sensors）用。
 *
 * @param {HTMLVideoElement} video
 * @returns {Promise<{ stop: () => void, width: number, height: number }>}
 */
export async function startCamera(video) {
  const camera = await openCamera()
  try {
    await attachCamera(video, camera.stream)
  } catch (error) {
    camera.close()
    throw error
  }
  return {
    width: camera.width,
    height: camera.height,
    stop: () => {
      camera.close()
      video.srcObject = null
    },
  }
}

/**
 * getUserMedia のエラーを、画面に出せる日本語にする。
 * @param {unknown} error
 * @returns {string}
 */
export function describeMediaError(error) {
  const name = error instanceof Error ? error.name : ''
  switch (name) {
    case 'NotAllowedError':
      return '使用が許可されていません。アドレスバーの左のアイコンから許可してください'
    case 'NotFoundError':
      return 'デバイスが見つかりません。接続を確認してください'
    case 'NotReadableError':
      return 'ほかのアプリが使用中です。Zoom や Teams などを閉じてください'
    default:
      return `起動できませんでした（${name || String(error)}）`
  }
}
