import { useNavigate } from "react-router-dom";

export default function RoleSelect() {
  const navigate = useNavigate();
  return (
    <main style={{ padding: 32, fontFamily: "sans-serif" }}>
      <h1>謝罪会見シミュレーター</h1>
      <button onClick={() => navigate("/pc")}>PC：会見画面</button>
      <button onClick={() => navigate("/side")}>スマホ：横カメラ</button>
    </main>
  );
}