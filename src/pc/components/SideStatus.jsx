// スマホの接続状態と QR コード。担当：C（#23 で sato07f-ui が実装）
// 仕様：docs/要件定義書.md §3.2（IDLE）、§6.1
import { QRCodeSVG } from 'qrcode.react'
import styles from './SideStatus.module.css'

// PC 自身しか指さないホスト名。PC をこれで開くと、QR コードもスマホから開けない URL になる
const LOCAL_HOSTNAMES = ['localhost', '127.0.0.1', '[::1]']

/** url がスマホから開けない（PC 自身を指す）ものか */
function isLocalUrl(url) {
  try {
    return LOCAL_HOSTNAMES.includes(new URL(url).hostname)
  } catch {
    return false
  }
}

/** 接続状態ごとの表示 */
function statusOf(connected, receiving) {
  if (!connected) return { ok: false, text: '▲ 未接続（お辞儀スコアが 0 点になります）' }
  // 接続していても、スマホの画面が消えたりカメラの起動中だったりすると角度が届かない
  if (!receiving) return { ok: false, text: '▲ 接続済み・角度が届いていません（スマホの画面が消えていないか確認）' }
  return { ok: true, text: '● 接続済み（計測OK）' }
}

/**
 * スマホ用の QR コードと、スマホの接続状態を表示する。
 * トンネルの URL は起動のたびに変わるので、スマホは毎回この QR コードから /side を開く。
 * @param {{ connected: boolean, receiving: boolean, url: string }} props
 *   receiving：スマホから角度が届き続けているか
 */
export default function SideStatus({ connected, receiving, url }) {
  const local = isLocalUrl(url)
  const status = statusOf(connected, receiving)

  return (
    <div className={styles.root}>
      <p className={status.ok ? styles.connected : styles.disconnected}>{status.text}</p>

      {/* 接続済みのときも QR は出しておく（スマホがつながり直すときにすぐ読めるように） */}
      <div className={styles.qr}>
        <QRCodeSVG value={url} size={180} marginSize={2} />
      </div>

      <p className={styles.url}>{url}</p>

      {local && (
        <p className={styles.warning}>
          この URL はスマホから開けません。PC もトンネルの URL（https://…trycloudflare.com）で開いてください。
        </p>
      )}
    </div>
  )
}
