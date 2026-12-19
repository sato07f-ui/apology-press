import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import RoleSelect from "./RoleSelect.jsx";
import PcApp from "./pc/PcApp.jsx";

const SideApp = () => <main style={{ padding: 32 }}>/side（スマホ側の画面に差し替え）</main>;

createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <Routes>
      <Route path="/" element={<RoleSelect />} />
      <Route path="/pc" element={<PcApp />} />
      <Route path="/side" element={<SideApp />} />
    </Routes>
  </BrowserRouter>
);