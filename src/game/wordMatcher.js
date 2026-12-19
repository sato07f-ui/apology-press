import { WORDS } from "../config/words.js";
import { SCORING } from "../config/scoring.js";

const sorted = [...WORDS].sort((a, b) => b.word.length - a.word.length);

export function matchWords(text) {
  let rest = (text ?? "").replace(/\s+/g, "");
  const hits = [];
  let points = 0;
  for (const { word, points: unit } of sorted) {
    let count = 0;
    let index = rest.indexOf(word);
    while (index !== -1) {
      count += 1;
      rest = rest.slice(0, index) + "\u0000".repeat(word.length) + rest.slice(index + word.length);
      index = rest.indexOf(word);
    }
    if (count === 0) continue;
    const counted = Math.min(count, SCORING.WORD_REPEAT_LIMIT);
    hits.push({ word, count, points: counted * unit });
    points += counted * unit;
  }
  const ratio = Math.min(1, Math.max(0, points / SCORING.WORD_FULL_POINTS));
  return { points, ratio, hits };
}