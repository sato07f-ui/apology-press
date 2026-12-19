// シャッター音の再生。担当：C
// 仕様：docs/要件定義書.md §7.2
// ※ public/sounds/ に効果音を追加したら docs/CREDITS.md に記録する

const SOUND_FILES = [
  '/sounds/shutter-1.mp3',
  '/sounds/shutter-2.mp3',
]

/** @type {HTMLAudioElement[][]} */
const pools = SOUND_FILES.map((src) =>
  Array.from({ length: 3 }, () => {
    const audio = new Audio(src)
    audio.preload = 'auto'
    return audio
  })
)

let mutedByMissingFiles = false

/**
 * 短いシャッター音を複数重ねて鳴らす
 * @param {number} intensity 0〜1
 */
export function playShutterBurst(intensity = 0.5) {
  if (mutedByMissingFiles || typeof Audio === 'undefined') return

  const level = Math.max(0, Math.min(1, Number.isFinite(intensity) ? intensity : 0.5))
  const layers = level >= 0.75 ? 3 : level >= 0.35 ? 2 : 1

  for (let i = 0; i < layers; i += 1) {
    const poolIndex = Math.floor(Math.random() * pools.length)
    const pool = pools[poolIndex]
    const audio = pool.find((el) => el.paused || el.ended) ?? pool[0]

    try {
      audio.currentTime = 0
      audio.volume = Math.min(1, 0.25 + level * 0.55)
      audio.playbackRate = 0.94 + Math.random() * 0.12
      const delay = i === 0 ? 0 : 25 + Math.floor(Math.random() * 55)

      setTimeout(() => {
        const promise = audio.play()
        if (promise && typeof promise.catch === 'function') {
          promise.catch((err) => {
            // 音声ファイル未配置（404等）や自動再生ブロック時は静かにフォールバック
            if (err?.name === 'NotSupportedError') {
              mutedByMissingFiles = true
            }
          })
        }
      }, delay)
    } catch {
      // 再生失敗時は演出全体を止めない
    }
  }
}