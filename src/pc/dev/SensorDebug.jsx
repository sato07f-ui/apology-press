// センサーの確認用ページ（/debug/sensors）。担当：B
// 開発中だけ使う。センサーの出力をそのまま表示して、動いているかを目で確かめる。
// 本番の画面（screens/）とは関係ないので、見た目にはこだわらない。

import styles from './SensorDebug.module.css'

export default function SensorDebug() {
  return (
    <main className={styles.root}>
      <h1 className={styles.title}>センサー確認用ページ（開発用）</h1>

      <section className={styles.panel}>
        <h2>カメラ</h2>
        <p className={styles.todo}>ステップ 2 で実装</p>
      </section>

      <section className={styles.panel}>
        <h2>マイク（音量・発話区間）</h2>
        <p className={styles.todo}>ステップ 3〜4 で実装</p>
      </section>

      <section className={styles.panel}>
        <h2>音声認識</h2>
        <p className={styles.todo}>ステップ 5〜6 で実装</p>
      </section>

      <section className={styles.panel}>
        <h2>表情</h2>
        <p className={styles.todo}>ステップ 8 で実装</p>
      </section>

      <section className={styles.panel}>
        <h2>会見の記録</h2>
        <p className={styles.todo}>ステップ 9〜11 で実装</p>
      </section>

      <section className={styles.panel}>
        <h2>スマホの角度</h2>
        <p className={styles.todo}>ステップ 12 で実装</p>
      </section>
    </main>
  )
}
