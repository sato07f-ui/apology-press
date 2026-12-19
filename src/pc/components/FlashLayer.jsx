// フラッシュ演出。担当：C
// 仕様：docs/要件定義書.md §7.2
import { useEffect, useRef, useState } from 'react'
import styles from './FlashLayer.module.css'
import { playShutterBurst } from '../sound/shutter'

const MAX_FULL_FLASHES_PER_SEC = 3
const MIN_FULL_FLASH_INTERVAL_MS = 1000 / MAX_FULL_FLASHES_PER_SEC

/**
 * 全画面の明滅は 1 秒に 3 回まで（光過敏への配慮）。それ以上は画面端のストロボで量を見せる。
 * @param {{ intensity: number, soundEnabled?: boolean }} props  0〜1。お辞儀の角度が深いほど大きくする
 */
export default function FlashLayer({ intensity = 0, soundEnabled = true }) {
  const clamped = Math.max(0, Math.min(0.25, Number.isFinite(intensity) ? intensity : 0))//これがシャッター頻度。最小値を暫定的に
  //0.25にしていますほんとうは1。intensityが有限値であるかつ0~1であれば、その値にセットされる

  const [fullActive, setFullActive] = useState(false)
  const [edgeActive, setEdgeActive] = useState(false)
  const [edgeOpacity, setEdgeOpacity] = useState(0)

  const lastFullFlashAtRef = useRef(0)
  const timersRef = useRef([])

  useEffect(() => {
    const clearAllTimers = () => {
      timersRef.current.forEach((id) => clearTimeout(id))
      timersRef.current = []
    }

    const triggerFlash = (level) => {
      const now = performance.now()
      const canFullFlash = now - lastFullFlashAtRef.current >= MIN_FULL_FLASH_INTERVAL_MS

      if (canFullFlash) {
        lastFullFlashAtRef.current = now
        setFullActive(true)
        const t = setTimeout(() => setFullActive(false), 85)
        timersRef.current.push(t)
      } else {
        // 1秒3回を超えた分は画面端ストロボで連写感を出す
        setEdgeOpacity(Math.min(0.95, 0.35 + level * 0.6))
        setEdgeActive(true)
        const t = setTimeout(() => {
          setEdgeActive(false)
          setEdgeOpacity(0)
        }, 70)
        timersRef.current.push(t)
      }

      if (soundEnabled) {
        playShutterBurst(level)
      }
    }

    // intensity 0〜1 に応じて発火間隔を変える（通常時はゆっくり、深いお辞儀で連写）
    const intervalMs = Math.max(110, Math.round(1600 - clamped * 1450))
    let cancelled = false

    const scheduleNext = () => {
      if (cancelled) return
      const jitter = intervalMs * (0.65 + Math.random() * 0.7)
      const id = setTimeout(() => {
        if (cancelled) return
        // 強度が低いときは空振りも混ぜて自然な記者会見の空気にする
        if (Math.random() < 0.25 + clamped * 0.75) {
          triggerFlash(clamped)
        }
        scheduleNext()
      }, jitter)
      timersRef.current.push(id)
    }

    scheduleNext()

    return () => {
      cancelled = true
      clearAllTimers()
    }
  }, [clamped, soundEnabled])

  return (
    <div className={styles.layer} aria-hidden="true">
      <div
        className={`${styles.fullFlash} ${fullActive ? styles.fullFlashActive : ''}`}
      />
      <div
        className={`${styles.edgeStrobe} ${edgeActive ? styles.edgeStrobeActive : ''}`}
        style={{ opacity: edgeActive ? edgeOpacity : 0 }}
      />
    </div>
  )
}