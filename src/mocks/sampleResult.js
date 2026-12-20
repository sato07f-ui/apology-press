// 仮の「採点結果」。担当：D
// 結果画面（C）の見た目を作るときに使う。
// 形は docs/ディレクトリ構成.md §4.3 と一致させること。

export const sampleResult = {
  total: 87,
  title: '誠意が伝わった',
  breakdown: { bowDepth: 25, bowDuration: 18, words: 16, composure: 14, face: 14 },
  bow: {
    startAt: 1734500012000,
    peakAt: 1734500013200,
    endAt: 1734500016000,
    maxAngle: 52,
    validDurationMs: 2600,
  },
  matchedWords: [
    { word: '申し訳ございません', points: 5 },
    { word: '深く反省', points: 4 },
  ],
}

/** 仮のランキング（待機画面用） */
export const sampleRanking = [
  { name: '佐藤', total: 92, title: '謝罪の鉄人', playedAt: 1734500000000 },
  { name: '匿名', total: 87, title: '誠意が伝わった', playedAt: 1734500100000 },
  { name: 'たなか', total: 64, title: '一応、受理', playedAt: 1734500200000 },
]
