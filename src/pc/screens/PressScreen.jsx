// 会見中画面。担当：C
// 仕様：docs/要件定義書.md §3.2（PRESS）、§7.1〜7.2
import LiveBadge from '../components/LiveBadge'
import NewsTelop from '../components/NewsTelop'
import Subtitle from '../components/Subtitle'
import FlashLayer from '../components/FlashLayer'
import { BOW_START_DEG } from '../../config/bow.js'
import { BOW_DEPTH_FULL_DEG } from '../../config/scoring.js'

/** お辞儀を始めたときのフラッシュの強さ。ここから連写に切り替わる（§7.2） */
const BOW_FLASH_MIN = 0.4

/**
 * お辞儀の角度 → フラッシュの強さ（0〜1）。
 * - お辞儀の開始（BOW_START_DEG）未満、または角度が届いていない（null）：0（ときどき光る程度）
 * - BOW_START_DEG で BOW_FLASH_MIN に上がり、お辞儀の深さが満点の角度（BOW_DEPTH_FULL_DEG）で 1
 * @param {number | null} angle
 */
function angleToFlashIntensity(angle) {
  if (angle == null || angle < BOW_START_DEG) return 0
  const depth = Math.min(1, (angle - BOW_START_DEG) / (BOW_DEPTH_FULL_DEG - BOW_START_DEG))
  return BOW_FLASH_MIN + (1 - BOW_FLASH_MIN) * depth
}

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
      <FlashLayer intensity={angleToFlashIntensity(latestAngle)} />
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
    </main>
  )
}