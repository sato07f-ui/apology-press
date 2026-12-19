// アプリ全体の設定値。担当：D（値の調整は誰がやってもよいが、変えたら D に伝える）
// 仕様：docs/要件定義書.md §3

/**
 * 名前の最大文字数。
 *
 * 調整するときの目安：
 * - テロップ「速報：◯◯氏 謝罪会見」が会見画面で 1 行に収まること（NewsTelop.jsx の文字サイズとセットで確認）
 * - 待機画面のランキング（Ranking.jsx）で、名前が折り返さずに表示できること
 * - 全角で数える（'佐藤'.length === 2）。半角英字は幅が狭いので、上限を増やしても収まることが多い
 * - 増やすなら 12〜15 文字くらいまで。それ以上はテロップの文字を小さくしないと入らない
 */
export const NAME_MAX_LENGTH = 10

/** 名前が空欄のときに使う名前 */
export const DEFAULT_NAME = '匿名'

/** 開始前のカウントダウン（秒） */
export const COUNTDOWN_SEC = 3

/** 会見の制限時間（秒）。これを過ぎたら時間切れで終了する（§4.3） */
export const PRESS_TIME_LIMIT_SEC = 30

/** お辞儀から顔を上げたあと、会見を終了するまでの待ち時間（ミリ秒）（§4.3） */
export const PRESS_END_DELAY_MS = 1500

/** 結果画面を表示しておく時間（秒）。過ぎたら待機画面に戻る */
export const RESULT_DISPLAY_SEC = 15

/** 待機画面に出すランキングの人数 */
export const RANKING_SIZE = 5

/** localStorage に残すランキングの最大件数。これを超えた下位の記録は捨てる */
export const RANKING_MAX_ENTRIES = 100
