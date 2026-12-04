import { GoogleGenAI } from "@google/genai";
import type { TurnTelemetry } from "./types";

export const DEFAULT_MODEL = "gemini-3.5-flash-lite";

// Gemini 3.5 Flash approximate pricing (USD per 1M tokens) for live cost telemetry
const INPUT_COST_PER_M = 0.15;
const OUTPUT_COST_PER_M = 0.6;
const USD_TO_INR = 85;

export function getGeminiApiKeys(): string[] {
  const candidates = [
    process.env.GEMINI_API_KEY,
    process.env.GEMINI_API_KEY_FALLBACK,
    ...(process.env.GEMINI_API_KEYS?.split(",") ?? []),
  ]
    .map((k) => k?.trim())
    .filter((k): k is string => Boolean(k) && k !== "your_gemini_api_key_here");

  const unique = Array.from(new Set(candidates));
  if (unique.length === 0) {
    throw new Error("GEMINI_API_KEY is missing.");
  }
  return unique;
}

export function getGeminiClient(): GoogleGenAI {
  const [primaryKey] = getGeminiApiKeys();
  return new GoogleGenAI({ apiKey: primaryKey });
}

function isRetryableWithFallback(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err ?? "")).toLowerCase();
  if (msg.includes("invalid_argument") || msg.includes("unable to process input image")) {
    return false;
  }
  return (
    msg.includes("429") ||
    msg.includes("quota") ||
    msg.includes("resource_exhausted") ||
    msg.includes("503") ||
    msg.includes("overloaded") ||
    msg.includes("unavailable") ||
    msg.includes("500") ||
    msg.includes("internal") ||
    msg.includes("401") ||
    msg.includes("403") ||
    msg.includes("api_key_invalid") ||
    msg.includes("fetch failed") ||
    msg.includes("timeout") ||
    msg.includes("empty response")
  );
}

type GenerateContentParams = Parameters<GoogleGenAI["models"]["generateContent"]>[0];

/**
 * Calls Gemini with automatic fallback to GEMINI_API_KEY_FALLBACK (or GEMINI_API_KEYS)
 * when the primary key hits rate limits, quota exhaustion, or transient upstream errors.
 */
export async function generateContentWithFallback(params: GenerateContentParams) {
  const keys = getGeminiApiKeys();
  let lastError: unknown;

  for (let i = 0; i < keys.length; i++) {
    const ai = new GoogleGenAI({ apiKey: keys[i] });
    const startedAt = Date.now();
    try {
      const response = await ai.models.generateContent(params);
      if (!response.text) {
        throw new Error("Empty response from Gemini.");
      }
      return { response, latencyMs: Date.now() - startedAt };
    } catch (err) {
      lastError = err;
      const hasNext = i < keys.length - 1;
      if (hasNext && isRetryableWithFallback(err)) {
        console.warn(`[gemini] Key #${i + 1} failed, falling back to key #${i + 2}.`);
        continue;
      }
      throw err;
    }
  }

  throw lastError ?? new Error("Gemini request failed.");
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


/**
 * Converts raw SDK / HTTP JSON errors into concise, user-friendly messages
 * so raw JSON payloads never leak into the UI.
 */
export function formatUserFacingError(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : String(err ?? "");
  let extracted = raw.trim();

  if (extracted.startsWith("{")) {
    try {
      const parsed = JSON.parse(extracted) as {
        error?: { code?: number; message?: string; status?: string };
        message?: string;
      };
      extracted = parsed.error?.message || parsed.message || fallback;
    } catch {
      // Not valid JSON; fall through to pattern checks
    }
  }

  const lower = extracted.toLowerCase();
  if (lower.includes("gemini_api_key")) {
    return "API key is missing or invalid. Please check your server configuration.";
  }
  if (lower.includes("503") || lower.includes("overloaded") || lower.includes("unavailable")) {
    return "The tutor is a bit busy right now. Please try again in a few seconds.";
  }
  if (lower.includes("429") || lower.includes("quota") || lower.includes("resource_exhausted")) {
    return "Too many requests right now. Please wait a moment and try again.";
  }
  if (lower.includes("401") || lower.includes("403") || lower.includes("api_key_invalid")) {
    return "Authentication failed. Please verify your Gemini API key.";
  }
  if (lower.includes("invalid_argument") || lower.includes("unable to process input image")) {
    return "Could not read that image. Please upload a clear PNG, JPG, or WebP photo.";
  }

  if (!extracted || extracted.startsWith("{") || extracted.length > 160) {
    return fallback;
  }
  return extracted;
}
