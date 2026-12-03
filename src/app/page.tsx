"use client";

import React, { useMemo, useState } from "react";
import { Upload } from "lucide-react";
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
  const [isDragging, setIsDragging] = useState(false);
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

  const landing = !imageUrl;

  return (
    <div
      className="flex min-h-screen flex-col"
      onDragOver={(e) => {
        if (!landing) return;
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={(e) => {
        if (!e.relatedTarget) setIsDragging(false);
      }}
      onDrop={(e) => {
        if (!landing) return;
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files?.[0];
        if (file) handleFileUpload(file);
      }}
    >
      {/* Drop overlay */}
      {isDragging && landing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/90 p-6 backdrop-blur-sm">
          <div className="flex h-full w-full items-center justify-center rounded-[2rem] border-4 border-dashed border-[var(--red)]">
            <p className="text-4xl font-extrabold tracking-tight text-[var(--red)] sm:text-6xl">
              Drop it. We'll mark it.
            </p>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5">
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center"
            title="Back to start"
          >
            <img
              src="/home/logo.png"
              alt="Seekho — Red-Pen Tutor"
              className="-my-3 h-[4.5rem] w-auto object-contain sm:h-20"
            />
          </button>

          <div className="flex items-center gap-4">
            {sessionStats.turns > 0 && (
              <div className="hidden rounded-full bg-[var(--soft)] px-3.5 py-1.5 text-xs font-medium text-[var(--mute)] md:block">
                {sessionStats.turns} turns · {sessionStats.avgLatency}ms avg · ₹
                {sessionStats.totalInr}
              </div>
            )}

            <div
              role="group"
              aria-label="Language"
              className="relative grid grid-cols-2 rounded-full bg-[var(--soft)] p-1 text-sm font-semibold"
            >
              <span
                aria-hidden
                className="absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-[var(--ink)] transition-transform duration-500"
                style={{
                  transform:
                    language === "en" ? "translateX(0)" : "translateX(100%)",
                  transitionTimingFunction: "var(--ease)",
                }}
              />
              <button
                type="button"
                onClick={() => setLanguage("en")}
                className={`relative z-10 rounded-full px-4 py-1.5 transition-colors duration-300 ${
                  language === "en" ? "text-white" : "text-[var(--mute)]"
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLanguage("hinglish")}
                className={`relative z-10 rounded-full px-4 py-1.5 transition-colors duration-300 ${
                  language === "hinglish" ? "text-white" : "text-[var(--mute)]"
                }`}
              >
                Hinglish
              </button>
            </div>
          </div>
        </div>
      </header>

      {error && (
        <div className="rise mx-auto mt-4 w-full max-w-7xl px-5">
          <div className="rounded-2xl bg-[var(--red)] px-5 py-3 text-sm font-medium text-white">
            {error}
          </div>
        </div>
      )}

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-5 py-5">
        {landing ? (
          <section className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center py-10 text-center">
            <h1
              className="rise text-[clamp(2.8rem,9vw,7rem)] font-extrabold leading-[0.95] tracking-[-0.045em]"
              style={{ ["--d" as string]: "0ms" }}
            >
              Find the line
              <br />
              where it{" "}
              <span className="relative inline-block whitespace-nowrap">
                went wrong
                <svg
                  aria-hidden
                  viewBox="0 0 560 130"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute -left-[7%] -top-[16%] h-[134%] w-[114%] overflow-visible"
                >
                  <path
                    d="M80 22 C 230 -8, 480 0, 534 44 C 574 86, 410 128, 272 124 C 110 120, -6 92, 20 52 C 38 22, 140 8, 250 8"
                    pathLength={1}
                    fill="none"
                    stroke="var(--red)"
                    strokeWidth="6"
                    strokeLinecap="round"
                    className="draw"
                    style={{ ["--d" as string]: "0.7s" }}
                  />
                </svg>
              </span>
              .
            </h1>

            <p
              className="rise mt-8 max-w-lg text-lg text-[var(--mute)] sm:text-xl"
              style={{ ["--d" as string]: "120ms" }}
            >
              Snap your notebook page. Seekho marks the exact line in red, then
              gives you a nudge, not the answer.
            </p>

            <label
              className="rise group mt-10 inline-flex cursor-pointer items-center gap-4 rounded-full bg-[var(--ink)] py-3 pl-8 pr-3 text-lg font-semibold text-white transition duration-300 hover:bg-[var(--red)] active:scale-[0.98]"
              style={{ ["--d" as string]: "220ms" }}
            >
              Upload a notebook photo
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[var(--ink)] transition-transform duration-500 group-hover:-rotate-12">
                <Upload className="h-5 w-5" />
              </span>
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
            <p
              className="rise mt-3 text-sm text-[var(--mute)]"
              style={{ ["--d" as string]: "280ms" }}
            >
              or drag a photo anywhere on this page
            </p>

            <ol
              className="rise mt-10 flex flex-wrap justify-center gap-x-8 gap-y-3 text-sm font-semibold"
              style={{ ["--d" as string]: "340ms" }}
            >
              {["Snap it", "See the slip", "Fix it yourself"].map((s, i) => (
                <li key={s} className="flex items-center gap-2.5">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-[var(--red)] text-xs text-[var(--red)]">
                    {i + 1}
                  </span>
                  {s}
                </li>
              ))}
            </ol>

            <div
              className="rise mt-20 w-full text-left"
              style={{ ["--d" as string]: "420ms" }}
            >
              <p className="mb-5 text-xl font-bold tracking-tight">
                No photo handy? Try a marked page.
              </p>
              <div className="grid gap-6 sm:grid-cols-3">
                {SAMPLE_NOTEBOOKS.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => handleLoadSample(sample)}
                    className="group text-left"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-[var(--soft)]">
                      <img
                        src={sample.imagePath}
                        alt=""
                        className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]"
                      />
                      <span className="absolute left-3 top-3 max-w-[85%] truncate rounded-full bg-white px-3 py-1 text-[11px] font-semibold shadow-sm">
                        {sample.topic}
                      </span>
                      <span className="absolute bottom-3 right-3 translate-y-2 rounded-full bg-[var(--red)] px-3.5 py-1.5 text-xs font-semibold text-white opacity-0 transition duration-500 group-hover:translate-y-0 group-hover:opacity-100">
                        Mark this page →
                      </span>
                    </div>
                    <p className="mt-3 text-base font-bold leading-snug">
                      {sample.title}
                    </p>
                    <p className="mt-0.5 text-sm text-[var(--mute)]">
                      {sample.mistakePreview}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </section>
        ) : (
          <div className="grid flex-1 gap-4 lg:h-[calc(100vh-7.5rem)] lg:grid-cols-12">
            <div
              className="rise min-h-0 lg:col-span-5"
              style={{ ["--d" as string]: "0ms" }}
            >
              <NotebookViewer
                imageUrl={imageUrl}
                diagnosis={diagnosis}
                isAnalyzing={isAnalyzing}
                onReset={handleReset}
              />
            </div>
            <div
              className="rise min-h-[70vh] lg:col-span-7 lg:min-h-0"
              style={{ ["--d" as string]: "120ms" }}
            >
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