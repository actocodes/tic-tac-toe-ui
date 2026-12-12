export type LocalMode = "local" | "computer";
export type Mark = "X" | "O";
export type Difficulty = "easy" | "medium" | "hard" | "extreme";

export type GameOptions = {
  mode: LocalMode;
  mark: Mark;
  difficulty: Difficulty;
};
