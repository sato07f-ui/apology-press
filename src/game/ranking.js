import { APP } from "../config/app.js";

const KEY = "apology-press:ranking";

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    const data = raw ? JSON.parse(raw) : [];
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function save(entries) {
  try {
    localStorage.setItem(KEY, JSON.stringify(entries));
  } catch {}
}

function sortEntries(list) {
  return [...list].sort((a, b) => b.score - a.score || a.at - b.at);
}

export function addEntry({ name, score, title }) {
  const entry = { name, score, title, at: Date.now() };
  const entries = sortEntries([...load(), entry]);
  save(entries.slice(0, APP.RANKING_MAX));
  return { rank: entries.indexOf(entry) + 1, total: entries.length };
}

export function getTop(n) {
  return sortEntries(load()).slice(0, n);
}

export function resetRanking() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
}