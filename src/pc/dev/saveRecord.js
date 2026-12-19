// 開発用：会見の記録を開発サーバーに送り、records/ に保存してもらう。担当：B（採点の検証用）
// 受け取る側：server/recordStore.js。npm run dev のときだけ使う。

/**
 * 会見の記録（docs/ディレクトリ構成.md §4.1）を保存する。
 * 結果画面の表示を待たせないよう、終わるのを待たずに戻る。失敗してもゲームは止めない。
 * @param {object} record
 */
export function saveRecord(record) {
  fetch('/dev/records', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(record),
  })
    .then(async (res) => {
      const body = await res.json().catch(() => ({}))
      if (res.ok) console.info(`[saveRecord] records/${body.file} に保存しました`)
      else console.warn('[saveRecord] 保存できませんでした：', body.error ?? res.status)
    })
    .catch((error) => console.warn('[saveRecord] 保存できませんでした：', error))
}
