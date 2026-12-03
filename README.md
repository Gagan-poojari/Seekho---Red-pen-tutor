# Seekho Red-Pen Tutor - Class 10 AI Maths Tutor

> **Demo Video (≤ 5 min):** `[Add your YouTube / Loom / Google Drive link here before submitting]`

An interactive AI maths tutor built for Class 10 students. Instead of ignoring a student's work and printing a full solution, it **reads the student's handwritten notebook photo, highlights the exact line where their thinking broke down, and guides them step-by-step** using an adaptive Socratic state machine.

---

## Approach & Key Ideas

1. **Visual "Red-Pen" Pinpointing (`src/components/NotebookViewer.tsx`, `src/app/api/analyze/route.ts`)**
   - Uses **Gemini 2.5 Flash Vision** with a strict JSON schema (`ANALYZE_RESPONSE_SCHEMA`) to transcribe each step, classify the root misconception (`SIGN_ERROR`, `FORMULA_RECALL`, `ALGEBRAIC_DISTRIBUTION`, `ARITHMETIC_SLIP`, `CONCEPTUAL_GAP`), and return normalized bounding-box coordinates (`[ymin, xmin, ymax, xmax]`) for the first broken line.
   - Renders a red-pen highlight directly over the broken line on the student's notebook photo, plus a KaTeX step-by-step breakdown.

2. **4-Level Adaptive Socratic State Machine (`src/lib/prompts.ts`, `src/app/api/chat/route.ts`)**
   - Handles both a student who gets it quickly and a student who stays confused by escalating strategy rather than repeating the same hint:
     - **Level 0 (Pinpoint):** Points to the exact broken step and asks one focused question.
     - **Level 1 (Rule Recall):** Refreshes the underlying Class 10 rule/identity without solving their line.
     - **Level 2 (Parallel Micro-Example):** Teaches the pattern using a tiny, unrelated example with small numbers.
     - **Level 3 (Guided Fill-in-the-Blank):** Gives the structural skeleton of *only* that broken line with a `[ ? ]` blank.

3. **Deterministic No-Spoiler Guardrail & Live Cost Telemetry (`src/lib/gemini.ts`)**
   - `checkAndSanitizeAnswerLeak()` checks tutor responses against `expectedFinalAnswer` before returning them to the student.
   - Every turn reports live latency (ms) and estimated cost (₹ / USD) in the UI.

4. **English & Hinglish Support**
   - Instant toggle in the header for natural Indian classroom Hinglish explanations.

---

## Setup Steps

### Prerequisites
- Node.js 20+
- A Google Gemini API key ([Google AI Studio](https://aistudio.google.com/))

### Run Locally
```bash
git clone <your-repo-url>
cd Seekho
npm install
cp .env.example .env.local
# Add your GEMINI_API_KEY inside .env.local
npm run dev
```
Open [http://localhost:3000](http://localhost:3000). You can upload any handwritten Class 10 maths photo or click one of the **3 built-in sample notebooks** to test immediately.

### Run Evals
```bash
npm run eval
```
Runs `evals/run_evals.mjs` against the 3 sample notebooks to verify broken-step accuracy, zero spoiler leakage, and latency.

---

## Open-Source Credits
- [Next.js](https://nextjs.org/) & [React](https://react.dev/)
- [Tailwind CSS](https://tailwindcss.com/)
- [KaTeX](https://katex.org/) for math rendering
- [Lucide React](https://lucide.dev/) for icons
- [@google/genai](https://www.npmjs.com/package/@google/genai) for Gemini Vision & structured JSON outputs
