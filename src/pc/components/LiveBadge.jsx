// LIVE マークと現在時刻。担当：C
// 仕様：docs/要件定義書.md §7.1
import { useEffect, useState } from 'react'
import styles from './LiveBadge.module.css'

function formatTime(date) {
  return date.toLocaleTimeString('ja-JP', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

export default function LiveBadge() {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date())
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className={styles.wrapper} aria-label="生放送中">
      <span className={styles.badge}>
        <span className={styles.dot} aria-hidden="true" />
        LIVE
      </span>
      <time className={styles.clock}>{formatTime(now)}</time>
    </div>
  )
}