// PC 画面（/pc）の状態遷移。担当：D
// 仕様：docs/要件定義書.md §3.2
// B のセンサー（usePressSession）と C の画面（screens/）をつなぐ。

import { useState } from 'react'
import { sampleRanking, sampleResult } from '../mocks/sampleResult.js'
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

/**
 * 開発用：/pc?screen=result のように指定すると、その画面を仮データで直接表示する。
 * C が画面を作るときに使う。結合が終わったら消してよい。
 */
function getForcedPhase() {
  const screen = new URLSearchParams(location.search).get('screen')
  return screen ? PHASE[screen.toUpperCase()] : undefined
}

export default function PcApp() {
  const [phase] = useState(() => getForcedPhase() ?? PHASE.IDLE)

  // TODO(D): 状態遷移を実装する（キー操作、カウントダウン、会見の終了条件、Esc で IDLE に戻る）
  // TODO(D): 仮データ（mocks/）を、本物のデータ（usePressSession・scoring・ranking）に置き換える
  const name = '佐藤'
  const scandal = '社内の冷蔵庫のプリンを無断で食べた'
  const noop = () => {}

  switch (phase) {
    case PHASE.ENTRY:
      return <EntryScreen onSubmit={noop} />
    case PHASE.COUNTDOWN:
      return <CountdownScreen name={name} scandal={scandal} onDone={noop} />
    case PHASE.PRESS:
      return (
        <PressScreen
          name={name}
          scandal={scandal}
          videoRef={null}
          interimText="このたびは誠に申し訳"
          latestAngle={0}
          sideConnected={false}
        />
      )
    case PHASE.RESULT:
      return <ResultScreen name={name} result={sampleResult} rank={2} onDone={noop} />
    case PHASE.IDLE:
    default:
      return (
        <IdleScreen ranking={sampleRanking} sideConnected={false} sideUrl={`${location.origin}/side`} onStart={noop} />
      )
  }
}
