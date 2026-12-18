// npm install のあと（postinstall）に自動で実行される。
// @mediapipe/tasks-vision に含まれる wasm を public/mediapipe-wasm/ にコピーし、
// パッケージと wasm のバージョンを必ずそろえる。
// コピー先は .gitignore で除外しているので、リポジトリには入らない。
import { cpSync, existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const src = resolve(root, 'node_modules/@mediapipe/tasks-vision/wasm')
const dest = resolve(root, 'public/mediapipe-wasm')

if (!existsSync(src)) {
  console.warn('[copy-mediapipe-wasm] @mediapipe/tasks-vision が見つからないため、スキップしました')
  process.exit(0)
}

cpSync(src, dest, { recursive: true })
console.log('[copy-mediapipe-wasm] wasm を public/mediapipe-wasm/ にコピーしました')
