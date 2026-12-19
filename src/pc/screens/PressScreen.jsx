// 会見中画面。担当：C
// 仕様：docs/要件定義書.md §3.2（PRESS）、§7.1〜7.2
import { useEffect, useState } from 'react'

/**
 * @param {{
 *   name: string,
 *   scandal: string,
 *   videoRef: import("react").RefObject<HTMLVideoElement> | null,
 *   interimText: string,
 *   latestAngle: number | null,
 *   sideConnected: boolean,
 * }} props
 */
export default function PressScreen({
  name = '佐藤',
  scandal = '社内の冷蔵庫のプリンを無断で食べた',
  videoRef = null,
  interimText = '',
  latestAngle = null,
  sideConnected = false,
}) {
  const [timeStr, setTimeStr] = useState(() => new Date().toLocaleTimeString('ja-JP'))

  useEffect(() => {
    const id = setInterval(() => {
      setTimeStr(new Date().toLocaleTimeString('ja-JP'))
    }, 1000)
    return () => clearInterval(id)
  }, [])

  const isBowing = typeof latestAngle === 'number' && latestAngle >= 15

  return (
    <main style={{ position: 'relative', width: '100vw', height: '100vh', overflow: 'hidden', background: '#000', color: '#fff' }}>
      {/* 正面カメラ映像（仕様 §7.1 により左右反転しない） */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        style={{ width: '100%', height: '100%', objectFit: 'cover', background: '#222' }}
      />

      {/* 簡易フラッシュ表示（あとで FlashLayer.jsx に差し替え） */}
      {isBowing && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            boxShadow: 'inset 0 0 120px rgba(255, 255, 255, 0.75)',
            pointerEvents: 'none',
          }}
        />
      )}

      {/* 左上：LIVE マークと現在時刻（あとで LiveBadge.jsx に切り出し） */}
      <div style={{ position: 'absolute', top: 20, left: 24, display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ background: '#d00', padding: '4px 12px', fontWeight: 'bold', borderRadius: 4 }}>● LIVE</span>
        <span style={{ background: 'rgba(0,0,0,0.7)', padding: '4px 10px', borderRadius: 4, fontFamily: 'monospace', fontSize: 18 }}>
          {timeStr}
        </span>
      </div>

      {/* 右上：スマホ未接続警告とデバッグ角度表示 */}
      <div style={{ position: 'absolute', top: 20, right: 24, textAlign: 'right' }}>
        {!sideConnected && (
          <div style={{ background: 'rgba(255, 152, 0, 0.9)', color: '#000', padding: '4px 12px', borderRadius: 4, fontWeight: 'bold', marginBottom: 6 }}>
            ⚠ スマホ未接続（お辞儀 0 点）
          </div>
        )}
        <div style={{ background: 'rgba(0,0,0,0.6)', padding: '4px 10px', borderRadius: 4, fontSize: 14 }}>
          お辞儀角度: {latestAngle != null ? `${latestAngle.toFixed(1)}°` : '--'}
        </div>
      </div>

      {/* 字幕（あとで Subtitle.jsx に切り出し） */}
      {interimText && (
        <div style={{ position: 'absolute', bottom: 120, left: '10%', right: '10%', textAlign: 'center' }}>
          <span style={{ background: 'rgba(0,0,0,0.8)', padding: '8px 20px', fontSize: 28, borderRadius: 6, display: 'inline-block' }}>
            {interimText}
          </span>
        </div>
      )}

      {/* 下部：速報テロップ（あとで NewsTelop.jsx に切り出し） */}
      <div style={{ position: 'absolute', bottom: 24, left: 24, right: 24, display: 'flex', alignItems: 'stretch', boxShadow: '0 4px 12px rgba(0,0,0,0.6)' }}>
        <div style={{ background: '#d00', color: '#fff', fontWeight: 'bold', fontSize: 28, padding: '12px 20px', display: 'flex', alignItems: 'center' }}>
          速報
        </div>
        <div style={{ flex: 1, background: 'rgba(255,255,255,0.95)', color: '#111', padding: '10px 20px' }}>
          <div style={{ fontSize: 26, fontWeight: 'bold' }}>{name}氏 緊急謝罪会見</div>
          <div style={{ fontSize: 18, color: '#b00', fontWeight: 'bold' }}>疑惑：{scandal}</div>
        </div>
      </div>
    </main>
  )
}