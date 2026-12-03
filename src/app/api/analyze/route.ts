import { NextRequest, NextResponse } from "next/server";
import {
  checkAndSanitizeAnswerLeak,
  computeTelemetry,
  DEFAULT_MODEL,
  formatUserFacingError,
  getGeminiClient,
} from "@/lib/gemini";
import { ANALYZE_RESPONSE_SCHEMA, buildAnalyzeSystemPrompt } from "@/lib/prompts";
import type { DiagnosisResult, LanguageMode } from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      imageBase64,
      mimeType = "image/png",
      language = "en",
    }: {
      imageBase64?: string;
      mimeType?: string;
      language?: LanguageMode;
    } = body;

    if (!imageBase64) {
      return NextResponse.json(
        { error: "Missing imageBase64 in request body." },
        { status: 400 }
      );
    }

    const ai = getGeminiClient();
    const startedAt = Date.now();

    // Strip data URL prefix if present
    const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, "");

    const response = await ai.models.generateContent({
      model: DEFAULT_MODEL,
      contents: [
        {
          role: "user",
          parts: [
            { text: buildAnalyzeSystemPrompt(language) },
            {
              inlineData: {
                data: cleanBase64,
                mimeType,
              },
            },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: ANALYZE_RESPONSE_SCHEMA,
        temperature: 0.2,
      },
    });

    const latencyMs = Date.now() - startedAt;
    const rawText = response.text;
    if (!rawText) {
      throw new Error("Empty response from Gemini Vision.");
    }

    const parsed = JSON.parse(rawText) as Omit<DiagnosisResult, "telemetry">;

    if (!parsed.isValidMathsAttempt) {
      const result: DiagnosisResult = {
        ...parsed,
        isValidMathsAttempt: false,
        problemStatement: "",
        problemLatex: "",
        topic: "Not a maths problem",
        steps: [],
        firstErrorStepNumber: null,
        misconceptionCategory: "NO_ERROR",
        expectedFinalAnswer: "",
        telemetry: computeTelemetry(latencyMs, response.usageMetadata),
      };
      return NextResponse.json(result);
    }

    const { safeReply } = checkAndSanitizeAnswerLeak(
      parsed.initialPrompt,
      parsed.expectedFinalAnswer,
      false
    );

    const result: DiagnosisResult = {
      ...parsed,
      isValidMathsAttempt: true,
      initialPrompt: safeReply,
      telemetry: computeTelemetry(latencyMs, response.usageMetadata),
    };

    return NextResponse.json(result);
  } catch (err) {
    console.error("[/api/analyze] Error:", err);
    const message = formatUserFacingError(
      err,
      "Could not analyze this photo. Please try again."
    );
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
