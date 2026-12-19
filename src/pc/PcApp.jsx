import { useEffect, useRef, useState } from "react";
import { APP } from "../config/app.js";
import { SCORING } from "../config/scoring.js";
import { createBowDetector } from "../game/bowDetector.js";
import { calculateScore } from "../game/scoring.js";
import { pickScandal, formatTelop } from "../game/scandal.js";
import { addEntry, getTop, resetRanking } from "../game/ranking.js";
import { usePressSession } from "./dev/mockSession.js";

const LABELS = {
  bowDepth: "お辞儀の深さ",
  bowDuration: "お辞儀の長さ",
  words: "ワード",
  voice: "声",
  face: "表情",
};

export default function PcApp() {
  const session = usePressSession();
  const [phase, setPhase] = useState("IDLE");
  const [name, setName] = useState("");
  const [scandal, setScandal] = useState("");
  const [count, setCount] = useState(APP.COUNTDOWN_SEC);
  const [elapsed, setElapsed] = useState(0);
  const [outcome, setOutcome] = useState(null);
  const [top, setTop] = useState(() => getTop(APP.TOP_N));

  const nameRef = useRef("");
  const scandalRef = useRef("");
  const detectorRef = useRef(null);
  const fedRef = useRef(0);
  const startedAtRef = useRef(0);
  const finishedRef = useRef(true);

  function goIdle() {
    if (!finishedRef.current) {
      finishedRef.current = true;
      session.stop("timeout");
    }
    setTop(getTop(APP.TOP_N));
    setPhase("IDLE");
  }

  function startEntry() {
    setName("");
    setPhase("ENTRY");
  }

  function confirmName() {
    const finalName = name.trim().slice(0, APP.NAME_MAX_LENGTH) || APP.ANONYMOUS_NAME;
    const picked = pickScandal();
    nameRef.current = finalName;
    scandalRef.current = picked;
    setScandal(picked);
    setCount(APP.COUNTDOWN_SEC);
    setPhase("COUNTDOWN");
  }

  function startPress() {
    detectorRef.current = createBowDetector();
    fedRef.current = 0;
    startedAtRef.current = Date.now();
    finishedRef.current = false;
    session.start({ name: nameRef.current, scandal: scandalRef.current });
    setElapsed(0);
    setPhase("PRESS");
  }

  function finish(endReason) {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const record = session.stop(endReason);
    const scored = calculateScore(record);
    const bowMissing = !record.bowSamples.some((s) => s.angle != null);
    const { rank, total: entryCount } = addEntry({
      name: record.name,
      score: scored.total,
      title: scored.title,
    });
    setOutcome({ scored, rank, entryCount, bowMissing });
    setPhase("RESULT");
  }

  useEffect(() => {
    if (phase !== "COUNTDOWN") return;
    if (count <= 0) {
      startPress();
      return;
    }
    const id = setTimeout(() => setCount((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [phase, count]);

  useEffect(() => {
    if (phase !== "PRESS") return;
    const id = setInterval(() => {
      const now = Date.now();
      const samples = session.getBowSamples();
      for (; fedRef.current < samples.length; fedRef.current += 1) {
        const s = samples[fedRef.current];
        detectorRef.current.push(s.angle, s.t);
      }
      const sec = (now - startedAtRef.current) / 1000;
      setElapsed(sec);
      if (detectorRef.current.isFinished(now)) finish("bow");
      else if (sec >= APP.PRESS_MAX_SEC) finish("timeout");
    }, 100);
    return () => clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (phase !== "RESULT") return;
    const id = setTimeout(goIdle, APP.RESULT_SEC * 1000);
    return () => clearTimeout(id);
  }, [phase]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") {
        goIdle();
        return;
      }
      if (phase === "IDLE") {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          startEntry();
        } else if (e.key === "Delete" && e.shiftKey) {
          if (window.confirm("ランキングをリセットしますか？")) {
            resetRanking();
            setTop([]);
          }
        }
      } else if (phase === "PRESS" && e.key === "Enter") {
        finish("bow");
      } else if (phase === "RESULT") {
        goIdle();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase]);

  const telop = formatTelop(nameRef.current, scandal);

  return (
    <main style={{ padding: 32, fontFamily: "sans-serif" }}>
      {phase === "IDLE" && (
        <section>
          <h1>謝罪会見シミュレーター</h1>
          <p>Enter キーで会見を始める</p>
          <ol>
            {top.map((e) => (
              <li key={e.at}>
                {e.name}　{e.score}%　{e.title}
              </li>
            ))}
          </ol>
        </section>
      )}

      {phase === "ENTRY" && (
        <section>
          <h1>お名前を入力してください</h1>
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing) return;
              if (e.key === "Enter") confirmName();
            }}
          />
          <span>
            {name.trim().length}/{APP.NAME_MAX_LENGTH}
          </span>
        </section>
      )}

      {phase === "COUNTDOWN" && (
        <section>
          <h2>{telop}</h2>
          <h1>{count}</h1>
        </section>
      )}

      {phase === "PRESS" && (
        <section>
          <h2>{telop}</h2>
          <p>
            LIVE　{elapsed.toFixed(1)} / {APP.PRESS_MAX_SEC} 秒
          </p>
          <p>開発用：Enter キーで今の記録のまま会見を終える</p>
        </section>
      )}

      {phase === "RESULT" && outcome && (
        <section>
          <h1>世間の許し度 {outcome.scored.total}%</h1>
          <h2>{outcome.scored.title}</h2>
          <p>
            今回の順位：{outcome.rank}位 / {outcome.entryCount}人中
          </p>
          {outcome.bowMissing && <p>お辞儀を計測できませんでした</p>}
          <ul>
            {Object.entries(outcome.scored.breakdown).map(([key, score]) => (
              <li key={key}>
                {LABELS[key]} {score}/{SCORING.WEIGHTS[key]}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}