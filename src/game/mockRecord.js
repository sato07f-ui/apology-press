export function createMockRecord() {
  return {
    bow: {
      maxAngle: 20 + Math.random() * 50,
      startAt: 0,
      peakAt: 1000,
      endAt: 4000,
      validSec: Math.random() * 4,
    },
    transcript: "この度は誠に申し訳ございません。深く反省し、二度と繰り返しません。",
    speech: { speakingSec: 1 + Math.random() * 3, volumeStability: Math.random() },
    face: { smileAvg: Math.random() * 0.3, browAvg: Math.random() * 0.6, detectedRatio: 0.9 },
    sideConnected: true,
  };
}