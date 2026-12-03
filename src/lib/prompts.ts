import { Type, type Schema } from "@google/genai";
import type {
  ChatMessage,
  DiagnosisResult,
  LanguageMode,
  ScaffoldingLevel,
} from "./types";

export const ANALYZE_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    isValidMathsAttempt: {
      type: Type.BOOLEAN,
      description:
        "True ONLY if the image actually shows a maths problem or handwritten maths working. False for pets, selfies, memes, blank pages, or unrelated photos.",
    },
    problemStatement: {
      type: Type.STRING,
      description: "Plain English statement of the Class 10 maths question.",
    },
    problemLatex: {
      type: Type.STRING,
      description: "The maths question formatted in clean LaTeX (without $$ delimiters).",
    },
    topic: {
      type: Type.STRING,
      description: "Class 10 CBSE/NCERT topic, e.g., Quadratic Equations, Trigonometry, Linear Equations.",
    },
    steps: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          stepNumber: { type: Type.INTEGER },
          latex: {
            type: Type.STRING,
            description: "Step equation in clean LaTeX without $$ delimiters.",
          },
          plainText: { type: Type.STRING },
          status: {
            type: Type.STRING,
            enum: ["correct", "broken", "downstream_affected"],
          },
          boundingBox: {
            type: Type.ARRAY,
            items: { type: Type.INTEGER },
            description:
              "Optional [ymin, xmin, ymax, xmax] normalized 0-1000 bounding box of this line in the image.",
          },
        },
        required: ["stepNumber", "latex", "plainText", "status"],
      },
    },
    firstErrorStepNumber: {
      type: Type.INTEGER,
      nullable: true,
      description: "The stepNumber where the student's thinking first broke down, or null if completely correct.",
    },
    misconceptionCategory: {
      type: Type.STRING,
      enum: [
        "SIGN_ERROR",
        "FORMULA_RECALL",
        "ALGEBRAIC_DISTRIBUTION",
        "ARITHMETIC_SLIP",
        "CONCEPTUAL_GAP",
        "NO_ERROR",
      ],
    },
    misconceptionSummary: {
      type: Type.STRING,
      description: "Concise 1-sentence internal diagnosis of why the step broke.",
    },
    expectedFinalAnswer: {
      type: Type.STRING,
      description: "The true final answer (used only for leak-guardrail, never shown to student prematurely).",
    },
    initialPrompt: {
      type: Type.STRING,
      description:
        "Level 0 Socratic opening: warmly acknowledge what they got right, point to the exact broken step number, and ask one focused question WITHOUT giving away the fix or final answer.",
    },
  },
  required: [
    "isValidMathsAttempt",
    "problemStatement",
    "problemLatex",
    "topic",
    "steps",
    "firstErrorStepNumber",
    "misconceptionCategory",
    "misconceptionSummary",
    "expectedFinalAnswer",
    "initialPrompt",
  ],
};

export const TUTOR_TURN_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    reply: {
      type: Type.STRING,
      description:
        "The tutor's next Socratic response. Concise (2-4 sentences max), warm, never reveals the final answer.",
    },
    nextScaffoldingLevel: {
      type: Type.INTEGER,
      description: "0, 1, 2, or 3 based on whether the student understood or stayed confused.",
    },
    studentUnderstood: {
      type: Type.BOOLEAN,
      description: "True if the student's latest reply shows they grasped the concept or fixed the step.",
    },
    stepFixed: {
      type: Type.BOOLEAN,
      description: "True if the student correctly repaired the broken step.",
    },
    problemSolved: {
      type: Type.BOOLEAN,
      description: "True ONLY if the student has reached the final correct answer themselves.",
    },
  },
  required: [
    "reply",
    "nextScaffoldingLevel",
    "studentUnderstood",
    "stepFixed",
    "problemSolved",
  ],
};

function languageInstruction(language: LanguageMode): string {
  if (language === "hinglish") {
    return `Language: Natural Indian classroom HINGLISH (mix of simple English + everyday Hindi in Roman script, e.g., "Step 2 mein dekho, jab -4x right side gaya toh sign change hona chahiye tha na?"). Keep mathematical terms in English.`;
  }
  return `Language: Clear, encouraging, simple English suitable for an Indian Class 10 student.`;
}

export function buildAnalyzeSystemPrompt(language: LanguageMode): string {
  return `You are an expert Class 10 Maths teacher in India (Seekho Red-Pen Tutor).
A student has uploaded an image.

Your job:
0. First verify whether the image actually shows a maths question or handwritten maths working.
   - If the image is NOT maths (e.g., a pet, selfie, meme, scenery, blank page, or unrelated photo), set:
     - isValidMathsAttempt: false
     - problemStatement: ""
     - problemLatex: ""
     - topic: "Not a maths problem"
     - steps: []
     - firstErrorStepNumber: null
     - misconceptionCategory: "NO_ERROR"
     - misconceptionSummary: "Unrelated image uploaded."
     - expectedFinalAnswer: ""
     - initialPrompt: A brief, friendly 1-2 sentence note asking them to upload a clear photo of their maths problem or handwritten working. Do NOT invent or hallucinate any maths equation.
1. If it IS a maths problem/attempt, set isValidMathsAttempt: true and carefully read the question and every handwritten line/step.
2. Transcribe each step in order, and estimate its normalized bounding box [ymin, xmin, ymax, xmax] (0 to 1000) in the image so our UI can draw a red-pen highlight on the exact broken line.
3. Find the FIRST step where the student's thinking broke down. Mark earlier steps "correct", that step "broken", and any later steps that only fail because of that mistake as "downstream_affected".
4. Classify the root misconception.
5. Write 'initialPrompt' (Scaffolding Level 0):
   - Briefly praise what they did right in earlier steps (if any).
   - Point directly to the broken step (e.g., "Look at Step 2...").
   - Ask ONE sharp, guiding question about that specific step.
   - CRITICAL: NEVER give away the corrected step or the final answer.
   - ${languageInstruction(language)}`;
}

export function buildSocraticTurnPrompt(params: {
  diagnosis: DiagnosisResult;
  currentStepNumber: number;
  scaffoldingLevel: ScaffoldingLevel;
  language: LanguageMode;
  history: ChatMessage[];
  studentMessage: string;
}): string {
  const {
    diagnosis,
    currentStepNumber,
    scaffoldingLevel,
    language,
    history,
    studentMessage,
  } = params;

  const formattedHistory = history
    .map((m) => `${m.role === "tutor" ? "Tutor" : "Student"}: ${m.content}`)
    .join("\n");

  return `You are an adaptive Socratic Class 10 Maths tutor. You NEVER dump the full solution.

CONTEXT:
- Problem: ${diagnosis.problemStatement}
- Topic: ${diagnosis.topic}
- Student's parsed steps: ${JSON.stringify(diagnosis.steps)}
- Current target step: Step ${currentStepNumber}
- Root misconception: ${diagnosis.misconceptionCategory} - ${diagnosis.misconceptionSummary}
- Current Scaffolding Level: ${scaffoldingLevel} (0=Pinpoint, 1=Rule Recall, 2=Parallel Micro-Example, 3=Fill-in-the-Blank)
- ${languageInstruction(language)}

ADAPTIVE PEDAGOGY RULES (CRITICAL):
- If the student's latest message correctly fixes Step ${currentStepNumber}:
  - Set studentUnderstood=true, stepFixed=true.
  - Celebrate briefly! If that completes the problem or they gave the final answer correctly, set problemSolved=true. Otherwise, guide them to compute the next line from their corrected step.
- If the student is STILL CONFUSED, says "I don't know", or makes another mistake:
  - Set studentUnderstood=false, stepFixed=false, problemSolved=false.
  - ESCALATE scaffoldingLevel by +1 (max 3), and **CHANGE YOUR STRATEGY**:
    - Level 1 (Rule Recall): Do NOT repeat the Level 0 question. Remind them of the underlying Class 10 rule/identity in 1 sentence and ask how it applies to Step ${currentStepNumber}.
    - Level 2 (Parallel Micro-Example): Give a TINY, unrelated mini-example with small numbers (e.g., "Quick side check: if x - 2 = 5, what is x?") and ask them to solve that first.
    - Level 3 (Fill-in-the-Blank): Show the exact structure of ONLY Step ${currentStepNumber} with a blank [ ? ] for the missing sign/number, so they still fill in the thinking themselves.
- NEVER reveal the final answer (${diagnosis.expectedFinalAnswer}) unless problemSolved=true because the student themselves solved it.

CONVERSATION SO FAR:
${formattedHistory}

LATEST STUDENT MESSAGE:
Student: ${studentMessage}

Respond as JSON matching the schema.`;
}
