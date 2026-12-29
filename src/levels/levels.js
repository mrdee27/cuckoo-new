import { LEVEL_01 } from "./level-01.js";
import { LEVEL_02 } from "./level-02.js";
import { LEVEL_03 } from "./level-03.js";

export const LEVELS = [LEVEL_01, LEVEL_02, LEVEL_03];

export function getLevelById(id) {
  return LEVELS.find((lvl) => lvl.id === id) || LEVELS[0];
}

export function getNextLevel(id) {
  const index = LEVELS.findIndex((lvl) => lvl.id === id);
  if (index === -1 || index + 1 >= LEVELS.length) return null;
  return LEVELS[index + 1];
}
