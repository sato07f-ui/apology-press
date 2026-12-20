// 落ち着き：会見中に頭や視線がどれだけ動いたか（キョロキョロ・そわそわ）。担当：B
// 採点の「落ち着き」（WEIGHTS.composure）に使う（#43 で、以前の「声の落ち着き」から置き換え）。
// 設定：config/scoring.js の COMPOSURE、仕様：docs/要件定義書.md §5
// 純粋な関数。画面やセンサーに依存させないこと。

import { BOW_START_DEG, BOW_VALID_DEG } from '../config/bow.js'
import { COMPOSURE } from '../config/scoring.js'

const clamp01 = (v) => Math.min(1, Math.max(0, v))

/** FULL 以下で 1、ZERO 以上で 0、その間は直線で下がる */
const fallOff = (value, full, zero) => clamp01(1 - (value - full) / (zero - full))

/**
 * お辞儀をしていた時間帯を返す（前後に BOW_MARGIN_MS ずつ広げる）。
 * 角度が BOW_START_DEG 以上の続きを 1 つの区間とし、その中で BOW_VALID_DEG に届いたものだけをお辞儀とみなす。
 * 立っているときの角度が 10° 前後あると、少し体が傾いただけで BOW_START_DEG を超えるため、
 * 「BOW_START_DEG 以上ならお辞儀中」としてしまうと、お辞儀していない時間まで計算から外れてしまう。
 * 角度が null（人が映っていない）のサンプルは、直前の状態のままとみなす。
 *
 * @returns {{ from: number, to: number }[]}
 */
function bowIntervals(bowSamples) {
  const intervals = []
  let current = null // { start, end, max }
  const close = () => {
    if (current && current.max >= BOW_VALID_DEG) {
      intervals.push({
        from: current.start - COMPOSURE.BOW_MARGIN_MS,
        to: current.end + COMPOSURE.BOW_MARGIN_MS,
      })
    }
    current = null
  }
  for (const { t, angle } of bowSamples ?? []) {
    if (angle == null) continue
    if (angle >= BOW_START_DEG) {
      if (!current) current = { start: t, end: t, max: angle }
      current.end = t
      current.max = Math.max(current.max, angle)
    } else {
      close()
    }
  }
  close()
  return intervals
}

/**
 * 計算に使える顔のサンプルだけを返す。
 * 使える＝顔が映っていて向きが取れており、お辞儀の時間帯（bowIntervals）に入っていない。
 * お辞儀中は頭が大きく動くのが当たり前なので、落ち着きの計算から外す。
 * スマホの角度が届いていないときは、お辞儀の時間帯がないので、すべて使う。
 */
function uprightFaceSamples(faceSamples, bowSamples) {
  const intervals = bowIntervals(bowSamples)
  return (faceSamples ?? []).filter(
    (face) =>
      face.detected &&
      face.yaw != null &&
      !intervals.some(({ from, to }) => face.t >= from && face.t <= to),
  )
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
    const headStep = Math.abs(cur.yaw - prev.yaw) + Math.abs(cur.roll - prev.roll)
    // 1 回で人の首が回りきれないほど変わったら、顔の向きの検出のまちがいとみなして数えない
    // （向きが一瞬 -78° に飛んで戻る、といったことがある。1 回だけで値を大きくふくらませてしまう）
    if (headStep > COMPOSURE.MAX_HEAD_STEP_DEG) continue
    measuredMs += dt
    headMove += headStep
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
