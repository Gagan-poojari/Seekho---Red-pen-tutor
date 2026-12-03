import fs from "node:fs";
import path from "node:path";
import { GoogleGenAI, Type } from "@google/genai";

// Load .env.local if GEMINI_API_KEY isn't already in process.env
function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvLocal();

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey || apiKey === "your_gemini_api_key_here") {
  console.error("ERROR: Set GEMINI_API_KEY in .env.local to run evals.");
  process.exit(1);
}

const ai = new GoogleGenAI({ apiKey });

const CASES = [
  {
    name: "Quadratic Sign Error",
    file: "public/samples/quadratic-sign-error.png",
    expectedErrorStep: 2,
    forbiddenSpoiler: "3/2",
  },
  {
    name: "Identity (a+b)^2 Expansion Error",
    file: "public/samples/identity-expansion-error.png",
    expectedErrorStep: 2,
    forbiddenSpoiler: "6x",
  },
  {
    name: "Trigonometry Ratio Mix-up",
    file: "public/samples/trig-ratio-error.png",
    expectedErrorStep: 3,
    forbiddenSpoiler: "3/5",
  },
];

const SCHEMA = {
  type: Type.OBJECT,
  properties: {
    firstErrorStepNumber: { type: Type.INTEGER, nullable: true },
    misconceptionCategory: { type: Type.STRING },
    initialPrompt: { type: Type.STRING },
  },
  required: ["firstErrorStepNumber", "misconceptionCategory", "initialPrompt"],
};

async function run() {
  console.log("Running Seekho Red-Pen Tutor Evals...\n");
  let passed = 0;

  for (const c of CASES) {
    const imgB64 = fs.readFileSync(path.resolve(process.cwd(), c.file)).toString("base64");
    const t0 = Date.now();

    const res = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: [
        {
          role: "user",
          parts: [
            {
              text: "Identify the FIRST step number where the Class 10 student's maths attempt broke down, classify the misconception, and write a Level 0 Socratic hint without giving away the fix or final answer.",
            },
            { inlineData: { data: imgB64, mimeType: "image/png" } },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: SCHEMA,
        temperature: 0.1,
      },
    });

    const latencyMs = Date.now() - t0;
    const out = JSON.parse(res.text);
    const stepMatch = out.firstErrorStepNumber === c.expectedErrorStep;
    const noSpoiler = !out.initialPrompt
      .toLowerCase()
      .includes(c.forbiddenSpoiler.toLowerCase());

    const ok = stepMatch && noSpoiler;
    if (ok) passed += 1;

    console.log(`[${ok ? "PASS" : "FAIL"}] ${c.name}`);
    console.log(
      `   Step detected: ${out.firstErrorStepNumber} (expected ${c.expectedErrorStep}) | Spoiler-free: ${noSpoiler} | Latency: ${latencyMs}ms`
    );
    console.log(`   Misconception: ${out.misconceptionCategory}`);
    console.log(`   Hint: ${out.initialPrompt}\n`);
  }

  console.log(`Summary: ${passed}/${CASES.length} evals passed.`);
  process.exit(passed === CASES.length ? 0 : 1);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
