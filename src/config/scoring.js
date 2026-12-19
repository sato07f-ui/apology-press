export const SCORING = {
  WEIGHTS: { bowDepth: 30, bowLength: 20, words: 20, voice: 15, face: 15 },
  BOW: { START_DEG: 15, VALID_DEG: 30, END_DEG: 10, END_HOLD_MS: 1500, MAX_GAP_MS: 500 },
  BOW_DEPTH_FULL_DEG: 60,
  BOW_LENGTH_FULL_SEC: 3,
  WORD_FULL_POINTS: 10,
  WORD_REPEAT_LIMIT: 2,
  VOICE_FULL_SPEAK_SEC: 2,
  FACE: { BASE: 0.6, SMILE_PENALTY: 1.5, BROW_BONUS: 1.0, MIN_DETECTED_RATIO: 0.3 },
  TITLES: [
    { min: 90, title: "謝罪の鉄人" },
    { min: 70, title: "誠意が伝わった" },
    { min: 50, title: "一応、受理" },
    { min: 30, title: "火に油" },
    { min: 0, title: "炎上不可避" },
  ],
};