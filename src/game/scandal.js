import { SCANDALS } from "../config/scandals.js";

let last = -1;

export function pickScandal(name) {
  let index;
  do {
    index = Math.floor(Math.random() * SCANDALS.length);
  } while (index === last && SCANDALS.length > 1);
  last = index;
  return `速報：${name}氏、${SCANDALS[index]}疑い`;
}