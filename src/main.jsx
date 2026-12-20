// 起動点とルーティング。担当：D
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import './index.css'
import RoleSelect from './RoleSelect.jsx'
import PcApp from './pc/PcApp.jsx'
import ScoringLab from './pc/dev/ScoringLab.jsx'
import SensorDebug from './pc/dev/SensorDebug.jsx'
import SideApp from './side/SideApp.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<RoleSelect />} />
        <Route path="/pc" element={<PcApp />} />
        <Route path="/side" element={<SideApp />} />
        {/* 開発用：センサーの確認用ページ（担当 B）。npm run dev のときだけ有効 */}
        {import.meta.env.DEV && <Route path="/debug/sensors" element={<SensorDebug />} />}
        {/* 開発用：保存した会見の記録を採点し直して比べるページ。npm run dev のときだけ有効 */}
        {import.meta.env.DEV && <Route path="/debug/scoring" element={<ScoringLab />} />}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
