// 採点の配点と係数。担当：D
// 仕様：docs/要件定義書.md §5
// ※ 下の値は調整前の仮の値。実機で試してから決める（要件定義書 §10 Q5）

/** 要素ごとの配点。合計が 100 になるようにする */
export const WEIGHTS = {
  bowDepth: 30, // お辞儀の深さ
  bowDuration: 20, // お辞儀の長さ
  words: 20, // 謝罪ワード
  voice: 15, // 声
  face: 15, // 表情
}

/** この角度で「お辞儀の深さ」が満点（度） */
export const BOW_DEPTH_FULL_DEG = 60

/** BOW_VALID_DEG 以上の時間がこれだけあれば「お辞儀の長さ」が満点（秒） */
export const BOW_DURATION_FULL_SEC = 3

/** ワード点の合計がこれだけあれば「謝罪ワード」が満点 */
export const WORDS_FULL_POINTS = 10

/** 発話時間がこれだけあれば「声」の発話時間の部分が満点（秒） */
export const VOICE_FULL_SPEAKING_SEC = 2

/**
 * 発話中の音量のばらつき（変動係数 ＝ 標準偏差 ÷ 平均）がこれ以上なら「音量の安定」が 0 点。
 * 安定度 ＝ clamp(1 − 変動係数 ÷ VOICE_CV_ZERO, 0, 1)
 */
export const VOICE_CV_ZERO = 1.0

/** 表情の計算式：clamp(BASE − 笑み × SMILE_PENALTY ＋ 困り眉 × BROW_BONUS, 0, 1) */
export const FACE = {
  BASE: 0.6,
  SMILE_PENALTY: 1.5,
  BROW_BONUS: 1.0,
  /** 顔が検出できた割合がこれ未満なら、カメラの前にいないとみなして表情は 0 点 */
  MIN_DETECTED_RATIO: 0.3,
}

/** 称号。min 以上の許し度で、上から順に判定する */
export const TITLES = [
  { min: 90, title: '謝罪の鉄人' },
  { min: 70, title: '誠意が伝わった' },
  { min: 50, title: '一応、受理' },
  { min: 30, title: '火に油' },
  { min: 0, title: '炎上不可避' },
]
