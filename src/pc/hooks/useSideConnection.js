// スマホの接続状態と、届いた角度の受け取り。担当：B
// 仕様：docs/要件定義書.md §6

import { useEffect, useRef, useState } from 'react'
import { ANGLE_STALE_MS, MIN_POSE_CONFIDENCE } from '../../config/bow.js'
import { MSG, ROLE } from '../../shared/messages.js'
import { connectSocket } from '../../shared/socket.js'

/** latestAngle（画面表示用）を更新する最短の間隔（ミリ秒）。角度は約 15 回/秒届くが、表示は 10 回/秒で十分 */
const DISPLAY_INTERVAL_MS = 100

/** 角度が途絶えていないかを確かめる間隔（ミリ秒） */
const STALE_CHECK_INTERVAL_MS = 250

/**
 * スマホから届いたメッセージを、記録用の角度サンプルにする。
 * 角度のメッセージでなければ null を返す。信頼度が低い角度は null（検出できなかった扱い）にする。
 * 通信に依存しない純粋な関数なので、数値を入れるだけで動作を確かめられる。
 *
 * @param {object} msg     届いたメッセージ（{ type: 'bow', angle, confidence, t }）
 * @param {number} receivedAt PC が受け取った時刻（端末どうしの時計のずれを避けるため、こちらを使う）
 * @returns {{ t: number, angle: number | null } | null}
 */
export function toAngleSample(msg, receivedAt) {
  if (msg?.type !== MSG.BOW) return null
  const usable = typeof msg.angle === 'number' && (msg.confidence ?? 0) >= MIN_POSE_CONFIDENCE
  return { t: receivedAt, angle: usable ? msg.angle : null }
}

/**
 * 中継サーバーにつなぎ、スマホの接続状態と角度を受け取る。画面を開いている間ずっとつないでおく。
 *
 * @param {(sample: { t: number, angle: number | null }) => void} [onAngle]
 *   角度が届くたびに呼ばれる。t は PC が受け取った時刻。
 * @returns {{ connected: boolean, receiving: boolean, latestAngle: number | null }}
 *   connected：スマホが中継サーバーにつながっているか
 *   receiving：スマホから角度が届き続けているか（最後に届いてから ANGLE_STALE_MS 以内）。
 *              スマホの画面が消えると、接続は切れないまま角度だけが止まるので、connected だけでは分からない。
 *              信頼度が低い角度（null 扱い）も「届いている」に数える（スマホは動いていて、人が映っていないだけなので）
 */
export function useSideConnection(onAngle) {
  const [connected, setConnected] = useState(false)
  const [receiving, setReceiving] = useState(false)
  const [latestAngle, setLatestAngle] = useState(null)

  // onAngle が描画のたびに作り直されても、つなぎ直さずに最新のものを呼べるよう ref に入れる
  const onAngleRef = useRef(onAngle)
  useEffect(() => {
    onAngleRef.current = onAngle
  })

  useEffect(() => {
    let lastDisplayAt = 0
    let lastReceivedAt = null // 最後に角度が届いた時刻

    const socket = connectSocket(ROLE.PC, {
      onStatusChange: (open) => {
        // PC 自身が切れたら、スマホの状態も分からなくなるので未接続にする
        if (!open) setConnected(false)
      },
      onMessage: (msg) => {
        // 中継サーバーが、PC とスマホの接続状態が変わるたびに送ってくる
        if (msg?.type === MSG.PRESENCE) {
          setConnected(Boolean(msg.side))
          if (!msg.side) {
            setLatestAngle(null) // 切れたスマホの古い角度を表示し続けない
            lastReceivedAt = null
            setReceiving(false)
          }
          return
        }

        const sample = toAngleSample(msg, Date.now())
        if (!sample) return
        onAngleRef.current?.(sample)

        // 届いたらすぐ「届いている」にする（同じ値なら React は再描画しない）
        lastReceivedAt = sample.t
        setReceiving(true)

        // 画面表示用の値は間引いて更新する（15 回/秒の再描画を避ける）
        if (sample.t - lastDisplayAt >= DISPLAY_INTERVAL_MS) {
          lastDisplayAt = sample.t
          setLatestAngle(sample.angle)
        }
      },
    })

    // 角度が途絶えたら「届いていない」にする。途絶えたときはメッセージが来ないので、定期的に確かめる
    const staleTimer = setInterval(() => {
      if (lastReceivedAt !== null && Date.now() - lastReceivedAt >= ANGLE_STALE_MS) {
        lastReceivedAt = null
        setReceiving(false)
        setLatestAngle(null) // 止まる前の角度を表示し続けない
      }
    }, STALE_CHECK_INTERVAL_MS)

    // 画面を離れたら接続を切る（自動再接続も止まる）
    return () => {
      clearInterval(staleTimer)
      socket.close()
    }
  }, [])

  return { connected, receiving, latestAngle }
}
