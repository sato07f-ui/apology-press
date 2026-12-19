import { SCORING } from "../config/scoring.js";
import { matchWords } from "./wordMatcher.js";

const clamp = (v) => Math.min(1, Math.max(0, v));

export function calculateScore(record) {
  const { WEIGHTS, FACE } = SCORING;
  const bow = record.bow ?? null;
  const warnings = [];
  if (!bow || record.sideConnected === false) warnings.push("bow");

  const depthRatio = bow ? clamp(bow.maxAngle / SCORING.BOW_DEPTH_FULL_DEG) : 0;
  const lengthRatio = bow ? clamp(bow.validSec / SCORING.BOW_LENGTH_FULL_SEC) : 0;
  const bowDepth = Math.round(depthRatio * WEIGHTS.bowDepth);
  const bowLength = Math.round(lengthRatio * WEIGHTS.bowLength);

  const words = matchWords(record.transcript);
  const wordScore = Math.round(words.ratio * WEIGHTS.words);

  const speech = record.speech ?? { speakingSec: 0, volumeStability: 0 };
  const voiceRatio =
    clamp(speech.speakingSec / SCORING.VOICE_FULL_SPEAK_SEC) * 0.5 +
    clamp(speech.volumeStability) * 0.5;
  const voiceScore = Math.round(voiceRatio * WEIGHTS.voice);

  const face = record.face ?? { smileAvg: 0, browAvg: 0, detectedRatio: 0 };
  const faceRatio =
    face.detectedRatio < FACE.MIN_DETECTED_RATIO
      ? 0
      : clamp(FACE.BASE - face.smileAvg * FACE.SMILE_PENALTY + face.browAvg * FACE.BROW_BONUS);
  const faceScore = Math.round(faceRatio * WEIGHTS.face);

  const items = [
    {
      id: "bow",
      label: "お辞儀",
      score: bowDepth + bowLength,
      max: WEIGHTS.bowDepth + WEIGHTS.bowLength,
      detail: { depth: bowDepth, length: bowLength },
    },
    { id: "words", label: "ワード", score: wordScore, max: WEIGHTS.words },
    { id: "voice", label: "声", score: voiceScore, max: WEIGHTS.voice },
    { id: "face", label: "表情", score: faceScore, max: WEIGHTS.face },
  ];

  const total = Math.min(100, items.reduce((sum, item) => sum + item.score, 0));
  const title = SCORING.TITLES.find((t) => total >= t.min).title;

  return { total, title, items, hits: words.hits, warnings };
}