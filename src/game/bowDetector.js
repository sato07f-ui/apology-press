import { SCORING } from "../config/scoring.js";

export function createBowDetector() {
  const { START_DEG, VALID_DEG, END_DEG, END_HOLD_MS, MAX_GAP_MS } = SCORING.BOW;
  let current = null;
  let best = null;
  let lastEndAt = null;
  let prev = null;

  function push(angle, t) {
    if (angle == null) {
      prev = null;
      return;
    }
    if (!current && angle >= START_DEG) {
      current = { startAt: t, endAt: null, maxAngle: angle, peakAt: t, validMs: 0 };
    }
    if (current) {
      if (angle > current.maxAngle) {
        current.maxAngle = angle;
        current.peakAt = t;
      }
      if (prev && prev.angle >= VALID_DEG) {
        current.validMs += Math.min(t - prev.t, MAX_GAP_MS);
      }
      if (angle < END_DEG) {
        current.endAt = t;
        lastEndAt = t;
        if (!best || current.maxAngle > best.maxAngle) best = current;
        current = null;
      }
    }
    prev = { angle, t };
  }

  function result() {
    const candidates = [best, current].filter(Boolean);
    if (candidates.length === 0) return null;
    const pick = candidates.reduce((a, b) => (b.maxAngle > a.maxAngle ? b : a));
    return {
      maxAngle: pick.maxAngle,
      startAt: pick.startAt,
      peakAt: pick.peakAt,
      endAt: pick.endAt,
      validSec: pick.validMs / 1000,
    };
  }

  function isFinished(now) {
    return (
      best !== null &&
      best.maxAngle >= VALID_DEG &&
      current === null &&
      lastEndAt !== null &&
      now - lastEndAt >= END_HOLD_MS
    );
  }

  return { push, result, isFinished };
}