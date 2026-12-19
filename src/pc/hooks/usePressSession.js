// 会見中にセンサーをまとめて動かし、記録を集める。担当：B
// データの形：docs/ディレクトリ構成.md §4.1
// 角度・音量・表情のように何度も届く値は useRef に溜める（state に入れない）。

import { useCallback, useRef, useState } from 'react'

/**
 * 空の「会見の記録」を作る。形は docs/ディレクトリ構成.md §4.1 と一致させること。
 * @param {{ name: string, scandal: string }} info
 * @param {number} startedAt
 */
export function createEmptySession({ name, scandal }, startedAt) {
  return {
    name,
    scandal,
    startedAt,
    endedAt: null,
    endReason: null,

    bowSamples: [], // { t, angle }          ステップ 12 でつなぐ
    audioSamples: [], // { t, rms }          ステップ 10 でつなぐ
    speakingSegments: [], // { start, end }  ステップ 10 でつなぐ
    faceSamples: [], // { t, detected, smile, browInnerUp }  ステップ 11 でつなぐ
    transcript: '', //                        ステップ 10 でつなぐ
  }
}

/**
 * @param {{ videoRef: import('react').RefObject<HTMLVideoElement> }} options
 * @returns {{
 *   start: (info: { name: string, scandal: string }) => void,
 *   stop: (endReason: 'bow' | 'timeout') => object | null,  // §4.1 の「会見の記録」を返す
 *   recording: boolean,                                    // 記録中かどうか
 *   interimText: string,                                   // 字幕の途中経過（ステップ 10）
 *   latestAngle: number | null,                            // 現在のお辞儀角度（ステップ 12）
 * }}
 */
export function usePressSession(options) {
  void options // videoRef はステップ 11（表情）で使う

  // 記録中の会見。センサーから何度も書き足すので ref に入れる
  const sessionRef = useRef(null)
  // 「記録中かどうか」だけは画面の表示に使うので state にする
  const [recording, setRecording] = useState(false)

  const start = useCallback((info) => {
    if (sessionRef.current) return // 記録中なら何もしない（二重に始めない）
    sessionRef.current = createEmptySession(info, Date.now())
    setRecording(true)
  }, [])

  const stop = useCallback((endReason) => {
    const session = sessionRef.current
    if (!session) return null // 記録していないのに止めた
    sessionRef.current = null
    setRecording(false)
    return { ...session, endedAt: Date.now(), endReason }
  }, [])

  return {
    start,
    stop,
    recording,
    interimText: '',
    latestAngle: null,
  }
}
