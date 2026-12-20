// フラッシュ演出。担当：C
// 仕様：docs/要件定義書.md §7.2
import { useEffect, useRef, useState } from 'react'
import styles from './FlashLayer.module.css'
import { playShutterBurst } from '../sound/shutter'

const MAX_FULL_FLASHES_PER_SEC = 3
const MIN_FULL_FLASH_INTERVAL_MS = 1000 / MAX_FULL_FLASHES_PER_SEC

/**
 * 強さがこれ以上上がったら、予約済みのフラッシュを待たずに間隔を詰め直す。
 * 角度の小さな揺れ（直立時の 0〜4° など）では詰め直さないように、ある程度の幅をとる
 */
const RESCHEDULE_STEP = 0.2

/** 強さ 0〜1 → フラッシュの平均間隔（ミリ秒）。0 で約 1.6 秒、1 で約 0.15 秒 */
const intervalFor = (level) => Math.max(110, Math.round(1600 - level * 1450))

/**
 * 全画面の明滅は 1 秒に 3 回まで（光過敏への配慮）。それ以上は画面端のストロボで量を見せる。
 * @param {{ intensity: number, soundEnabled?: boolean }} props  0〜1。お辞儀の角度が深いほど大きくする
 */
export default function FlashLayer({ intensity = 0, soundEnabled = true }) {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(intensity) ? intensity : 0))

  const [fullActive, setFullActive] = useState(false)
  const [edgeActive, setEdgeActive] = useState(false)
  const [edgeOpacity, setEdgeOpacity] = useState(0)

  const lastFullFlashAtRef = useRef(0)
  const timersRef = useRef([]) // 光を消すためのタイマー

  // 強さは 10 回/秒ほど変わる。変わるたびにタイマーを作り直すと、
  // 予約したフラッシュが発火する前に取り消され続けて光らなくなるので、ref に入れて発火のときに読む
  const intensityRef = useRef(clamped)
  // 強さが大きく上がったときに、予約を詰め直す関数（下の useEffect の中で作る）
  const speedUpRef = useRef(null)

  useEffect(() => {
    intensityRef.current = clamped
    speedUpRef.current?.()
  }, [clamped])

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

    let cancelled = false
    let pending = null // 予約中の次のフラッシュ { id, level }（level は予約したときの強さ）

    // 強さに応じた間隔で、次のフラッシュを 1 つ予約する（通常時はゆっくり、深いお辞儀で連写）
    const scheduleNext = () => {
      if (cancelled) return
      const level = intensityRef.current
      const delay = intervalFor(level) * (0.65 + Math.random() * 0.7) // ばらつきを入れる
      const id = setTimeout(() => {
        pending = null
        if (cancelled) return
        const now = intensityRef.current // 発火する時点の強さを使う
        // 強度が低いときは空振りも混ぜて自然な記者会見の空気にする
        if (Math.random() < 0.25 + now * 0.75) {
          triggerFlash(now)
        }
        scheduleNext()
      }, delay)
      pending = { id, level }
    }

    // 直立中は最長 2 秒ほど先まで予約されているので、お辞儀を始めたらその予約を待たずに連写へ移る
    speedUpRef.current = () => {
      if (!pending || intensityRef.current - pending.level < RESCHEDULE_STEP) return
      clearTimeout(pending.id)
      pending = null
      scheduleNext()
    }

    scheduleNext()

    return () => {
      cancelled = true
      if (pending) clearTimeout(pending.id)
      speedUpRef.current = null
      clearAllTimers()
    }
  }, [soundEnabled])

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
