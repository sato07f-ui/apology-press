// 名前入力画面。担当：C
// 仕様：docs/要件定義書.md §3.2（ENTRY）、§3.4（名前の入力制限）
import { useState } from 'react'

const DEFAULT_NAME = '匿名'
const NAME_MAX_LENGTH = 10 // TODO: src/config/app.js ができたら import に差し替える

/**
 * @param {{
 *   onSubmit: (name: string) => void,
 * }} props
 */
export default function EntryScreen({ onSubmit }) {
  const [text, setText] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    const trimmed = text.trim().slice(0, NAME_MAX_LENGTH)
    onSubmit?.(trimmed || DEFAULT_NAME)
  }

  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#111', color: '#fff' }}>
      <form onSubmit={handleSubmit} style={{ textAlign: 'center', background: '#1e1e1e', padding: 40, borderRadius: 8, width: '100%', maxWidth: 480 }}>
        <h1 style={{ marginTop: 0 }}>会見者の名前を入力</h1>
        <p style={{ color: '#aaa', fontSize: 14 }}>空欄のまま Enter を押すと「{DEFAULT_NAME}」になります（最大 {NAME_MAX_LENGTH} 文字）</p>

        <input
          type="text"
          value={text}
          maxLength={NAME_MAX_LENGTH}
          autoFocus
          placeholder={DEFAULT_NAME}
          onChange={(e) => setText(e.target.value)}
          style={{ fontSize: 28, padding: '8px 16px', width: '80%', textAlign: 'center', margin: '16px 0' }}
        />

        <div>
          <button
            type="submit"
            style={{ fontSize: 20, padding: '10px 32px', background: '#d00', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 'bold' }}
          >
            決定（Enter）
          </button>
        </div>
      </form>
    </main>
  )
}