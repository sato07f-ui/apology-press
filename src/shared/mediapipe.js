// MediaPipe の初期化。担当：A（B と共用）
// 仕様：docs/ディレクトリ構成.md §6

/** wasm の置き場所（npm install 時に scripts/copy-mediapipe-wasm.js がコピーする） */
export const WASM_PATH = '/mediapipe-wasm'

export const MODEL_PATHS = {
  face: '/models/face_landmarker.task',
  pose: '/models/pose_landmarker_lite.task',
}

/**
 * FilesetResolver を 1 回だけ作って使い回す。
 * @returns {Promise<import('@mediapipe/tasks-vision').WasmFileset>}
 */
export async function getVisionFileset() {
  // TODO(A): FilesetResolver.forVisionTasks(WASM_PATH) の結果をキャッシュして返す
  throw new Error('getVisionFileset は未実装です（担当 A）')
}
