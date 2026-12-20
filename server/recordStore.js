// 会見の記録を保存する（Vite プラグイン。Node 側で動く）。担当：B（採点の検証用）
// 採点基準を比べるため、PC から届いた「会見の記録」（docs/ディレクトリ構成.md §4.1）を
// records/ フォルダに JSON で保存する。npm run dev のときだけ動く（本番のビルドには入らない）。
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

/** 保存先のフォルダ名。プロジェクト直下に作る（.gitignore 済み。名前や発言が入るので共有しない） */
const RECORDS_DIR_NAME = 'records'
/** 受け付ける大きさの上限。60 秒の会見で 200KB 程度なので十分に余裕がある */
const MAX_BODY_BYTES = 2 * 1024 * 1024
/** 保存するファイル数の上限。トンネル経由で誰でも送れるので、ディスクを埋められないようにする */
const MAX_FILES = 500
/** 保存したファイルの名前の形（timestampOf ＋ 重なったときの -2 など）。これ以外は読ませない */
const FILE_PATTERN = /^\d{8}-\d{6}(-\d+)?\.json$/
/**
 * 保存形式の版。記録の形を変えたら上げる（読み込む側で古い記録を見分けるため）。
 * 1：最初の形、2：faceSamples に頭の向き・位置と視線（yaw, pitch, roll, noseX, noseY, gazeX）を追加
 */
const FORMAT = 2

/** 2026-12-20T13:05:09 → 20261220-130509（ローカル時刻） */
function timestampOf(ms) {
  const d = new Date(ms)
  const pad = (n) => String(n).padStart(2, '0')
  return (
    `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-` +
    `${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
  )
}

/**
 * リクエストの本文を文字列で読む。上限を超えたら null。
 * 超えても接続は切らずに最後まで読み流す（途中で切るとエラーの返事が届かないため）。
 */
function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    req.on('data', (chunk) => {
      size += chunk.length
      if (size <= MAX_BODY_BYTES) chunks.push(chunk)
    })
    req.on('end', () =>
      resolve(size > MAX_BODY_BYTES ? null : Buffer.concat(chunks).toString('utf8')),
    )
    req.on('error', reject)
  })
}

function send(res, status, body) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(body))
}

/** records/ にある記録のファイル名を、新しい順に返す。フォルダがまだなければ空 */
async function listRecordFiles(recordsDir) {
  try {
    const files = await readdir(recordsDir)
    return files.filter((f) => FILE_PATTERN.test(f)).sort().reverse()
  } catch (error) {
    if (error.code === 'ENOENT') return []
    throw error
  }
}

/**
 * 会見の記録の保存と読み込み。
 * - POST /dev/records：記録を受け取り、records/<日時>.json に保存する。
 *   ファイル名はサーバー側で決める（送り手が決めた名前は使わない）。
 * - GET /dev/records：保存したファイル名の一覧（新しい順）
 * - GET /dev/records/<ファイル名>：保存したファイルの中身
 * @returns {import('vite').Plugin}
 */
export function recordStore() {
  return {
    name: 'record-store',
    configureServer(server) {
      const recordsDir = path.join(server.config.root, RECORDS_DIR_NAME)
      server.middlewares.use('/dev/records', async (req, res, next) => {
        try {
          if (req.method === 'GET') {
            // use('/dev/records') の中では、req.url は '/dev/records' より後ろの部分になる
            const name = decodeURIComponent(req.url.split('?')[0].replace(/^\//, ''))
            if (name === '') return send(res, 200, { files: await listRecordFiles(recordsDir) })
            // 名前の形を決めておくことで、../ などで records/ の外を読まれないようにする
            if (!FILE_PATTERN.test(name)) return send(res, 404, { error: '記録がありません' })
            try {
              const text = await readFile(path.join(recordsDir, name), 'utf8')
              res.statusCode = 200
              res.setHeader('Content-Type', 'application/json; charset=utf-8')
              return res.end(text)
            } catch (error) {
              if (error.code === 'ENOENT') return send(res, 404, { error: '記録がありません' })
              throw error
            }
          }
          if (req.method !== 'POST') return next()

          const text = await readBody(req)
          if (text == null) return send(res, 413, { error: '記録が大きすぎます' })

          let record
          try {
            record = JSON.parse(text)
          } catch {
            return send(res, 400, { error: 'JSON ではありません' })
          }
          if (!record || typeof record !== 'object' || !Number.isFinite(record.startedAt)) {
            return send(res, 400, { error: '会見の記録の形ではありません' })
          }

          await mkdir(recordsDir, { recursive: true })
          const files = await readdir(recordsDir)
          if (files.length >= MAX_FILES) {
            return send(res, 507, { error: `保存できる記録は ${MAX_FILES} 件までです` })
          }

          // 同じ秒に 2 回終わることはまずないが、念のため重ならない名前にする
          const base = timestampOf(record.startedAt)
          let file = `${base}.json`
          for (let i = 2; files.includes(file); i++) file = `${base}-${i}.json`

          const saved = { format: FORMAT, savedAt: Date.now(), record }
          await writeFile(path.join(recordsDir, file), JSON.stringify(saved), 'utf8')
          send(res, 201, { file })
        } catch (error) {
          console.error('[record-store]', error)
          send(res, 500, { error: '保存に失敗しました' })
        }
      })
    },
  }
}
