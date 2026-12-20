# 謝罪会見シミュレーター（apology-press）

通りかかった人に「謝罪会見」を体験してもらい、その謝りっぷりを採点する展示用の Web アプリです。

テロップ「速報：◯◯氏 謝罪会見」とフラッシュの中で謝罪すると、**お辞儀の深さと長さ・謝罪の言葉・落ち着き（キョロキョロしない）・表情**から「世間の許し度 ◯%」と称号が出て、ランキングに載ります。

- **PC（正面）:** 会見画面の表示。カメラで表情を、マイクで声と言葉を読み取る
- **スマホ（横）:** 横から撮影して、お辞儀の角度を PC に送る（映像は送らない）

> ハッカソンで開発中です。「(未実装)」と書いてある機能は、まだ動きません。MVP の範囲と進み具合は [docs/役割分担.md](docs/役割分担.md) と [Issues](https://github.com/sato07f-ui/apology-press/issues) を参照してください。

---

## 必要なもの

| 項目 | 内容 |
|---|---|
| PC | Google Chrome の最新版（音声認識に Web Speech API を使うため）、カメラ、マイク（外付け推奨） |
| スマホ | Android の Chrome 最新版 |
| Node.js | 22 以上を推奨（v24 で動作確認） |
| cloudflared | スマホから HTTPS で開くために使う（[インストール](#cloudflared-のインストール)） |
| ネットワーク | インターネット接続（トンネルと音声認識に必要） |

## セットアップ

```bash
git clone https://github.com/sato07f-ui/apology-press.git
cd apology-press
npm install
```

`npm install` のあとに、MediaPipe の wasm が自動で `public/mediapipe-wasm/` にコピーされます（`scripts/copy-mediapipe-wasm.js`）。

### cloudflared のインストール

Windows の場合（PowerShell）：

```powershell
winget install --id Cloudflare.cloudflared
```

インストールしたら、ターミナルを開き直してください（PATH を反映するため）。

## 使い方

### 1. 起動する

ターミナルを 2 つ使います。

```bash
# 1 つ目：開発サーバー
npm run dev

# 2 つ目：トンネル（スマホから HTTPS で開けるようにする）
npm run tunnel
```

2 つ目のターミナルに `https://xxxx.trycloudflare.com` のような URL が出ます。この URL は起動するたびに変わります。

### 2. 画面を開く

| 端末 | 開く URL | 内容 |
|---|---|---|
| PC | `https://xxxx.trycloudflare.com/pc` | 会見画面。展示中は開きっぱなしにする |
| スマホ | PC の待機画面に出る QR コードを読む（`/side` が開く） | 横カメラ。体験者の真横に、**縦向き**で置く |

> **スマホは縦向きで置いてください。** 横向きにすると、自動回転がオフのときに映像の中で人が横倒しに映り、直立が 90° と計測されてしまいます（自動回転をオンにすれば横向きでも動きます）。`/side` の画面で、人がまっすぐ立って映っていれば OK です。

`/` を開くと、PC かスマホかを選ぶ画面が出ます（開発中に便利です）。

### 3. 体験の流れ (未実装)

今は各画面の見た目だけができていて、画面の切り替えと採点はまだ動きません。各画面は下の「開発用の機能」の `/pc?screen=` で確認できます。

1. 待機画面で Enter キーを押す
2. 名前を入力する（空欄なら「匿名」）
3. ランダムに選ばれた不祥事が発表され、カウントダウンのあと会見が始まる
4. 自由に謝罪して、お辞儀する。お辞儀のあとに話し終えて 3 秒たつと会見が終わる（最長 60 秒）
5. 結果（世間の許し度・称号・内訳・順位）が出て、待機画面に戻る

`Esc` キーでいつでも待機画面に戻れます（運営用）(未実装)。

### 会場のネットがつながらないとき (未実装)

PC とスマホを同じ Wi-Fi につなぎ、自己署名の HTTPS で動かす予備の方法を用意する予定です（担当 A）。

### 開発用の機能

| URL | 内容 |
|---|---|
| `/debug/sensors` | センサー（カメラ・マイク・音声認識・表情）の出力をそのまま表示する確認用ページ。`npm run dev` のときだけ開ける |
| `/pc?screen=result` | 指定した画面を仮データで直接表示する（`idle` / `entry` / `countdown` / `press` / `result`） |

### その他のコマンド

```bash
npm run lint    # Oxlint でコードをチェック
npm run build   # 本番用にビルド（dist/ に出力）
```

---

## 構成

### システム構成

```mermaid
flowchart LR
  subgraph Phone["スマホ（/side）(未実装)"]
    PCam["横カメラ"] --> Pose["骨格推定<br/>MediaPipe Pose"]
    Pose --> Angle["お辞儀の角度"]
  end

  subgraph Server["PC：Vite 開発サーバー"]
    Relay["WebSocket 中継<br/>/ws<br/>(未実装)"]
  end

  subgraph PC["PC ブラウザ（/pc）"]
    Cam["正面カメラ"] --> Face["表情<br/>MediaPipe Face"]
    Mic["マイク"] --> Audio["音量・発話区間<br/>Web Audio API"]
    Mic --> Speech["音声認識<br/>Web Speech API"]
    Face --> Session["会見の記録"]
    Audio --> Session
    Speech --> Session
    Session --> Score["採点<br/>(未実装)"]
    Score --> Screen["結果画面・ランキング<br/>(ランキングは未実装)"]
  end

  Angle -- "角度と信頼度だけ<br/>（約 15 回/秒）" --> Tunnel["Cloudflare Tunnel<br/>HTTPS"]
  Tunnel --> Relay
  Relay --> Session
```

- スマホから送るのは**角度の数値だけ**で、映像は送りません。
- 映像と音声は保存も外部送信もしません。ただし、音声認識は Chrome の仕組みで Google のサーバーに送られます。
- 外部サービスのアカウントや API キーは使っていません。

### 画面遷移（PC）

各画面の見た目はできています。画面の切り替え（下の矢印）は未実装です。

```mermaid
stateDiagram-v2
  [*] --> IDLE
  IDLE --> ENTRY: Enter キー
  ENTRY --> COUNTDOWN: 名前を確定
  COUNTDOWN --> PRESS: 3 秒
  PRESS --> RESULT: お辞儀して話し終えて 3 秒 / 60 秒経過
  RESULT --> IDLE: 15 秒 / キー操作

  IDLE: 待機（ランキング・QR コード）
  ENTRY: 名前入力
  COUNTDOWN: 不祥事の発表とカウントダウン
  PRESS: 会見中（計測）
  RESULT: 結果
```

### ディレクトリ構成

```
apology-press/
├─ docs/            要件定義書・ディレクトリ構成・役割分担・クレジット
├─ server/          WebSocket の中継（Vite プラグイン）
├─ scripts/         セットアップ用のスクリプト
├─ public/
│  ├─ models/       MediaPipe のモデル
│  └─ sounds/       効果音
└─ src/
   ├─ config/       しきい値・配点・辞書など、調整する値はすべてここ
   ├─ shared/       PC とスマホの両方で使う（WebSocket、MediaPipe の初期化）
   ├─ game/         採点・お辞儀の判定・ランキング（画面やセンサーに依存しない関数）
   ├─ mocks/        仮データ
   ├─ pc/           PC 側（画面、センサー、hooks）
   └─ side/         スマホ側
```

ファイルごとの役割とデータの形は [docs/ディレクトリ構成.md](docs/ディレクトリ構成.md) を参照してください。

## 技術スタック

| 用途 | 使っているもの |
|---|---|
| 言語・UI | JavaScript、React 19、CSS Modules |
| ビルド | Vite 8 |
| ルーティング | react-router-dom |
| 表情認識・骨格推定 | MediaPipe Tasks Vision（Face Landmarker / Pose Landmarker） |
| 音声 | Web Audio API、Web Speech API |
| 通信 | WebSocket（`ws`）、Cloudflare Quick Tunnel |
| QR コード | qrcode.react |
| Lint | Oxlint |

## ドキュメント

| 文書 | 内容 |
|---|---|
| [docs/要件定義書.md](docs/要件定義書.md) | 機能、画面遷移、計測とスコアの仕様、通信仕様 |
| [docs/ディレクトリ構成.md](docs/ディレクトリ構成.md) | ファイルの置き場所、データの流れ、担当間のデータの形 |
| [docs/役割分担.md](docs/役割分担.md) | 担当と Issue、進め方、Git の運用 |
| [docs/CREDITS.md](docs/CREDITS.md) | モデル・効果音などの素材の入手元とライセンス |

## チーム

| 担当 | GitHub |
|---|---|
| A：スマホ・通信 | [@soma33703](https://github.com/soma33703) |
| B：PC のセンサー | [@sato07f-ui](https://github.com/sato07f-ui) |
| C：画面・演出 | [@NAMAKOV](https://github.com/NAMAKOV) |
| D：進行・採点・まとめ役 | [@yuhi64](https://github.com/yuhi64) |
