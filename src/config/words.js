// 謝罪ワード辞書。担当：D
// 仕様：docs/要件定義書.md §5.2
// 長い言葉から先に照合する（「申し訳ございません」を「すみません」より先に）。

/** 同じ言葉で加点するのは何回まで */
export const MAX_COUNT_PER_WORD = 2

export const WORDS = [
  { word: '申し訳ございません', points: 5 },
  { word: '申し訳ありません', points: 5 },
  { word: 'お詫び申し上げます', points: 4 },
  { word: '深く反省', points: 4 },
  { word: '謝罪', points: 2 },
  { word: '反省', points: 2 },
  { word: '二度と', points: 2 },
  { word: 'すみません', points: 1 },
  { word: 'すいません', points: 1 },
  { word: 'ごめんなさい', points: 1 },
  // ネタとして減点
  { word: 'でも', points: -3 },
  { word: 'だって', points: -3 },
  { word: '秘書が', points: -3 },
  { word: '記憶にございません', points: -5 },
  { word: '遺憾', points: -5 },
]
