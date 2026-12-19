// 音声（発話区間の判定）のしきい値。担当：B（値の調整は誰がやってもよいが、変えたら B と D に伝える）
// 仕様：docs/要件定義書.md §4.4
// ※ 仮の値。会場で外付けマイクを使い、/debug/sensors のメーターを見ながら調整する。

/** RMS がこれ以上の状態が続いたら「喋り始めた」とみなす */
export const SPEAKING_START_RMS = 0.04

/** 喋っている間、RMS がこれを下回った状態が続いたら「黙った」とみなす（START より低くして、ばたつきを防ぐ） */
export const SPEAKING_END_RMS = 0.02

/** START_RMS 以上がこの時間続いたら喋り始め（ミリ秒）。咳や物音のような一瞬の音を無視するため */
export const SPEAKING_START_MS = 300

/** END_RMS 未満がこの時間続いたら黙った（ミリ秒）。言葉の間の息継ぎで区切らないため */
export const SPEAKING_SILENCE_MS = 300
