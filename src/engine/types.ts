export type OperationType = 'add' | 'sub' | 'mul' | 'div';

export type DifficultyLevel = 'beginner' | 'easy' | 'medium' | 'hard' | 'expert';

export interface Coord {
  row: number;
  col: number;
}

export interface EquationSpec {
  id: string;
  axis: 'H' | 'V';
  /** Indices into TopologyTemplate.coords / Puzzle.cells: [operand1, operand2, result] */
  cellIndices: [number, number, number];
}

export interface TopologyTemplate {
  id: string;
  nameAr: string;
  minDifficulty: DifficultyLevel;
  maxDifficulty: DifficultyLevel;
  rows: number;
  cols: number;
  coords: Coord[];
  equations: EquationSpec[];
}

export interface CellRoleFlags {
  isOp1: boolean;
  isOp2: boolean;
  isRes: boolean;
}

export interface PuzzleCell {
  index: number;
  row: number;
  col: number;
  solution: number;
  given: boolean;
  roleFlags: CellRoleFlags;
  equationIds: string[];
}

export interface Puzzle {
  id: string;
  seed: number;
  operation: OperationType;
  difficulty: DifficultyLevel;
  topologyId: string;
  topologyNameAr: string;
  rows: number;
  cols: number;
  cells: PuzzleCell[];
  equations: EquationSpec[];
  fingerprint: string;
  structuralSignature: string;
  isDaily?: boolean;
  dailyDate?: string;
}

export type GenerationResult =
  | {
      ok: true;
      puzzle: Puzzle;
    }
  | {
      ok: false;
      reason: 'exhausted' | 'generation_failed';
      messageAr: string;
    };

export interface EquationCheckResult {
  equationId: string;
  isComplete: boolean;
  isValid: boolean;
}

export interface PuzzleProgressCheck {
  allFilled: boolean;
  allValid: boolean;
  completedEquations: number;
  totalEquations: number;
  equationResults: Record<string, EquationCheckResult>;
  incorrectCellIndices: number[];
}

export interface SeenPuzzleRecord {
  fingerprint: string;
  structuralSignature: string;
  topologyId: string;
  operation: OperationType;
  difficulty: DifficultyLevel;
  viewedAt: number;
  completed: boolean;
  words?: string[];
  clues?: string[];
  categories?: string[];
}

export interface SavedGameState {
  id: string; // 'current' or 'daily-YYYY-MM-DD'
  puzzle: Puzzle;
  inputs: Record<number, string>;
  hintedIndices: number[];
  elapsedSeconds: number;
  mistakes: number;
  hintsRemaining: number;
  updatedAt: number;
}

export type HomeTabMode = 'mathcross' | 'sudoku' | 'xo' | 'crossword';
export type GameMode = HomeTabMode | 'daily_workout';

export interface DailyWorkoutStageResult {
  stage: 1 | 2 | 3;
  mode: 'mathcross' | 'sudoku' | 'crossword';
  labelAr: string;
  score: number;
  accuracy: number;
  elapsedSeconds: number;
  hintsUsed: number;
  mistakes: number;
}

export interface DailyWorkoutSession {
  id: string;
  dateStr: string;
  playerName: string;
  currentStage: 1 | 2 | 3;
  completedStages: DailyWorkoutStageResult[];
  status: 'in_progress' | 'completed';
  totalScore: number;
  totalElapsedSeconds: number;
  avgAccuracy: number;
  completedAt?: number;
}

export type XOMark = 'X' | 'O';
export type XOMode = 'ai' | 'pvp' | 'online';
export type XOVariant = 'classic3' | 'infinity3' | 'classic4';
export type XODifficulty = 'easy' | 'medium' | 'expert';
export type XOSeriesFormat = 'open' | 'bo3' | 'bo5';

export interface XOGameConfig {
  mode: XOMode;
  variant: XOVariant;
  difficulty: XODifficulty;
  playerMark: XOMark;
  seriesFormat: XOSeriesFormat;
}

export interface XOBoardState {
  variant: XOVariant;
  size: 3 | 4;
  winLength: 3 | 4;
  board: (XOMark | null)[];
  turn: XOMark;
  xQueue: number[];
  oQueue: number[];
  moveHistory: { index: number; mark: XOMark; removedIndex: number | null }[];
  winner: XOMark | 'draw' | null;
  winningLine: number[] | null;
  lastMoveIndex: number | null;
}

export interface XOScoreboard {
  xWins: number;
  oWins: number;
  draws: number;
  roundNumber: number;
}

export interface SavedXOState {
  id: 'current_xo';
  config: XOGameConfig;
  game: XOBoardState;
  scoreboard: XOScoreboard;
  elapsedSeconds: number;
  hintsUsed: number;
  updatedAt: number;
}

export interface SudokuCell {
  index: number;
  row: number;
  col: number;
  box: number;
  solution: number;
  given: boolean;
}

export interface SudokuPuzzle {
  id: string;
  seed: number;
  difficulty: DifficultyLevel;
  size: 4 | 6 | 9;
  boxRows: number;
  boxCols: number;
  cells: SudokuCell[];
  fingerprint: string;
  structuralSignature: string;
}

export interface SudokuProgressCheck {
  allFilled: boolean;
  allValid: boolean;
  filledCount: number;
  totalCells: number;
  completedRows: ReadonlySet<number>;
  completedCols: ReadonlySet<number>;
  completedBoxes: ReadonlySet<number>;
  incorrectCellIndices: number[];
}

export interface SavedSudokuState {
  id: 'current_sudoku';
  puzzle: SudokuPuzzle;
  inputs: Record<number, number>;
  notes?: Record<number, number[]>;
  hintedIndices: number[];
  elapsedSeconds: number;
  mistakes: number;
  hintsRemaining: number;
  updatedAt: number;
}

export type CrosswordDirection = 'across' | 'down';

export interface CrosswordLexiconEntry {
  word: string;
  length: number;
  category:
    | 'science'
    | 'geography'
    | 'nature'
    | 'animals'
    | 'plants'
    | 'history'
    | 'literature'
    | 'sports'
    | 'technology'
    | 'general';
  tier: 'common' | 'standard' | 'advanced';
  clues: { text: string; level: 1 | 2 | 3 }[];
}

export interface CrosswordCell {
  index: number;
  row: number;
  col: number;
  isBlack: boolean;
  solution: string | null;
  clueNumber?: number;
  acrossWordId?: string;
  downWordId?: string;
}

export interface CrosswordWordSlot {
  id: string;
  number: number;
  direction: CrosswordDirection;
  startRow: number;
  startCol: number;
  length: number;
  answer: string;
  clue: string;
  clueIndex: number;
  category: CrosswordLexiconEntry['category'];
  cellIndices: number[];
}

export interface CrosswordPuzzle {
  id: string;
  seed: number;
  difficulty: DifficultyLevel;
  topologyId: string;
  topologyNameAr: string;
  rows: number;
  cols: number;
  cells: CrosswordCell[];
  words: CrosswordWordSlot[];
  fingerprint: string;
  structuralSignature: string;
  qualityScore: number;
  isDaily?: boolean;
  dailyDate?: string;
}

export type CrosswordGenerationResult =
  | {
      ok: true;
      puzzle: CrosswordPuzzle;
    }
  | {
      ok: false;
      reason: 'exhausted' | 'generation_failed';
      messageAr: string;
    };

export interface CrosswordProgressCheck {
  allFilled: boolean;
  allValid: boolean;
  filledCount: number;
  totalWhiteCells: number;
  solvedWordIds: ReadonlySet<string>;
  completedWordIds: ReadonlySet<string>;
  incorrectCellIndices: number[];
}

export interface SavedCrosswordState {
  id: 'current_crossword';
  puzzle: CrosswordPuzzle;
  inputs: Record<number, string>;
  hintedIndices: number[];
  elapsedSeconds: number;
  mistakes: number;
  hintsRemaining: number;
  updatedAt: number;
}

export interface CompletedGameResult {
  id?: number;
  playerName?: string;
  gameMode?: GameMode;
  sudokuSize?: number;
  xoVariant?: XOVariant;
  xoOpponent?: XOMode;
  crosswordSize?: number;
  puzzleFingerprint: string;
  operation: OperationType;
  difficulty: DifficultyLevel;
  topologyId: string;
  isDaily: boolean;
  dailyDate?: string;
  elapsedSeconds: number;
  score: number;
  accuracy: number;
  hintsUsed: number;
  mistakes: number;
  won?: boolean;
  dailyStagesCount?: number;
  completedAt: number;
}

export type ThemeMode = 'light' | 'dark' | 'system';

export interface UserSettings {
  playerName: string;
  savedPlayers: string[];
  theme: ThemeMode;
  soundEnabled: boolean;
  hapticsEnabled?: boolean;
  instantVerify: boolean;
}
