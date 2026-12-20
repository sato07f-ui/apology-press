// 結果画面。担当：C
// 仕様：docs/要件定義書.md §3.2（RESULT）、§5.3
import { useEffect } from 'react'

const FALLBACK_RESULT = {
  total: 87,
  title: '誠意が伝わった',
  breakdown: {
    bowDepth: 25,
    bowDuration: 18,
    words: 16,
    composure: 14,
    face: 14,
  },
  bow: { maxAngle: 52.1, validDurationMs: 2400 },
  matchedWords: [{ word: '申し訳ございません', points: 5 }],
}

/**
 * @param {{
 *   name: string,
 *   result: object,
 *   rank: number,
 *   onDone: () => void,
 * }} props
 */
export default function ResultScreen({
  name = '佐藤',
  result = FALLBACK_RESULT,
  rank = 1,
  onDone,
}) {
  const data = result ?? FALLBACK_RESULT
  const bd = data.breakdown ?? {}

  // 15秒経過または Enter / Space キーで IDLE に戻る
  useEffect(() => {
    const timer = setTimeout(() => onDone?.(), 15000)
    const handleKeyDown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        onDone?.()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [onDone])

  return (
    <main style={{ minHeight: '100vh', padding: 32, background: '#111', color: '#fff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ background: '#1e1e1e', padding: '32px 48px', borderRadius: 12, maxWidth: 640, width: '100%', textAlign: 'center' }}>
        <p style={{ margin: 0, color: '#ccc', fontSize: 18 }}>{name}氏の謝罪会見 結果発表</p>

        <div style={{ margin: '16px 0' }}>
          <div style={{ fontSize: 20 }}>世間の許し度</div>
          <div style={{ fontSize: 80, fontWeight: 'bold', color: '#ffeb3b', lineHeight: 1.1 }}>
            {data.total ?? 0}%
          </div>
          <div style={{ fontSize: 32, fontWeight: 'bold', color: '#ff5252', marginTop: 8 }}>
            称号：「{data.title ?? '判定不能'}」
          </div>
          {rank != null && (
            <div style={{ marginTop: 8, fontSize: 18, color: '#81d4fa' }}>
              現在のランキング：第 {rank} 位
            </div>
          )}
        </div>

        <hr style={{ borderColor: '#333', margin: '20px 0' }} />

        {/* 内訳（仮の重み：深さ30 / 長さ20 / ワード20 / 落ち着き15 / 表情15） */}
        <div style={{ textAlign: 'left', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 24px', fontSize: 18 }}>
          <div>お辞儀の深さ：{bd.bowDepth ?? 0} / 30</div>
          <div>お辞儀の長さ：{bd.bowDuration ?? 0} / 20</div>
          <div>謝罪ワード：{bd.words ?? 0} / 20</div>
          <div>落ち着き：{bd.composure ?? 0} / 15</div>
          <div>表情の誠実さ：{bd.face ?? 0} / 15</div>
        </div>

        <div style={{ marginTop: 32 }}>
          <button
            type="button"
            onClick={() => onDone?.()}
            style={{ fontSize: 18, padding: '10px 28px', background: '#444', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer' }}
          >
            待機画面へ戻る（Enter / 15秒で自動遷移）
          </button>
        </div>
      </div>
    </main>
  )
}