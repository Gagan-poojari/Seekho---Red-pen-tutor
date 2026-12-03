"use client";

import React from "react";
import { AlertCircle, CheckCircle2, MinusCircle, RotateCcw } from "lucide-react";
import type { DiagnosisResult } from "@/lib/types";
import { MathText } from "./MathText";

interface NotebookViewerProps {
  imageUrl: string;
  diagnosis: DiagnosisResult | null;
  isAnalyzing: boolean;
  onReset: () => void;
}

const MISCONCEPTION_LABELS: Record<string, string> = {
  SIGN_ERROR: "Sign / Transposition Error",
  FORMULA_RECALL: "Formula Recall Slip",
  ALGEBRAIC_DISTRIBUTION: "Distribution / Expansion Error",
  ARITHMETIC_SLIP: "Arithmetic Slip",
  CONCEPTUAL_GAP: "Conceptual Misunderstanding",
  NO_ERROR: "No Error Found",
};

export function NotebookViewer({
  imageUrl,
  diagnosis,
  isAnalyzing,
  onReset,
}: NotebookViewerProps) {
  const brokenStep = diagnosis?.steps.find((s) => s.status === "broken");

  return (
    <div className="flex h-full flex-col gap-4 rounded-xl border border-stone-200 bg-white p-4 shadow-xs">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-stone-900">
            Student Notebook
          </h2>
          {diagnosis && (
            <p className="text-xs text-stone-500">
              Topic: <span className="font-medium text-stone-700">{diagnosis.topic}</span>
            </p>
          )}
        </div>
        <button
          onClick={onReset}
          className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-medium text-stone-600 transition hover:bg-stone-50 hover:text-stone-900"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          New Photo
        </button>
      </div>

      {/* Notebook Image + Red-Pen Bounding Box Overlay */}
      <div className="relative overflow-hidden rounded-xl border border-stone-200 bg-stone-100">
        <img
          src={imageUrl}
          alt="Student handwritten maths attempt"
          className="max-h-[340px] w-full object-contain"
        />

        {isAnalyzing && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/40 backdrop-blur-[2px]">
            <div className="h-8 w-8 animate-spin rounded-full border-3 border-white border-t-transparent" />
            <p className="mt-2 rounded-full bg-slate-900/80 px-3 py-1 text-xs font-medium text-white">
              Reading handwriting & diagnosing steps...
            </p>
          </div>
        )}

        {!isAnalyzing &&
          brokenStep?.boundingBox &&
          brokenStep.boundingBox.length === 4 && (
            <div
              className="red-pen-box pointer-events-none absolute rounded-md border-2 border-red-500 bg-red-500/10"
              style={{
                top: `${Math.max(0, brokenStep.boundingBox[0] / 10)}%`,
                left: `${Math.max(0, brokenStep.boundingBox[1] / 10)}%`,
                height: `${Math.max(
                  4,
                  (brokenStep.boundingBox[2] - brokenStep.boundingBox[0]) / 10
                )}%`,
                width: `${Math.max(
                  10,
                  (brokenStep.boundingBox[3] - brokenStep.boundingBox[1]) / 10
                )}%`,
              }}
            >
              <span className="absolute -top-6 left-0 whitespace-nowrap rounded-md bg-red-600 px-2 py-0.5 text-[11px] font-semibold text-white shadow">
                Step {brokenStep.stepNumber} • Thinking broke here
              </span>
            </div>
          )}
      </div>

      {/* Parsed Step-by-Step Breakdown */}
      {diagnosis && (
        <div className="flex flex-1 flex-col gap-3 overflow-y-auto pr-1">
          <div className="rounded-xl border border-stone-200 bg-stone-50 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                Detected Question
              </span>
              {diagnosis.misconceptionCategory !== "NO_ERROR" && (
                <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-[11px] font-semibold text-red-700">
                  {MISCONCEPTION_LABELS[diagnosis.misconceptionCategory] ??
                    diagnosis.misconceptionCategory}
                </span>
              )}
            </div>
            <div className="mt-1 text-sm font-medium text-stone-900">
              <MathText text={diagnosis.problemLatex} block />
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
              Line-by-Line Diagnostic
            </p>
            {diagnosis.steps.map((step) => {
              const isBroken = step.status === "broken";
              const isCorrect = step.status === "correct";
              return (
                <div
                  key={step.stepNumber}
                  className={`flex items-start gap-2.5 rounded-xl border p-2.5 text-sm transition ${
                    isBroken
                      ? "border-red-300 bg-red-50/80"
                      : isCorrect
                      ? "border-emerald-200 bg-emerald-50/40"
                      : "border-amber-200 bg-amber-50/40 opacity-80"
                  }`}
                >
                  <div className="mt-0.5 shrink-0">
                    {isBroken ? (
                      <AlertCircle className="h-4 w-4 text-red-600" />
                    ) : isCorrect ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <MinusCircle className="h-4 w-4 text-amber-500" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-700">
                        Step {step.stepNumber}
                      </span>
                      <span
                        className={`text-[10px] font-semibold uppercase ${
                          isBroken
                            ? "text-red-600"
                            : isCorrect
                            ? "text-emerald-700"
                            : "text-amber-700"
                        }`}
                      >
                        {isBroken
                          ? "Broke here"
                          : isCorrect
                          ? "Valid"
                          : "Affected downstream"}
                      </span>
                    </div>
                    <div className="mt-1 overflow-x-auto text-slate-900">
                      <MathText text={step.latex} block />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
