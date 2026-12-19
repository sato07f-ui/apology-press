// 仮の「会見の記録」。担当：D
// センサーが完成する前に、採点（D）や画面（C）の動作確認に使う。
// 形は docs/ディレクトリ構成.md §4.1 と一致させること。

const start = 1734500000000

export const sampleSession = {
  name: '佐藤',
  scandal: '社内の冷蔵庫のプリンを無断で食べた',
  startedAt: start,
  endedAt: start + 21000,
  endReason: 'bow',

  // 12 秒目から頭を下げ始め、13.2 秒目に 52° で最深、16 秒目に戻る
  bowSamples: [
    { t: start + 11000, angle: 3 },
    { t: start + 12000, angle: 16 },
    { t: start + 12600, angle: 35 },
    { t: start + 13200, angle: 52 },
    { t: start + 14500, angle: 48 },
    { t: start + 15200, angle: 31 },
    { t: start + 16000, angle: 9 },
    { t: start + 17000, angle: null },
  ],
  audioSamples: [
    { t: start + 2000, rms: 0.08 },
    { t: start + 4000, rms: 0.09 },
    { t: start + 6000, rms: 0.07 },
  ],
  speakingSegments: [{ start: start + 1500, end: start + 9800 }],
  faceSamples: [
    { t: start + 2000, detected: true, smile: 0.05, browInnerUp: 0.4 },
    { t: start + 6000, detected: true, smile: 0.1, browInnerUp: 0.5 },
    { t: start + 10000, detected: true, smile: 0.02, browInnerUp: 0.6 },
  ],
  transcript: 'このたびは誠に申し訳ございませんでした。深く反省しております',
}
