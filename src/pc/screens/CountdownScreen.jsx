// 開始前画面（不祥事の発表とカウントダウン）。担当：C
// 仕様：docs/要件定義書.md §3.2（COUNTDOWN）
import { useEffect, useState } from 'react'

/**
 * @param {{
 *   name: string,
 *   scandal: string,
 *   onDone: () => void,
 * }} props
 */
export default function CountdownScreen({
  name = '佐藤',
  scandal = '社内の冷蔵庫のプリンを無断で食べた',
  onDone,
}) {
  const [count, setCount] = useState(3)

  useEffect(() => {
    if (count <= 0) {
      onDone?.()
      return
    }
    const timer = setTimeout(() => setCount((c) => c - 1), 1000)
    return () => clearTimeout(timer)
  }, [count, onDone])

  return (
    <main style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', background: '#111', color: '#fff', padding: 24, textAlign: 'center' }}>
      <div style={{ background: '#d00', color: '#fff', fontWeight: 'bold', padding: '6px 20px', fontSize: 24, marginBottom: 16 }}>
        速報
      </div>
      <h1 style={{ fontSize: 36, maxWidth: 800, lineHeight: 1.5, margin: '0 0 32px' }}>
        {name}氏、「{scandal}」疑惑で緊急記者会見
      </h1>

      <div style={{ fontSize: 96, fontWeight: 'bold', color: '#ffeb3b' }}>
        {count > 0 ? count : '会見開始！'}
      </div>
    </main>
  )
}