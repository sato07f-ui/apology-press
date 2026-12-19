// 起動点とルーティング。担当：D
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import './index.css'
import RoleSelect from './RoleSelect.jsx'
import PcApp from './pc/PcApp.jsx'
import SideApp from './side/SideApp.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<RoleSelect />} />
        <Route path="/pc" element={<PcApp />} />
        <Route path="/side" element={<SideApp />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
