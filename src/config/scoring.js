// 採点の配点と係数。担当：D
// 仕様：docs/要件定義書.md §5
// ※ 下の値は調整前の仮の値。実機で試してから決める（要件定義書 §10 Q5）

/** 要素ごとの配点。合計が 100 になるようにする */
export const WEIGHTS = {
  bowDepth: 30, // お辞儀の深さ
  bowDuration: 20, // お辞儀の長さ
  words: 20, // 謝罪ワード
  composure: 15, // 落ち着き（頭・視線の動き）。以前の「声の落ち着き」（音量のばらつき）から置き換え（#43）
  face: 15, // 表情
}

/** この角度で「お辞儀の深さ」が満点（度） */
export const BOW_DEPTH_FULL_DEG = 60

/** BOW_VALID_DEG 以上の時間がこれだけあれば「お辞儀の長さ」が満点（秒） */
export const BOW_DURATION_FULL_SEC = 3

/** ワード点の合計がこれだけあれば「謝罪ワード」が満点 */
export const WORDS_FULL_POINTS = 10

/** 表情の計算式：clamp(BASE − 笑み × SMILE_PENALTY ＋ 困り眉 × BROW_BONUS, 0, 1) */
export const FACE = {
  BASE: 0.6,
  SMILE_PENALTY: 1.5,
  BROW_BONUS: 1.0,
  /** 顔が検出できた割合がこれ未満なら、カメラの前にいないとみなして表情は 0 点 */
  MIN_DETECTED_RATIO: 0.3,
}

/**
 * 落ち着き（頭の動き・視線の動き）。会見中にキョロキョロ・そわそわしていないか（#43 で採用）。
 * 仕組み：src/game/composure.js、配点：WEIGHTS.composure
 * 1 秒あたりの動きの量が FULL 以下なら満点、ZERO 以上なら 0 点、その間は直線で下がる。頭と視線を HEAD_SHARE で混ぜる。
 *
 * FULL・ZERO は実機の記録（1 人 × 模範・キョロキョロ・視線 × 3 回、docs/採点の検証.md §4.4.1）から決めた。
 * - 頭：模範は 5.9〜9.3、キョロキョロは 46.9〜98.2 °/秒 → 模範の最大より上に FULL、キョロキョロの最小の手前に ZERO
 * - 視線：模範は 0.30〜0.46、視線を泳がせると 1.64〜1.96 /秒 → 同じ考え方
 * この値で、模範は 3 回とも 15 点、キョロキョロは 3〜4 点、視線は 3〜7 点になる。
 * 試したのは 1 人・1 台の PC だけなので、会場の PC とカメラで値がずれたら決め直す。
 */
export const COMPOSURE = {
  /** 頭の動き（左右の首振り ＋ 首かしげ の角度の変化、度/秒） */
  HEAD_SPEED_FULL: 10,
  HEAD_SPEED_ZERO: 45,
  /** 視線の動き（左右の視線の変化、-1〜1 の値の変化/秒） */
  GAZE_SPEED_FULL: 0.5,
  GAZE_SPEED_ZERO: 1.6,
  /** 頭と視線の比重（足して 1） */
  HEAD_SHARE: 0.5,
  /** 測れた時間（顔が映っていて、お辞儀していない時間）がこれ未満なら、測れなかったとして 0 点（秒） */
  MIN_MEASURED_SEC: 2,
  /** 隣り合うサンプルの間がこれより空いていたら、その間の動きは数えない（ミリ秒）。顔を見失った・お辞儀をはさんだなど */
  MAX_GAP_MS: 300,
  /** お辞儀の時間帯（角度 BOW_START_DEG 以上の続きで、BOW_VALID_DEG に届いたもの）の前後に、これだけ広げて計算から外す（ミリ秒） */
  BOW_MARGIN_MS: 500,
  /**
   * 隣り合うサンプルの間で、頭の向き（|首振りの差| ＋ |首かしげの差|）がこれより大きく変わったら、
   * 検出のまちがいとみなして数えない（度）。サンプルの間は約 100ms。
   * 実機では、本当に頭を振ったとき（キョロキョロ）でも 1 回の変化はおおむね 30° 台までだった。
   */
  MAX_HEAD_STEP_DEG: 45,
}

/**
 * 【検証中・パターン2】言葉遣い（くだけた口調）。今はまだ合計点には入れず、/debug/scoring で比べるだけ。
 * 仕組み：src/game/casualness.js、辞書：config/casualWords.js
 * 0〜1 ＝ (1 − POLITE_SHARE) × clamp(1 − くだけた言葉の回数 × PENALTY_PER_WORD, 0, 1) ＋ POLITE_SHARE × です・ます調の文の割合
 * 値は仮。#39 の「模範」と「くだけた口調」の記録を見て決め直す。
 */
export const CASUAL = {
  /** くだけた言葉 1 回あたりの減点（0〜1 のうち） */
  PENALTY_PER_WORD: 0.25,
  /** です・ます調の文の割合の比重（くだけた言葉の部分は 1 − これ） */
  POLITE_SHARE: 0.5,
  /** これより短い文は、です・ます調の判定に数えない（文字）。音声認識が「この度、は。」のように区切ることがあるため */
  MIN_SENTENCE_CHARS: 6,
}

/**
 * 【検証中・パターン3】不祥事のテーマに沿っているか（B 案：文字の並びの重なり）。今はまだ合計点には入れず、/debug/scoring で比べるだけ。
 * 仕組み：src/game/themeMatch.js
 * 不祥事の文の、漢字・カタカナ・数字の 2 文字の並びのうち、文字起こしに出てきた割合（重なり）で測る。
 * 重なりが ZERO 以下で 0、FULL 以上で 1、その間は直線。値は仮。#39 の「模範」と「テーマ外」の記録を見て決め直す。
 */
export const THEME = {
  COVERAGE_FULL: 0.6,
  COVERAGE_ZERO: 0.1,
}

/** 称号。min 以上の許し度で、上から順に判定する */
export const TITLES = [
  { min: 90, title: '謝罪の鉄人' },
  { min: 70, title: '誠意が伝わった' },
  { min: 50, title: '一応、受理' },
  { min: 30, title: '火に油' },
  { min: 0, title: '炎上不可避' },
]
