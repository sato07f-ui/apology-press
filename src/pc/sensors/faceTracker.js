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

/**
 * 表情の解析を始める。約 10 回/秒で onSample を呼ぶ。
 * video にはカメラ映像が映っている（startCamera 済みの）必要がある。
 *
 * @param {HTMLVideoElement} video
 * @param {(sample: { t: number, detected: boolean, smile: number, browInnerUp: number }) => void} onSample
 * @returns {Promise<{ stop: () => void, delegate: 'GPU' | 'CPU' }>}
 */
export async function startFaceTracker(video, onSample) {
  const { task, delegate } = await createVisionTask(FaceLandmarker, MODEL_PATHS.face, {
    runningMode: 'VIDEO', // 動画の 1 コマずつを解析するモード
    numFaces: 1, // 一番大きく映っている 1 人だけ
    outputFaceBlendshapes: true, // 表情パラメーターを出力する（これがないと笑顔などが取れない）
  })

  const timer = setInterval(() => {
    // 映像の準備ができていない（まだ 1 コマも届いていない）ときは飛ばす
    if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return

    // VIDEO モードでは、呼ぶたびに前より大きい時刻を渡す決まりがある
    const result = task.detectForVideo(video, performance.now())
    const categories = result.faceBlendshapes?.[0]?.categories

    const t = Date.now()
    if (!categories) {
      onSample({ t, detected: false, smile: 0, browInnerUp: 0 })
      return
    }
    onSample({
      t,
      detected: true,
      smile: (scoreOf(categories, 'mouthSmileLeft') + scoreOf(categories, 'mouthSmileRight')) / 2,
      browInnerUp: scoreOf(categories, 'browInnerUp'), // 眉の内側が上がる＝困り眉
    })
  }, SAMPLE_INTERVAL_MS)

  return {
    delegate,
    stop: () => {
      clearInterval(timer)
      task.close()
    },
  }
}
