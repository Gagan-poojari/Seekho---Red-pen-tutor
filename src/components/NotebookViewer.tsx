"use client";

import React from "react";
import { Check, RotateCcw } from "lucide-react";
import type { DiagnosisResult } from "@/lib/types";
import { MathText } from "./MathText";

interface NotebookViewerProps {
  imageUrl: string;
  diagnosis: DiagnosisResult | null;
  isAnalyzing: boolean;
  onReset: () => void;
}

const MISCONCEPTION_LABELS: Record<string, string> = {
  SIGN_ERROR: "Sign / transposition",
  FORMULA_RECALL: "Formula recall",
  ALGEBRAIC_DISTRIBUTION: "Distribution / expansion",
  ARITHMETIC_SLIP: "Arithmetic slip",
  CONCEPTUAL_GAP: "Conceptual gap",
  NO_ERROR: "No error found",
};

export function NotebookViewer({
  imageUrl,
  diagnosis,
  isAnalyzing,
  onReset,
}: NotebookViewerProps) {
  const brokenStep = diagnosis?.steps.find((s) => s.status === "broken");
  const bb = brokenStep?.boundingBox;

  // Ellipse around the broken line, padded so the handwriting sits inside it.
  let ring: React.CSSProperties | null = null;
  if (!isAnalyzing && bb && bb.length === 4) {
    const [y0, x0, y1, x1] = bb;
    const h = Math.max(40, y1 - y0);
    const w = Math.max(100, x1 - x0);
    ring = {
      top: `${(y0 - h * 0.4) / 10}%`,
      left: `${(x0 - w * 0.09) / 10}%`,
      height: `${(h * 1.8) / 10}%`,
      width: `${(w * 1.18) / 10}%`,
    };
  }

  return (
    <div className="flex h-full flex-col gap-4 rounded-3xl bg-[var(--soft)] p-4">
      <div className="flex items-center justify-between gap-3 px-1">
        <div className="min-w-0">
          <h2 className="truncate text-lg font-bold tracking-tight">
            {diagnosis ? diagnosis.topic : "Reading your page…"}
          </h2>
        </div>
        <button
          onClick={onReset}
          className="group inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold shadow-sm transition hover:bg-[var(--ink)] hover:text-white"
        >
          <RotateCcw className="h-4 w-4 transition-transform duration-500 group-hover:-rotate-180" />
          New photo
        </button>
      </div>

      {/* Photo + red-pen ring */}
      <div className="shrink-0 rounded-2xl bg-white p-3 shadow-sm">
        <div className="relative mx-auto w-fit max-w-full">
          <img
            src={imageUrl}
            alt="Student handwritten maths attempt"
            className="block max-h-[300px] w-auto max-w-full rounded-lg"
          />

          {isAnalyzing && (
            <div className="absolute inset-0 overflow-hidden rounded-lg bg-white/40">
              <div className="scan" />
            </div>
          )}

          {ring && brokenStep && (
            <div
              className="pen-in pointer-events-none absolute rounded-[50%] border-[3px] border-[var(--red)] bg-[var(--red)]/5"
              style={ring}
            >
              <span className="font-hand absolute -top-9 left-2 -rotate-2 whitespace-nowrap rounded-full bg-white px-3 py-0.5 text-2xl leading-tight text-[var(--red)] shadow-sm">
                line {brokenStep.stepNumber} — slipped here
              </span>
              <span className="absolute -right-3 -top-3 flex h-6 w-6 items-center justify-center rounded-full bg-[var(--red)] text-sm font-bold leading-none text-white">
                ×
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Line by line */}
      {diagnosis && !diagnosis.isValidMathsAttempt && (
        <div className="rise rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-sm font-semibold text-[var(--ink)]">
            No maths working detected
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--mute)]">
            This photo doesn&apos;t appear to contain a maths problem or
            handwritten solution. Upload a clear notebook photo or try one of
            the sample pages.
          </p>
        </div>
      )}

      {diagnosis && diagnosis.isValidMathsAttempt && (
        <div className="thin-scroll -mr-1 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-1">
          <div className="rise rounded-2xl bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--mute)]">
                The question
              </span>
              {diagnosis.misconceptionCategory !== "NO_ERROR" && (
                <span className="rounded-full bg-[var(--red)]/10 px-2.5 py-0.5 text-xs font-semibold text-[var(--red)]">
                  {MISCONCEPTION_LABELS[diagnosis.misconceptionCategory] ??
                    diagnosis.misconceptionCategory}
                </span>
              )}
            </div>
            <div className="mt-1.5 text-lg font-semibold">
              <MathText text={diagnosis.problemLatex} block />
            </div>
          </div>

          {diagnosis.steps.map((step, i) => {
            const isBroken = step.status === "broken";
            const isCorrect = step.status === "correct";
            return (
              <div
                key={step.stepNumber}
                className={`rise flex items-center gap-3 rounded-2xl px-4 py-3 ${
                  isBroken
                    ? "bg-[var(--red)] text-white shadow-md"
                    : isCorrect
                    ? "bg-white shadow-sm"
                    : "bg-white/60 text-[var(--mute)]"
                }`}
                style={{ ["--d" as string]: `${100 + i * 70}ms` }}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                    isBroken
                      ? "bg-white text-[var(--red)]"
                      : isCorrect
                      ? "bg-[var(--ok)]/10 text-[var(--ok)]"
                      : "bg-[var(--soft)] text-[var(--mute)]"
                  }`}
                >
                  {isCorrect ? (
                    <Check className="h-4 w-4" strokeWidth={3} />
                  ) : (
                    step.stepNumber
                  )}
                </span>
                <div className="min-w-0 flex-1 overflow-x-auto text-[15px]">
                  <MathText text={step.latex} block />
                </div>
                <span
                  className={`shrink-0 text-xs font-semibold ${
                    isBroken
                      ? "text-white"
                      : isCorrect
                      ? "text-[var(--ok)]"
                      : "text-[var(--mute)]"
                  }`}
                >
                  {isBroken
                    ? "Slipped here"
                    : isCorrect
                    ? "Correct"
                    : "Follows the slip"}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}