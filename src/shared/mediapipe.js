// MediaPipe の初期化。担当：A（B と共用）
// 仕様：docs/ディレクトリ構成.md §6
// ※ 2026-12-19 に A（soma33703）の了承を得て B が実装。

import { FilesetResolver } from '@mediapipe/tasks-vision'

/** wasm の置き場所（npm install 時に scripts/copy-mediapipe-wasm.js がコピーする） */
export const WASM_PATH = '/mediapipe-wasm'

export const MODEL_PATHS = {
  face: '/models/face_landmarker.task',
  pose: '/models/pose_landmarker_lite.task',
}

/** FilesetResolver の結果。1 回作れば PC の表情解析とスマホの骨格推定で使い回せる */
let filesetPromise = null

/**
 * wasm の場所の情報（WasmFileset）を返す。2 回目以降は 1 回目の結果をそのまま返す。
 * @returns {Promise<import('@mediapipe/tasks-vision').WasmFileset>}
 */
export function getVisionFileset() {
  // Promise ごと覚えておくと、読み込み中に 2 回呼ばれても 1 回分の処理で済む
  filesetPromise ??= FilesetResolver.forVisionTasks(WASM_PATH)
  return filesetPromise
}

/**
 * MediaPipe のタスク（FaceLandmarker・PoseLandmarker など）を作る。
 * まず GPU で作り、失敗したら CPU で作り直す（GPU が使えない端末でも動くように）。
 *
 * @template T
 * @param {{ createFromOptions: (fileset: object, options: object) => Promise<T> }} TaskClass
 *   例：FaceLandmarker、PoseLandmarker
 * @param {string} modelPath MODEL_PATHS のどれか
 * @param {object} [options] baseOptions 以外の設定（runningMode、出力の種類など）
 * @returns {Promise<{ task: T, delegate: 'GPU' | 'CPU' }>}
 */
export async function createVisionTask(TaskClass, modelPath, options = {}) {
  const fileset = await getVisionFileset()
  const create = (delegate) =>
    TaskClass.createFromOptions(fileset, {
      ...options,
      baseOptions: { modelAssetPath: modelPath, delegate },
    })

  try {
    return { task: await create('GPU'), delegate: 'GPU' }
  } catch (error) {
    console.warn('[mediapipe] GPU で作れなかったため CPU で作り直します', error)
    return { task: await create('CPU'), delegate: 'CPU' }
  }
}
