export type LanguageMode = "en" | "hinglish";

/**
 * 4-Level Adaptive Socratic Scaffolding State Machine:
 * 0 = Pinpoint: Point at the exact broken line and ask a targeted question.
 * 1 = Rule Recall: Refresh the underlying Class 10 rule/formula without solving their line.
 * 2 = Parallel Micro-Example: Teach with a simpler mini-problem using tiny numbers.
 * 3 = Guided Fill-in-the-Blank: Give the structural skeleton of ONLY the broken line.
 */
export type ScaffoldingLevel = 0 | 1 | 2 | 3;

export type MisconceptionCategory =
  | "SIGN_ERROR"
  | "FORMULA_RECALL"
  | "ALGEBRAIC_DISTRIBUTION"
  | "ARITHMETIC_SLIP"
  | "CONCEPTUAL_GAP"
  | "NO_ERROR";

export interface NotebookStep {
  stepNumber: number;
  latex: string;
  plainText: string;
  status: "correct" | "broken" | "downstream_affected";
  /**
   * Normalized [ymin, xmin, ymax, xmax] in 0..1000 image coordinate space.
   * Used to draw the "red pen" highlight directly on the student's notebook photo.
   */
  boundingBox?: [number, number, number, number];
}

export interface TurnTelemetry {
  latencyMs: number;
  inputTokens: number;
  outputTokens: number;
  estimatedCostUsd: number;
  estimatedCostInr: number;
  model: string;
}

export interface DiagnosisResult {
  isValidMathsAttempt: boolean;
  problemStatement: string;
  problemLatex: string;
  topic: string;
  steps: NotebookStep[];
  firstErrorStepNumber: number | null;
  misconceptionCategory: MisconceptionCategory;
  misconceptionSummary: string;
  /** Stored server/client-side for guardrail checks, NEVER shown until solved. */
  expectedFinalAnswer: string;
  initialPrompt: string;
  telemetry: TurnTelemetry;
}

export interface ChatMessage {
  id: string;
  role: "tutor" | "student";
  content: string;
  scaffoldingLevel?: ScaffoldingLevel;
  telemetry?: TurnTelemetry;
  answerLeakBlocked?: boolean;
}

export interface TutorTurnResponse {
  reply: string;
  nextScaffoldingLevel: ScaffoldingLevel;
  studentUnderstood: boolean;
  stepFixed: boolean;
  problemSolved: boolean;
  updatedStepNumber?: number;
  answerLeakBlocked: boolean;
  telemetry: TurnTelemetry;
}
