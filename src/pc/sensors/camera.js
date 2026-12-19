// 内蔵カメラの起動。担当：B

/**
 * カメラを起動して video 要素に映す。
 * 映像だけを使う（音声は audioMeter.js が外付けマイクから別に取る）。
 *
 * @param {HTMLVideoElement} video
 * @returns {Promise<{ stop: () => void, width: number, height: number }>}
 */
export async function startCamera(video) {
  // ブラウザにカメラの使用許可を求める。初回はダイアログが出る。
  // width / height は「できればこのサイズで」という希望で、カメラが対応していなければ近いサイズになる。
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
    audio: false,
  })

  video.srcObject = stream
  // iOS などでは playsInline がないと全画面再生になる。muted は自動再生の制限を避けるため。
  video.playsInline = true
  video.muted = true
  await video.play()

  const { width = 0, height = 0 } = stream.getVideoTracks()[0].getSettings()

  return {
    width,
    height,
    stop: () => {
      // トラックを止めないと、カメラのランプが点いたままになる
      stream.getTracks().forEach((track) => track.stop())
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
