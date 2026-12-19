// 待機画面。担当：C
// 仕様：docs/要件定義書.md §3.2（IDLE）
import { useEffect } from 'react'

const FALLBACK_RANKING = [
  { name: 'さとう', total: 92, title: '謝罪の鉄人' },
  { name: 'しお', total: 78, title: '誠意が伝わった' },
  { name: 'す', total: 54, title: '一応、受理' },
]

/**
 * @param {{
 *   ranking: import("../../game/ranking.js").RankingEntry[],
 *   sideConnected: boolean,
 *   sideUrl: string,
 *   onStart: () => void,
 * }} props
 */
export default function IdleScreen({
  ranking = FALLBACK_RANKING,
  sideConnected = false,
  sideUrl = typeof window !== 'undefined' ? `${window.location.origin}/side` : '/side',
  onStart,
}) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        onStart?.()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onStart])

  const top5 = (ranking?.length ? ranking : FALLBACK_RANKING).slice(0, 5)

  return (
    <main style={{ minHeight: '100vh', padding: 32, background: '#111', color: '#fff' }}>
      <header style={{ textAlign: 'center', marginBottom: 32 }}>
        <span style={{ background: '#d00', padding: '4px 12px', fontWeight: 'bold' }}>緊急特番</span>
        <h1 style={{ fontSize: 48, margin: '12px 0 8px' }}>謝罪会見シミュレーター</h1>
        <p style={{ color: '#ccc' }}>カメラの前で誠意を見せて謝罪し、世間の許しを請いましょう</p>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, maxWidth: 960, margin: '0 auto' }}>
        {/* ランキング上位 5 名（あとで Ranking.jsx に切り出し可能） */}
        <section style={{ background: '#1e1e1e', padding: 20, borderRadius: 8 }}>
          <h2 style={{ marginTop: 0, borderBottom: '2px solid #d00', paddingBottom: 8 }}>許し度ランキング TOP 5</h2>
          <ol style={{ paddingLeft: 24, lineHeight: 2 }}>
            {top5.map((item, i) => (
              <li key={i}>
                <strong>{item.name}</strong> — {item.total ?? item.score ?? 0}%（{item.title}）
              </li>
            ))}
          </ol>
        </section>

        {/* スマホ接続状態と URL（あとで SideStatus.jsx + qrcode.react に差し替え） */}
        <section style={{ background: '#1e1e1e', padding: 20, borderRadius: 8 }}>
          <h2 style={{ marginTop: 0 }}>横カメラ（スマホ）接続状態</h2>
          <p style={{ fontSize: 18, fontWeight: 'bold', color: sideConnected ? '#4caf50' : '#ff9800' }}>
            {sideConnected ? '● 接続済み（計測OK）' : '▲ 未接続（お辞儀スコアが 0 点になります）'}
          </p>
          <div style={{ background: '#fff', color: '#111', padding: 12, borderRadius: 4, wordBreak: 'break-all' }}>
            <div style={{ fontSize: 12, color: '#666' }}>スマホ用 URL（QRコード仮置き）：</div>
            <code>{sideUrl}</code>
          </div>
        </section>
      </div>

      <div style={{ textAlign: 'center', marginTop: 40 }}>
        <button
          type="button"
          onClick={() => onStart?.()}
          style={{ fontSize: 24, padding: '14px 40px', background: '#d00', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 'bold' }}
        >
          会見を始める（Enter / Space）
        </button>
      </div>
    </main>
  )
}