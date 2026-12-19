// お辞儀の判定に使うしきい値。担当：D
// 仕様：docs/要件定義書.md §4.1〜4.2

/** これを超えたら「お辞儀開始」（度） */
export const BOW_START_DEG = 15

/** これ以上の角度で頭を下げていた時間を「お辞儀の長さ」として数える（度） */
export const BOW_VALID_DEG = 30

/** 開始したあと、これを下回ったら「お辞儀終了」（度） */
export const BOW_END_DEG = 10

/**
 * お辞儀の長さを数えるとき、角度の届く間隔がこれより空いたら、この時間だけ数える（ミリ秒）。
 * 通信が途切れたあいだに長さが水増しされないようにするため
 */
export const BOW_MAX_GAP_MS = 500

/**
 * 角度の信頼度（肩と腰の visibility の低い方、0〜1）がこれ未満なら、その角度は使わない（null 扱い）。
 * 体の一部が画面の外に出たり隠れたりしたときの、でたらめな角度で高得点になるのを防ぐ。
 * PC 側（useSideConnection）で判定する。会場で実機の値を見て調整する。追加：B
 */
export const MIN_POSE_CONFIDENCE = 0.5

/** スマホ側の角度の平滑化（指数移動平均）の係数。大きいほど反応が速く、揺れやすい */
export const ANGLE_SMOOTHING = 0.3

/** スマホから角度を送る頻度（回/秒） */
export const SEND_RATE_HZ = 15
