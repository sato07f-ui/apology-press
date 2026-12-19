// 【検証中・パターン1】落ち着き：会見中に頭や視線がどれだけ動いたか（キョロキョロ・そわそわ）。担当：B
// 設定：config/scoring.js の COMPOSURE。今は /debug/scoring で比べるだけで、合計点には入れていない。
// 純粋な関数。画面やセンサーに依存させないこと。

import { BOW_START_DEG } from '../config/bow.js'
import { COMPOSURE } from '../config/scoring.js'

const clamp01 = (v) => Math.min(1, Math.max(0, v))

/** FULL 以下で 1、ZERO 以上で 0、その間は直線で下がる */
const fallOff = (value, full, zero) => clamp01(1 - (value - full) / (zero - full))

/**
 * 顔のサンプルごとに「その時お辞儀をしていたか」を調べ、使えるサンプルだけを返す。
 * 使える＝顔が映っていて向きが取れており、お辞儀中（BOW_START_DEG 以上）ではない。
 * お辞儀中は頭が大きく動くのが当たり前なので、落ち着きの計算から外す。
 * スマホの角度がまだ届いていない・人が映っていない（angle: null）ときは、お辞儀していないとみなす。
 */
function uprightFaceSamples(faceSamples, bowSamples) {
  const bows = bowSamples ?? []
  let i = -1 // その顔サンプルの時刻より前で、いちばん新しい角度サンプルの番号
  return (faceSamples ?? []).filter((face) => {
    while (i + 1 < bows.length && bows[i + 1].t <= face.t) i++
    const angle = i >= 0 ? bows[i].angle : null
    const bowing = angle != null && angle >= BOW_START_DEG
    return face.detected && face.yaw != null && !bowing
  })
}

/**
 * 落ち着きを測る。
 *
 * @param {object[]} faceSamples 会見の記録の faceSamples（保存形式 2 以降。yaw・roll・gazeX があること）
 * @param {{ t: number, angle: number | null }[]} bowSamples 会見の記録の bowSamples
 * @returns {{
 *   measuredSec: number,        // 動きを測れた時間（秒）
 *   headSpeed: number | null,   // 頭の動き（度/秒）。測れなければ null
 *   gazeSpeed: number | null,   // 視線の動き（/秒）。測れなければ null
 *   ratio: number,              // 0〜1。測れた時間が足りなければ 0
 * }}
 */
export function measureComposure(faceSamples, bowSamples) {
  const samples = uprightFaceSamples(faceSamples, bowSamples)

  let measuredMs = 0
  let headMove = 0
  let gazeMove = 0
  for (let k = 1; k < samples.length; k++) {
    const prev = samples[k - 1]
    const cur = samples[k]
    const dt = cur.t - prev.t
    // 間が空いている（顔を見失った・お辞儀をはさんだ）ときは、その間の変化は数えない
    if (dt <= 0 || dt > COMPOSURE.MAX_GAP_MS) continue
    measuredMs += dt
    headMove += Math.abs(cur.yaw - prev.yaw) + Math.abs(cur.roll - prev.roll)
    gazeMove += Math.abs((cur.gazeX ?? 0) - (prev.gazeX ?? 0))
  }

  const measuredSec = measuredMs / 1000
  if (measuredMs === 0) return { measuredSec, headSpeed: null, gazeSpeed: null, ratio: 0 }

  const headSpeed = headMove / measuredSec
  const gazeSpeed = gazeMove / measuredSec
  const ratio =
    measuredSec < COMPOSURE.MIN_MEASURED_SEC
      ? 0
      : COMPOSURE.HEAD_SHARE *
          fallOff(headSpeed, COMPOSURE.HEAD_SPEED_FULL, COMPOSURE.HEAD_SPEED_ZERO) +
        (1 - COMPOSURE.HEAD_SHARE) *
          fallOff(gazeSpeed, COMPOSURE.GAZE_SPEED_FULL, COMPOSURE.GAZE_SPEED_ZERO)

  return { measuredSec, headSpeed, gazeSpeed, ratio }
}
