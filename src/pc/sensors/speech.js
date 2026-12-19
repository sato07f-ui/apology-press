// 音声認識（Web Speech API）。担当：B
// 仕様：docs/要件定義書.md §4.4
// Chrome では音声が Google のサーバーに送られて認識される（インターネットが必要）。

/** Chrome は webkit 付きの名前でしか提供していない */
const SpeechRecognition = window.SpeechRecognition ?? window.webkitSpeechRecognition

/** このブラウザで音声認識が使えるか */
export const isSpeechSupported = Boolean(SpeechRecognition)

/**
 * 音声認識を始める（ja-JP）。stop() を呼ぶまで、途中で止まっても自動で再開する。
 *
 * @param {{
 *   onInterim?: (text: string) => void,           // 途中経過（字幕用）。確定したら '' が届く
 *   onFinal?: (text: string, t: number) => void,  // 確定した文
 *   onError?: (message: string) => void,
 *   onRestart?: () => void,                       // 自動で再開したとき（確認用）
 *   onEnd?: () => void,                           // 完全に止まったとき（stop() か、再開できないエラー）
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
  recognition.interimResults = true // 確定する前の途中経過も受け取る

  // true になったら、onend で再開しない
  let stopped = false
  // 直前に network エラーが起きたか（起きていたら、再開を少し待つ）
  let networkError = false

  recognition.onresult = (event) => {
    // event.results は、この認識を始めてからの結果がすべて入った配列。
    // event.resultIndex から後ろが今回新しく届いた（または更新された）分
    let interim = ''
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i]
      // result[0] が最も確からしい候補
      if (result.isFinal) {
        handlers.onFinal?.(result[0].transcript, Date.now())
      } else {
        // 確定していない結果は、喋るにつれて書き換わっていく
        interim += result[0].transcript
      }
    }
    handlers.onInterim?.(interim)
  }

  recognition.onerror = (event) => {
    // no-speech（しばらく無音）と aborted（stop() による中断）はよくあることなので、エラー扱いしない
    if (event.error === 'no-speech' || event.error === 'aborted') return
    // マイクが使えない系のエラーは、再開しても同じエラーが続くだけなので止める
    if (event.error === 'not-allowed' || event.error === 'audio-capture' || event.error === 'service-not-allowed') {
      stopped = true
    }
    if (event.error === 'network') networkError = true
    handlers.onError?.(describeSpeechError(event.error))
  }

  recognition.onend = () => {
    handlers.onInterim?.('') // 途中経過が残っていたら消す
    if (stopped) {
      handlers.onEnd?.()
      return
    }
    // Chrome は無音が続いたり時間が経ったりすると勝手に止まるので、すぐ再開する。
    // ただしネットワークが切れているときは、すぐ再開しても同じエラーが続くので 1 秒待つ
    const delay = networkError ? 1000 : 0
    networkError = false
    setTimeout(() => {
      // 待っている間に stop() されたら再開しない。
      // 認識はもう止まっているので onend は二度と来ない。ここで onEnd を呼んで完了を知らせる
      if (stopped) {
        handlers.onEnd?.()
        return
      }
      recognition.start()
      handlers.onRestart?.()
    }, delay)
  }

  recognition.start()

  return {
    stop: () => {
      stopped = true
      recognition.stop()
    },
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
    case 'service-not-allowed':
      return '音声認識サービスが使えません（ブラウザの設定を確認してください）'
    case 'audio-capture':
      return 'マイクが見つかりません'
    case 'network':
      return 'ネットワークエラー（インターネット接続を確認してください）'
    default:
      return `音声認識のエラー（${code}）`
  }
}
