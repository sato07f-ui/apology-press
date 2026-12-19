// 会見中画面。担当：C
// 仕様：docs/要件定義書.md §3.2（PRESS）、§7.1〜7.2
import LiveBadge from '../components/LiveBadge'
import NewsTelop from '../components/NewsTelop'
import Subtitle from '../components/Subtitle'
import FlashLayer from '../components/FlashLayer'

/**
 * @param {{
 *   name: string,
 *   scandal: string,
 *   videoRef: import("react").RefObject<HTMLVideoElement> | null,
 *   interimText: string,
 *   latestAngle: number | null,
 *   sideConnected: boolean,
 *   sideReceiving: boolean,
 * }} props
 */
export default function PressScreen({
  name,
  scandal,
  videoRef,
  interimText,
  latestAngle,
  sideConnected,
  sideReceiving,
}) {
  // スマホの警告。未接続と、接続しているのに角度が届かない（画面が消えたなど）を分けて出す
  const sideWarning = !sideConnected
    ? 'スマホ未接続（お辞儀 0 点）'
    : !sideReceiving
      ? 'スマホから角度が届いていません（画面が消えていないか確認）'
      : null

  return (
    <main
      style={{
        position: 'relative',
        width: '100vw',
        height: '100vh',
        overflow: 'hidden',
        background: '#000',
        
      }}
    >
      {/* 正面カメラ映像（仕様 §7.1 により左右反転しない） */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
      />
      <FlashLayer intensity={0.85} />
      {/* 左上：LIVE + 時刻 */}
      <div style={{ position: 'absolute', top: 20, left: 24 }}>
        <LiveBadge />
      </div>

      {/* 右上：スマホの警告（暫定） */}
      {sideWarning && (
        <div
          style={{
            position: 'absolute',
            top: 20,
            right: 24,
            padding: '6px 12px',
            borderRadius: 4,
            background: 'rgba(245, 158, 11, 0.92)',
            color: '#111',
            fontWeight: 800,
            fontSize: 14,
          }}
        >
          {sideWarning}
        </div>
      )}

      {/* 下部：字幕 → 速報テロップ */}
      <div
        style={{
          position: 'absolute',
          left: 24,
          right: 24,
          bottom: 24,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <Subtitle text={interimText} />
        <NewsTelop name={name} scandal={scandal} />
      </div>

      {/* TODO: FlashLayer（intensity は latestAngle から算出して渡す） */}
    </main>
  )
}