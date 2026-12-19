// 速報の帯とテロップ。担当：C
// 仕様：docs/要件定義書.md §7.1
import styles from './NewsTelop.module.css'

/**
 * @param {{ name: string, scandal: string }} props
 */
export default function NewsTelop({ name, scandal }) {
  const displayName = (name ?? '').trim() || '匿名'
  const displayScandal = (scandal ?? '').trim() || '会見内容を確認中'

  return (
    <aside className={styles.telop} aria-label="速報テロップ">
      <div className={styles.breaking}>速報</div>
      <div className={styles.body}>
        <div className={styles.headline}>{displayName}氏 緊急謝罪会見</div>
        <div className={styles.subline}>疑惑：{displayScandal}</div>
      </div>
    </aside>
  )
}