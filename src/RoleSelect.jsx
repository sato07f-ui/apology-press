// 選択画面（/）。担当：D
// 主に開発中に使う。展示中は PC は /pc を直接開き、スマホは QR コードから /side を開く。
import { Link } from 'react-router-dom'
import styles from './RoleSelect.module.css'

export default function RoleSelect() {
  return (
    <main className={styles.root}>
      <h1 className={styles.title}>謝罪会見シミュレーター</h1>
      <div className={styles.buttons}>
        <Link to="/pc" className={styles.button}>
          <span className={styles.label}>PC：会見画面</span>
          <span className={styles.note}>正面カメラ・マイク・メイン画面</span>
        </Link>
        <Link to="/side" className={styles.button}>
          <span className={styles.label}>スマホ：横カメラ</span>
          <span className={styles.note}>お辞儀の角度を計測</span>
        </Link>
      </div>
    </main>
  )
}
