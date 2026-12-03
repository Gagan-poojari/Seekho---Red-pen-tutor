"use client";

import React, { useMemo, useState } from "react";
import { Languages, Upload } from "lucide-react";
import { NotebookViewer } from "@/components/NotebookViewer";
import { TutorChat } from "@/components/TutorChat";
import type {
  ChatMessage,
  DiagnosisResult,
  LanguageMode,
  ScaffoldingLevel,
  TutorTurnResponse,
} from "@/lib/types";

interface SampleNotebook {
  id: string;
  title: string;
  topic: string;
  mistakePreview: string;
  imagePath: string;
}

const SAMPLE_NOTEBOOKS: SampleNotebook[] = [
  {
    id: "quadratic",
    title: "Quadratic Equation (Sign Error)",
    topic: "Ch 4: Quadratic Equations",
    mistakePreview: "Forgot to flip sign when transposing -5x",
    imagePath: "/samples/quadratic-sign-error.png",
  },
  {
    id: "identity",
    title: "Algebraic Identity (a + b)² Trap",
    topic: "Ch 2: Polynomials",
    mistakePreview: "Expanded (x + 3)² as x² + 9 (missed 2ab)",
    imagePath: "/samples/identity-expansion-error.png",
  },
  {
    id: "trig",
    title: "Trigonometry Ratio Mix-up",
    topic: "Ch 8: Introduction to Trigonometry",
    mistakePreview: "Used sin θ = Base/Hypotenuse instead of P/H",
    imagePath: "/samples/trig-ratio-error.png",
  },
];

export default function HomePage() {
  const [language, setLanguage] = useState<LanguageMode>("en");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [diagnosis, setDiagnosis] = useState<DiagnosisResult | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [scaffoldingLevel, setScaffoldingLevel] = useState<ScaffoldingLevel>(0);
  const [currentStepNumber, setCurrentStepNumber] = useState<number>(1);
  const [problemSolved, setProblemSolved] = useState(false);

  const sessionStats = useMemo(() => {
    let totalInr = diagnosis?.telemetry.estimatedCostInr ?? 0;
    let totalLatency = diagnosis?.telemetry.latencyMs ?? 0;
    let count = diagnosis ? 1 : 0;

    for (const m of messages) {
      if (m.telemetry) {
        totalInr += m.telemetry.estimatedCostInr;
        totalLatency += m.telemetry.latencyMs;
        count += 1;
      }
    }
    return {
      totalInr: totalInr.toFixed(3),
      avgLatency: count > 0 ? Math.round(totalLatency / count) : 0,
      turns: count,
    };
  }, [diagnosis, messages]);

  const analyzeImage = async (
    base64DataUrl: string,
    mimeType: string,
    lang: LanguageMode = language
  ) => {
    setError(null);
    setImageUrl(base64DataUrl);
    setIsAnalyzing(true);
    setDiagnosis(null);
    setMessages([]);
    setScaffoldingLevel(0);
    setProblemSolved(false);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: base64DataUrl,
          mimeType,
          language: lang,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Analysis failed.");
      }

      const diag = data as DiagnosisResult;
      setDiagnosis(diag);
      setCurrentStepNumber(diag.firstErrorStepNumber ?? 1);
      setMessages([
        {
          id: `tutor-${Date.now()}`,
          role: "tutor",
          content: diag.initialPrompt,
          scaffoldingLevel: 0,
          telemetry: diag.telemetry,
        },
      ]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not analyze notebook photo."
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleFileUpload = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Please upload a PNG, JPG, or WebP image of the notebook.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        analyzeImage(reader.result, file.type);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleLoadSample = async (sample: SampleNotebook) => {
    try {
      const res = await fetch(sample.imagePath);
      const blob = await res.blob();
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          analyzeImage(reader.result, blob.type || "image/png");
        }
      };
      reader.readAsDataURL(blob);
    } catch {
      setError("Failed to load sample notebook image.");
    }
  };

  const handleSendMessage = async (text: string) => {
    if (!diagnosis) return;

    const studentMsg: ChatMessage = {
      id: `student-${Date.now()}`,
      role: "student",
      content: text,
    };

    const updatedHistory = [...messages, studentMsg];
    setMessages(updatedHistory);
    setIsSending(true);
    setError(null);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          diagnosis,
          currentStepNumber,
          scaffoldingLevel,
          language,
          history: updatedHistory,
          studentMessage: text,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Tutor reply failed.");
      }

      const turn = data as TutorTurnResponse;
      setScaffoldingLevel(turn.nextScaffoldingLevel);
      if (turn.stepFixed && !turn.problemSolved) {
        setCurrentStepNumber((prev) => prev + 1);
      }
      if (turn.problemSolved) {
        setProblemSolved(true);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `tutor-${Date.now()}`,
          role: "tutor",
          content: turn.reply,
          scaffoldingLevel: turn.nextScaffoldingLevel,
          telemetry: turn.telemetry,
          answerLeakBlocked: turn.answerLeakBlocked,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send message.");
    } finally {
      setIsSending(false);
    }
  };

  const handleReset = () => {
    setImageUrl(null);
    setDiagnosis(null);
    setMessages([]);
    setError(null);
    setScaffoldingLevel(0);
    setProblemSolved(false);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#faf8f5]">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleReset}
              className="flex items-center rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
              title="Back to home"
            >
              <img
                src="/home/logo.png"
                alt="Seekho - Red-Pen Tutor"
                className="h-10 w-auto object-contain sm:h-11"
              />
            </button>
            <span className="hidden border-l border-stone-200 pl-3 text-xs font-medium text-stone-500 sm:inline-block">
              Class 10 Maths
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Live Cost & Latency Telemetry */}
            {sessionStats.turns > 0 && (
              <div className="hidden items-center gap-2 rounded-full border border-stone-200 bg-stone-50 px-3 py-1 text-xs text-stone-600 md:inline-flex">
                <span>Avg {sessionStats.avgLatency}ms</span>
                <span className="text-stone-300">|</span>
                <span>Session Cost: ₹{sessionStats.totalInr}</span>
              </div>
            )}

            {/* English / Hinglish Toggle */}
            <div className="inline-flex items-center rounded-lg border border-stone-200 bg-stone-100 p-0.5">
              <button
                type="button"
                onClick={() => setLanguage("en")}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                  language === "en"
                    ? "bg-white text-stone-900 shadow-xs"
                    : "text-stone-500 hover:text-stone-800"
                }`}
              >
                <Languages className="h-3.5 w-3.5" />
                English
              </button>
              <button
                type="button"
                onClick={() => setLanguage("hinglish")}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                  language === "hinglish"
                    ? "bg-white text-stone-900 shadow-xs"
                    : "text-stone-500 hover:text-stone-800"
                }`}
              >
                Hinglish
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Error Banner */}
      {error && (
        <div className="mx-auto mt-4 w-full max-w-7xl px-4">
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col p-4">
        {!imageUrl ? (
          <div className="mx-auto my-auto flex w-full max-w-3xl flex-col gap-6 py-8">
            <div className="text-center">
              <h1 className="text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
                Check a handwritten maths solution
              </h1>
              <p className="mx-auto mt-2 max-w-xl text-sm text-stone-600">
                Instead of giving away the full answer, Seekho marks the exact
                line where a step went wrong and guides you to fix it yourself.
              </p>
            </div>

            {/* Upload Dropzone */}
            <label className="group flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-stone-300 bg-white p-10 text-center transition hover:border-red-400 hover:bg-red-50/20">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-stone-100 text-stone-700 transition group-hover:bg-red-50 group-hover:text-red-700">
                <Upload className="h-6 w-6" />
              </div>
              <p className="mt-3 text-sm font-semibold text-stone-900">
                Click to upload a notebook photo
              </p>
              <p className="mt-1 text-xs text-stone-500">
                PNG, JPG, or WebP • Works with handwritten Class 10 problems
              </p>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileUpload(file);
                }}
              />
            </label>

            {/* 1-Click Sample Notebooks */}
            <div>
              <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-stone-500">
                Or try a sample Class 10 notebook
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                {SAMPLE_NOTEBOOKS.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => handleLoadSample(sample)}
                    className="flex flex-col items-start rounded-xl border border-stone-200 bg-white p-3.5 text-left transition hover:border-stone-400 hover:shadow-xs"
                  >
                    <span className="text-[11px] font-semibold text-red-700">
                      {sample.topic}
                    </span>
                    <span className="mt-1 text-sm font-semibold text-stone-900">
                      {sample.title}
                    </span>
                    <span className="mt-1 text-xs text-stone-500">
                      {sample.mistakePreview}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="grid flex-1 gap-4 lg:grid-cols-12" style={{ minHeight: "76vh" }}>
            <div className="lg:col-span-5">
              <NotebookViewer
                imageUrl={imageUrl}
                diagnosis={diagnosis}
                isAnalyzing={isAnalyzing}
                onReset={handleReset}
              />
            </div>
            <div className="lg:col-span-7">
              <TutorChat
                messages={messages}
                scaffoldingLevel={scaffoldingLevel}
                language={language}
                problemSolved={problemSolved}
                isSending={isSending || isAnalyzing}
                onSendMessage={handleSendMessage}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
