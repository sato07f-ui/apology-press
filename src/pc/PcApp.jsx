// PC 画面（/pc）の状態遷移。担当：D
// 仕様：docs/要件定義書.md §3.2
// B のセンサー（usePressSession）と C の画面（screens/）をつなぐ。

import { useCallback, useEffect, useRef, useState } from 'react'
import { PRESS_TIME_LIMIT_SEC, RANKING_SIZE } from '../config/app.js'
import { createBowDetector } from '../game/bowDetector.js'
import { shouldEndPress } from '../game/pressEnd.js'
import { loadRanking, resetRanking, saveResult } from '../game/ranking.js'
import { pickScandal } from '../game/scandal.js'
import { scoreSession } from '../game/scoring.js'
import { sampleResult } from '../mocks/sampleResult.js'
import { saveRecord } from './dev/saveRecord.js'
import { usePressSession } from './hooks/usePressSession.js'
import CountdownScreen from './screens/CountdownScreen.jsx'
import EntryScreen from './screens/EntryScreen.jsx'
import IdleScreen from './screens/IdleScreen.jsx'
import PressScreen from './screens/PressScreen.jsx'
import ResultScreen from './screens/ResultScreen.jsx'

const PHASE = {
  IDLE: 'IDLE',
  ENTRY: 'ENTRY',
  COUNTDOWN: 'COUNTDOWN',
  PRESS: 'PRESS',
  RESULT: 'RESULT',
}

/** 会見中、終了条件を調べる間隔（ミリ秒） */
const PRESS_TICK_MS = 100

/**
 * 開発用：/pc?screen=result のように指定すると、その画面を仮データで直接表示する。
 * C が画面を作るときに使う。結合が終わったら消してよい。
 */
function getForcedPhase() {
  const screen = new URLSearchParams(location.search).get('screen')
  return screen ? PHASE[screen.toUpperCase()] : undefined
}

const topRanking = () => loadRanking().slice(0, RANKING_SIZE)

export default function PcApp() {
  const [phase, setPhase] = useState(() => getForcedPhase() ?? PHASE.IDLE)
  const [name, setName] = useState('佐藤')
  const [scandal, setScandal] = useState('社内の冷蔵庫のプリンを無断で食べた')
  const [ranking, setRanking] = useState(topRanking)
  const [outcome, setOutcome] = useState({ result: sampleResult, rank: 2 })

  const videoRef = useRef(null)
  const detectorRef = useRef(null)
  const startedAtRef = useRef(0)
  const finishedRef = useRef(true)
  const infoRef = useRef({ name: '', scandal: '' })

  // 角度が届くたびにお辞儀の判定へ流す（会見中だけ）
  const onAngle = useCallback(({ t, angle }) => {
    if (!finishedRef.current) detectorRef.current?.push(angle, t)
  }, [])

  // TODO(B): usePressSession が options.onAngle を呼び、sideConnected を返すようにする
  const session = usePressSession({ videoRef, onAngle })
  const sideConnected = session.sideConnected ?? false
  const sideReceiving = session.sideReceiving ?? false
  // usePressSession は描画のたびに新しいオブジェクトを返しうるので、ref 経由で呼ぶ
  // （コールバックが変わると、カウントダウンや会見中のタイマーがやり直しになるため）
  const sessionRef = useRef(session)
  useEffect(() => {
    sessionRef.current = session
  })

  const goIdle = useCallback(() => {
    if (!finishedRef.current) {
      finishedRef.current = true
      sessionRef.current.stop('timeout')
    }
    setRanking(topRanking())
    setPhase(PHASE.IDLE)
  }, [])

  const startEntry = useCallback(() => setPhase(PHASE.ENTRY), [])

  const confirmName = useCallback((entered) => {
    const picked = pickScandal(infoRef.current.scandal)
    infoRef.current = { name: entered, scandal: picked }
    setName(entered)
    setScandal(picked)
    setPhase(PHASE.COUNTDOWN)
  }, [])

  const startPress = useCallback(() => {
    detectorRef.current = createBowDetector()
    startedAtRef.current = Date.now()
    finishedRef.current = false
    // 記録はここでは始めない。会見画面（の video 要素）が描画されたあと、下の useEffect で始める
    setPhase(PHASE.PRESS)
  }, [])

  // 会見画面が描画されたら記録を始める。
  // usePressSession は start の時点で videoRef.current（会見画面の <video>）にカメラを映すので、
  // 画面が切り替わる前に start すると video 要素がまだなく、カメラと表情が記録されない（#28）。
  // useEffect は描画して ref に要素が入ったあとに動くので、ここなら video 要素が必ずある。
  useEffect(() => {
    if (phase !== PHASE.PRESS) return
    // finishedRef が true のまま＝startPress を通っていない（開発用の /pc?screen=press など）。記録はしない
    if (finishedRef.current) return
    sessionRef.current.start(infoRef.current)
  }, [phase])

  const finish = useCallback(
    (endReason) => {
      if (finishedRef.current) return
      finishedRef.current = true
      // センサーが未完成の間は stop() が null を返すので、空の記録で採点する（0 点になる）
      const record = sessionRef.current.stop(endReason) ?? {
        ...infoRef.current,
        startedAt: startedAtRef.current,
        endedAt: Date.now(),
        endReason,
      }
      // 開発中だけ：採点基準を比べるため、記録を records/ に保存する（センサーの記録がある会見だけ）
      if (import.meta.env.DEV && record.bowSamples) saveRecord(record)
      const result = scoreSession(record)
      const rank = saveResult({ name: record.name, total: result.total, title: result.title })
      setOutcome({ result, rank })
      setPhase(PHASE.RESULT)
    },
    [],
  )

  // 会見中：お辞儀をして話し終えた（§4.3 の 1）か時間切れ（§4.3 の 2）で終わる
  useEffect(() => {
    if (phase !== PHASE.PRESS) return
    const id = setInterval(() => {
      const now = Date.now()
      const ended = shouldEndPress({
        now,
        uprightSince: detectorRef.current?.uprightSince() ?? null,
        ...sessionRef.current.getSpeechState(),
      })
      if (ended) finish('bow')
      else if (now - startedAtRef.current >= PRESS_TIME_LIMIT_SEC * 1000) finish('timeout')
    }, PRESS_TICK_MS)
    return () => clearInterval(id)
  }, [phase, finish])

  // 画面をまたぐキー操作。Enter / Space などの画面ごとの操作は各画面（C）が受け持つ
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        goIdle()
      } else if (phase === PHASE.IDLE && e.key === 'Delete' && e.shiftKey) {
        // 運営用：Shift + Delete でランキングをリセット（§5.4）
        if (window.confirm('ランキングをリセットしますか？')) {
          resetRanking()
          setRanking([])
        }
      } else if (import.meta.env.DEV && phase === PHASE.PRESS && e.key === 'Enter') {
        // 開発用：今の記録のまま会見を終える
        finish('bow')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase, goIdle, finish])

  switch (phase) {
    case PHASE.ENTRY:
      return <EntryScreen onSubmit={confirmName} />
    case PHASE.COUNTDOWN:
      return <CountdownScreen name={name} scandal={scandal} onDone={startPress} />
    case PHASE.PRESS:
      return (
        <PressScreen
          name={name}
          scandal={scandal}
          videoRef={videoRef}
          interimText={session.interimText}
          latestAngle={session.latestAngle}
          sideConnected={sideConnected}
          sideReceiving={sideReceiving}
        />
      )
    case PHASE.RESULT:
      return <ResultScreen name={name} result={outcome.result} rank={outcome.rank} onDone={goIdle} />
    case PHASE.IDLE:
    default:
      return (
        <IdleScreen
          ranking={ranking}
          sideConnected={sideConnected}
          sideReceiving={sideReceiving}
          sideUrl={`${location.origin}/side`}
          onStart={startEntry}
        />
      )
  }
}
