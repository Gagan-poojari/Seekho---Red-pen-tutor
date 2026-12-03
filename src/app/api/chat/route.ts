import { NextRequest, NextResponse } from "next/server";
import {
  checkAndSanitizeAnswerLeak,
  computeTelemetry,
  DEFAULT_MODEL,
  formatUserFacingError,
  getGeminiClient,
} from "@/lib/gemini";
import { buildSocraticTurnPrompt, TUTOR_TURN_SCHEMA } from "@/lib/prompts";
import type {
  ChatMessage,
  DiagnosisResult,
  LanguageMode,
  ScaffoldingLevel,
  TutorTurnResponse,
} from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      diagnosis,
      currentStepNumber,
      scaffoldingLevel,
      language = "en",
      history = [],
      studentMessage,
    }: {
      diagnosis: DiagnosisResult;
      currentStepNumber: number;
      scaffoldingLevel: ScaffoldingLevel;
      language?: LanguageMode;
      history: ChatMessage[];
      studentMessage: string;
    } = body;

    if (!diagnosis || !studentMessage?.trim()) {
      return NextResponse.json(
        { error: "Missing diagnosis or studentMessage." },
        { status: 400 }
      );
    }

    const ai = getGeminiClient();
    const startedAt = Date.now();

    const prompt = buildSocraticTurnPrompt({
      diagnosis,
      currentStepNumber,
      scaffoldingLevel,
      language,
      history,
      studentMessage,
    });

    const response = await ai.models.generateContent({
      model: DEFAULT_MODEL,
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        responseMimeType: "application/json",
        responseSchema: TUTOR_TURN_SCHEMA,
        temperature: 0.35,
      },
    });

    const latencyMs = Date.now() - startedAt;
    const rawText = response.text;
    if (!rawText) {
      throw new Error("Empty response from Gemini.");
    }

    const parsed = JSON.parse(rawText) as {
      reply: string;
      nextScaffoldingLevel: number;
      studentUnderstood: boolean;
      stepFixed: boolean;
      problemSolved: boolean;
    };

    const clampedLevel = Math.max(
      0,
      Math.min(3, parsed.nextScaffoldingLevel)
    ) as ScaffoldingLevel;

    const { safeReply, leakBlocked } = checkAndSanitizeAnswerLeak(
      parsed.reply,
      diagnosis.expectedFinalAnswer,
      parsed.problemSolved
    );

    const result: TutorTurnResponse = {
      reply: safeReply,
      nextScaffoldingLevel: parsed.studentUnderstood ? 0 : clampedLevel,
      studentUnderstood: parsed.studentUnderstood,
      stepFixed: parsed.stepFixed,
      problemSolved: parsed.problemSolved,
      answerLeakBlocked: leakBlocked,
      telemetry: computeTelemetry(latencyMs, response.usageMetadata),
    };

    return NextResponse.json(result);
  } catch (err) {
    console.error("[/api/chat] Error:", err);
    const message = formatUserFacingError(
      err,
      "Could not send your message. Please try again."
    );
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
