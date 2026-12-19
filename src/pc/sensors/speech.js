// 音声認識（Web Speech API）。担当：B
// 仕様：docs/要件定義書.md §4.4
// Chrome では音声が Google のサーバーに送られて認識される（インターネットが必要）。

/** Chrome は webkit 付きの名前でしか提供していない */
const SpeechRecognition = window.SpeechRecognition ?? window.webkitSpeechRecognition

/** このブラウザで音声認識が使えるか */
export const isSpeechSupported = Boolean(SpeechRecognition)

/**
 * 音声認識を始める（ja-JP）。
 * ※ ステップ 5 時点では確定した文だけを返す。途中経過と自動再開はステップ 6 で入れる。
 *
 * @param {{
 *   onInterim?: (text: string) => void,           // 途中経過（字幕用）。ステップ 6 で実装
 *   onFinal?: (text: string, t: number) => void,  // 確定した文
 *   onError?: (message: string) => void,
 *   onEnd?: () => void,                           // 認識が止まったとき
 * }} handlers
 * @returns {{ stop: () => void }}
 */
export function startSpeech(handlers) {
  if (!SpeechRecognition) {
    handlers.onError?.('このブラウザは音声認識に対応していません。Chrome を使ってください')
    return { stop: () => {} }
  }

  const recognition = new SpeechRecognition()
  recognition.lang = 'ja-JP'
  recognition.continuous = true // 1 文で止めず、聞き続ける
  recognition.interimResults = false // 確定した結果だけ受け取る

  recognition.onresult = (event) => {
    // event.results は、この認識を始めてからの結果がすべて入った配列。
    // event.resultIndex から後ろが今回新しく届いた分
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i]
      if (result.isFinal) {
        // result[0] が最も確からしい候補
        handlers.onFinal?.(result[0].transcript, Date.now())
      }
    }
  }

  recognition.onerror = (event) => handlers.onError?.(describeSpeechError(event.error))
  recognition.onend = () => handlers.onEnd?.()

  recognition.start()

  return {
    stop: () => recognition.stop(),
  }
}

/**
 * 音声認識のエラーコードを、画面に出せる日本語にする。
 * @param {string} code
 * @returns {string}
 */
function describeSpeechError(code) {
  switch (code) {
    case 'not-allowed':
      return 'マイクの使用が許可されていません'
    case 'no-speech':
      return 'しばらく声が聞こえなかったため止まりました'
    case 'audio-capture':
      return 'マイクが見つかりません'
    case 'network':
      return 'ネットワークエラー（インターネット接続を確認してください）'
    default:
      return `音声認識のエラー（${code}）`
  }
}
