// 開発用：保存した会見の記録を採点し直して並べるページ（/debug/scoring）。担当：B（採点の検証用）
// 記録は npm run dev で会見をすると records/ に保存される（server/recordStore.js）。
// 同じ記録を今の採点と新しい採点パターンにかけて、点の違いを比べるために使う。

import { useCallback, useEffect, useState } from 'react'
import { analyzeRecord, columnAverage, COLUMNS, formatCell } from './scoreLab.js'
import styles from './ScoringLab.module.css'

/**
 * このページが読める保存形式の版（server/recordStore.js の FORMAT）。
 * 1 の記録には頭の向きがないので、頭の動きを使う列は「—」や 0 点になる。
 */
const SUPPORTED_FORMATS = [1, 2]

async function fetchJson(url) {
  const res = await fetch(url)
  const body = await res.json()
  if (!res.ok) throw new Error(body.error ?? `HTTP ${res.status}`)
  return body
}

/** 1 件読み込んで採点し直す。失敗しても一覧の他の行は出したいので、例外にせず error を返す */
async function loadRow(file) {
  try {
    const saved = await fetchJson(`/dev/records/${encodeURIComponent(file)}`)
    if (!SUPPORTED_FORMATS.includes(saved.format)) {
      return { file, error: `保存形式 ${saved.format} には対応していません` }
    }
    return { file, format: saved.format, record: saved.record, analysis: analyzeRecord(saved.record) }
  } catch (error) {
    return { file, error: String(error.message ?? error) }
  }
}

/** 一覧と全件を読み込む。state には触らない（呼んだ側が結果を入れる） */
async function loadAll() {
  try {
    const { files } = await fetchJson('/dev/records')
    return { rows: await Promise.all(files.map(loadRow)), error: null }
  } catch (error) {
    return { rows: [], error: String(error.message ?? error) }
  }
}

/** 列の見出しを group ごとにまとめる（[{ group, span }]） */
function groupHeaders() {
  const groups = []
  for (const column of COLUMNS) {
    const last = groups.at(-1)
    if (last?.group === column.group) last.span += 1
    else groups.push({ group: column.group, span: 1 })
  }
  return groups
}

export default function ScoringLab() {
  const [rows, setRows] = useState(null) // null：読み込み中
  const [loadError, setLoadError] = useState(null)
  const [selected, setSelected] = useState(null)

  // 読み込み結果を state に入れる
  const apply = useCallback(({ rows: loaded, error }) => {
    setRows(loaded)
    setLoadError(error)
  }, [])

  // 最初の 1 回。rows の初期値が null（読み込み中）なので、終わるまで state は変えない
  useEffect(() => {
    let cancelled = false // 読み込み中にページを離れたら、結果を捨てる
    loadAll().then((loaded) => !cancelled && apply(loaded))
    return () => {
      cancelled = true
    }
  }, [apply])

  // 「読み込み直す」ボタン
  const reload = () => {
    setRows(null)
    setLoadError(null)
    loadAll().then(apply)
  }

  const okRows = (rows ?? []).filter((row) => !row.error)
  const selectedRow = rows?.find((row) => row.file === selected && !row.error)

  return (
    <main className={styles.root}>
      <header className={styles.header}>
        <h1 className={styles.title}>採点の検証（保存した記録を採点し直す）</h1>
        <button onClick={reload}>読み込み直す</button>
        <span className={styles.note}>
          {rows == null ? '読み込み中…' : `${okRows.length} 件`}
          ／ 記録は npm run dev で会見をすると records/ に保存されます。行をクリックすると詳細を表示します。
        </span>
      </header>

      {loadError && <p className={styles.error}>一覧を読み込めませんでした：{loadError}</p>}

      {rows?.length === 0 && !loadError && (
        <p className={styles.note}>まだ記録がありません。/pc で会見をしてください。</p>
      )}

      {rows?.length > 0 && (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th rowSpan={2}>ファイル</th>
                <th rowSpan={2}>名前</th>
                {groupHeaders().map(({ group, span }) => (
                  <th key={group} colSpan={span}>
                    {group}
                  </th>
                ))}
              </tr>
              <tr>
                {COLUMNS.map((column) => (
                  <th key={`${column.group}-${column.label}`}>{column.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) =>
                row.error ? (
                  <tr key={row.file}>
                    <td>{row.file}</td>
                    <td colSpan={COLUMNS.length + 1} className={styles.error}>
                      {row.error}
                    </td>
                  </tr>
                ) : (
                  <tr
                    key={row.file}
                    className={row.file === selected ? styles.selected : undefined}
                    onClick={() => setSelected(row.file)}
                  >
                    <td>{row.file.replace(/\.json$/, '')}</td>
                    <td>{row.record.name}</td>
                    {COLUMNS.map((column) => (
                      <td
                        key={`${column.group}-${column.label}`}
                        className={column.strong ? styles.strong : undefined}
                      >
                        {formatCell(column, column.get(row.analysis, row.record))}
                      </td>
                    ))}
                  </tr>
                ),
              )}
            </tbody>
            {okRows.length > 1 && (
              <tfoot>
                <tr>
                  <td colSpan={2}>平均</td>
                  {COLUMNS.map((column) => (
                    <td key={`${column.group}-${column.label}`}>
                      {column.digits == null ? '' : formatCell(column, columnAverage(column, okRows))}
                    </td>
                  ))}
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      )}

      {selectedRow && <RecordDetail row={selectedRow} />}
    </main>
  )
}

/** 選んだ 1 件の詳細。文字起こしや、どのワードで点が入ったかなど、表に入らないものを出す */
function RecordDetail({ row }) {
  const { record, analysis } = row
  const counts = {
    角度: record.bowSamples?.length ?? 0,
    音量: record.audioSamples?.length ?? 0,
    発話区間: record.speakingSegments?.length ?? 0,
    表情: record.faceSamples?.length ?? 0,
  }
  return (
    <section className={styles.detail}>
      <h2>
        {row.file}（{record.name}）
      </h2>
      <dl className={styles.dl}>
        <dt>不祥事</dt>
        <dd>{record.scandal}</dd>
        <dt>文字起こし</dt>
        <dd>{record.transcript || '（なし）'}</dd>
        <dt>点が入ったワード</dt>
        <dd>
          {analysis.words.matched.length
            ? analysis.words.matched.map((m) => `${m.word}（${m.points}点×${m.count}）`).join('、')
            : '（なし）'}
        </dd>
        <dt>P2 くだけた言葉</dt>
        <dd>
          {analysis.patterns.p2.hits.length
            ? analysis.patterns.p2.hits.map((h) => `${h.word}×${h.count}`).join('、')
            : '（なし）'}
          {`／ です・ます調の文 ${analysis.patterns.p2.sentences} 文中の割合 ${analysis.patterns.p2.politeRatio?.toFixed(2) ?? '—'}`}
        </dd>
        <dt>P3 重なった並び</dt>
        <dd>
          {analysis.patterns.p3.matched.join('・') || '（なし）'}
          {analysis.patterns.p3.missed.length ? `／ 出てこなかった：${analysis.patterns.p3.missed.join('・')}` : ''}
        </dd>
        <dt>データの件数</dt>
        <dd>
          {Object.entries(counts)
            .map(([label, n]) => `${label} ${n}`)
            .join('、')}
        </dd>
        <dt>警告</dt>
        <dd>{analysis.result.warnings.length ? analysis.result.warnings.join('、') : '（なし）'}</dd>
      </dl>
    </section>
  )
}
