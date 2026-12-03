import { GoogleGenAI } from "@google/genai";
import type { TurnTelemetry } from "./types";

export const DEFAULT_MODEL = "gemini-3.5-flash-lite";

// Gemini 2.5 Flash approximate pricing (USD per 1M tokens) for live cost telemetry
const INPUT_COST_PER_M = 0.15;
const OUTPUT_COST_PER_M = 0.6;
const USD_TO_INR = 85;

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    throw new Error(
      "GEMINI_API_KEY is missing."
    );
  }
  return new GoogleGenAI({ apiKey });
}

export function computeTelemetry(
  latencyMs: number,
  usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number },
  model: string = DEFAULT_MODEL
): TurnTelemetry {
  const inputTokens = usageMetadata?.promptTokenCount ?? 0;
  const outputTokens = usageMetadata?.candidatesTokenCount ?? 0;
  const estimatedCostUsd =
    (inputTokens / 1_000_000) * INPUT_COST_PER_M +
    (outputTokens / 1_000_000) * OUTPUT_COST_PER_M;
  const estimatedCostInr = estimatedCostUsd * USD_TO_INR;

  return {
    latencyMs,
    inputTokens,
    outputTokens,
    estimatedCostUsd: Number(estimatedCostUsd.toFixed(6)),
    estimatedCostInr: Number(estimatedCostInr.toFixed(4)),
    model,
  };
}

/**
 * Deterministic guardrail to ensure the tutor never accidentally leaks
 * the final answer before the student has solved the problem.
 */
export function checkAndSanitizeAnswerLeak(
  reply: string,
  expectedFinalAnswer: string,
  problemSolved: boolean
): { safeReply: string; leakBlocked: boolean } {
  if (problemSolved || !expectedFinalAnswer) {
    return { safeReply: reply, leakBlocked: false };
  }

  const normalizedAnswer = expectedFinalAnswer.trim();
  // Only guard non-trivial answers (length >= 2) to avoid false positives on single digits like "2"
  if (normalizedAnswer.length < 2) {
    return { safeReply: reply, leakBlocked: false };
  }

  const escaped = normalizedAnswer.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const answerRegex = new RegExp(`(^|\\s|=)${escaped}(\\s|$|[.,!?])`, "i");

  if (answerRegex.test(reply)) {
    const safeReply = reply.replace(answerRegex, "$1[ ? ]$2");
    return { safeReply, leakBlocked: true };
  }

  return { safeReply: reply, leakBlocked: false };
}
