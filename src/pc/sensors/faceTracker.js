// 表情の取得（MediaPipe FaceLandmarker の blendshapes）。担当：B
// 仕様：docs/要件定義書.md §4.5

import { FaceLandmarker } from '@mediapipe/tasks-vision'
import { createVisionTask, MODEL_PATHS } from '../../shared/mediapipe.js'

/** 表情を解析する間隔（ミリ秒）。約 10 回/秒 */
const SAMPLE_INTERVAL_MS = 100

/**
 * blendshapes（約 50 種類の表情パラメーター）から、名前を指定して値（0〜1）を取り出す。
 * @param {{ categoryName: string, score: number }[]} categories
 * @param {string} name
 */
const scoreOf = (categories, name) => categories.find((c) => c.categoryName === name)?.score ?? 0

const toDeg = (rad) => (rad * 180) / Math.PI

/**
 * 顔の向き（度）を、FaceLandmarker の変換行列（4×4、列ごとに並んだ 16 個の数）から求める。
 * yaw：左右に首を振る、pitch：上下にうなずく、roll：首をかしげる。
 * 正負の向きは気にしない（採点では「どれだけ動いたか」しか使わない）。
 * @param {number[] | undefined} m
 */
function headAngles(m) {
  if (!m || m.length < 16) return { yaw: null, pitch: null, roll: null }
  // 列ごとに並んでいるので、r 行 c 列の値は m[c * 4 + r]
  const r00 = m[0]
  const r10 = m[1]
  const r20 = m[2]
  const r21 = m[6]
  const r22 = m[10]
  return {
    yaw: toDeg(Math.asin(Math.max(-1, Math.min(1, -r20)))),
    pitch: toDeg(Math.atan2(r21, r22)),
    roll: toDeg(Math.atan2(r10, r00)),
  }
}

/**
 * 視線の左右（-1〜1）。黒目が本人から見て右に寄るほど正。blendshapes の目の動きから求める。
 * 左目は Out＝本人の左・In＝本人の右、右目は Out＝本人の右・In＝本人の左を見ている。
 */
const gazeXOf = (categories) =>
  (scoreOf(categories, 'eyeLookInLeft') +
    scoreOf(categories, 'eyeLookOutRight') -
    scoreOf(categories, 'eyeLookOutLeft') -
    scoreOf(categories, 'eyeLookInRight')) /
  2

/** 顔が見つからなかったときのサンプル */
const NOT_DETECTED = {
  detected: false,
  smile: 0,
  browInnerUp: 0,
  yaw: null,
  pitch: null,
  roll: null,
  noseX: null,
  noseY: null,
  gazeX: null,
}

/** FaceLandmarker の設定 */
const FACE_OPTIONS = {
  runningMode: 'VIDEO', // 動画の 1 コマずつを解析するモード
  numFaces: 1, // 一番大きく映っている 1 人だけ
  outputFaceBlendshapes: true, // 表情パラメーターを出力する（これがないと笑顔などが取れない）
  outputFacialTransformationMatrixes: true, // 顔の向きを出力する（頭の動きの採点に使う）
}

/** 作った FaceLandmarker。1 回作ったら、ページを開いている間ずっと使い回す */
let trackerPromise = null

/**
 * 表情解析の準備（モデルの読み込み・GPU の準備・最初の 1 回の解析）を済ませておく。
 * 会見の開始時に準備すると、終わるまでの数秒〜20 秒ほど表情が記録されないため（#37）、
 * 待機画面のうちに呼んでおく。2 回目以降は 1 回目の結果をそのまま返す。
 * 失敗したときは覚えておかず、次に呼ばれたときにやり直す。
 *
 * @returns {Promise<{ task: FaceLandmarker, delegate: 'GPU' | 'CPU' }>}
 */
export function preloadFaceTracker() {
  trackerPromise ??= (async () => {
    const t0 = performance.now()
    const { task, delegate } = await createVisionTask(FaceLandmarker, MODEL_PATHS.face, FACE_OPTIONS)
    const t1 = performance.now()

    // 最初の 1 回の解析は、GPU の準備などで特に遅い。小さな空の画像で 1 回解析して済ませておく
    const canvas = document.createElement('canvas')
    canvas.width = 64
    canvas.height = 64
    canvas.getContext('2d').fillRect(0, 0, 64, 64)
    task.detectForVideo(canvas, performance.now())
    const t2 = performance.now()

    console.info(
      `[faceTracker] 準備ができました（${delegate}）：` +
        `モデルの読み込み ${Math.round(t1 - t0)}ms、最初の解析 ${Math.round(t2 - t1)}ms`,
    )
    return { task, delegate }
  })().catch((error) => {
    trackerPromise = null
    throw error
  })
  return trackerPromise
}

/**
 * 表情の解析を始める。約 10 回/秒で onSample を呼ぶ。
 * video にはカメラ映像が映っている（startCamera 済みの）必要がある。
 * preloadFaceTracker で準備が済んでいれば、すぐに始まる（済んでいなければ、ここで準備を待つ）。
 *
 * @param {HTMLVideoElement} video
 * サンプルの形（docs/ディレクトリ構成.md §4.1 の faceSamples）：
 *   { t, detected, smile, browInnerUp, yaw, pitch, roll, noseX, noseY, gazeX }
 *   yaw・pitch・roll は顔の向き（度）、noseX・noseY は鼻先の位置（映像の幅・高さを 1 とした割合）、
 *   gazeX は視線の左右（-1〜1）。顔が見つからないときは detected: false で、向き・位置・視線は null。
 *
 * @param {(sample: object) => void} onSample
 * @returns {Promise<{ stop: () => void, delegate: 'GPU' | 'CPU' }>}
 */
export async function startFaceTracker(video, onSample) {
  const { task, delegate } = await preloadFaceTracker()

  const timer = setInterval(() => {
    // 映像の準備ができていない（まだ 1 コマも届いていない）ときは飛ばす
    if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return

    // VIDEO モードでは、呼ぶたびに前より大きい時刻を渡す決まりがある
    const result = task.detectForVideo(video, performance.now())
    const categories = result.faceBlendshapes?.[0]?.categories

    const t = Date.now()
    if (!categories) {
      onSample({ t, ...NOT_DETECTED })
      return
    }
    const nose = result.faceLandmarks?.[0]?.[1] // 1 番の点が鼻先
    onSample({
      t,
      detected: true,
      smile: (scoreOf(categories, 'mouthSmileLeft') + scoreOf(categories, 'mouthSmileRight')) / 2,
      browInnerUp: scoreOf(categories, 'browInnerUp'), // 眉の内側が上がる＝困り眉
      ...headAngles(result.facialTransformationMatrixes?.[0]?.data),
      noseX: nose?.x ?? null,
      noseY: nose?.y ?? null,
      gazeX: gazeXOf(categories),
    })
  }, SAMPLE_INTERVAL_MS)

  return {
    delegate,
    // 解析を止めるだけ。FaceLandmarker は次の会見でも使うので片付けない（task.close() しない）
    stop: () => clearInterval(timer),
  }
}
