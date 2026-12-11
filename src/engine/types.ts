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

export type GameMode = 'mathcross' | 'sudoku';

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
  hintedIndices: number[];
  elapsedSeconds: number;
  mistakes: number;
  hintsRemaining: number;
  updatedAt: number;
}

export interface CompletedGameResult {
  id?: number;
  gameMode?: GameMode;
  sudokuSize?: number;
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
  completedAt: number;
}

export type ThemeMode = 'light' | 'dark' | 'system';

export interface UserSettings {
  theme: ThemeMode;
  soundEnabled: boolean;
  instantVerify: boolean;
}
