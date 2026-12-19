// 音声認識の字幕。担当：C
// 仕様：docs/要件定義書.md §7.1
import styles from './Subtitle.module.css'

/**
 * @param {{ text: string }} props
 */
export default function Subtitle({ text }) {
  const trimmed = (text ?? '').trim()
  if (!trimmed) return null

  return (
    <div className={styles.wrap} role="status" aria-live="polite">
      <p className={styles.caption}>{trimmed}</p>
    </div>
  )
}