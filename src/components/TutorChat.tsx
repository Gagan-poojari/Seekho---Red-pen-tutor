"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Send,
  ShieldCheck,
} from "lucide-react";
import type { ChatMessage, LanguageMode, ScaffoldingLevel } from "@/lib/types";
import { MathText } from "./MathText";

interface TutorChatProps {
  messages: ChatMessage[];
  scaffoldingLevel: ScaffoldingLevel;
  language: LanguageMode;
  problemSolved: boolean;
  isSending: boolean;
  onSendMessage: (text: string) => void;
}

const SCAFFOLDING_STEPS: { level: ScaffoldingLevel; label: string; desc: string }[] = [
  { level: 0, label: "L0 Pinpoint", desc: "Point at broken line" },
  { level: 1, label: "L1 Rule Recall", desc: "Refresh core concept" },
  { level: 2, label: "L2 Micro-Example", desc: "Simpler parallel problem" },
  { level: 3, label: "L3 Fill-Blank", desc: "Scaffold single line" },
];

export function TutorChat({
  messages,
  scaffoldingLevel,
  language,
  problemSolved,
  isSending,
  onSendMessage,
}: TutorChatProps) {
  const [input, setInput] = useState("");
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSending]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isSending) return;
    onSendMessage(input.trim());
    setInput("");
  };

  const quickPrompts =
    language === "hinglish"
      ? ["Samajh nahi aaya", "Ek simple example do"]
      : ["I don't understand", "Can you give a simpler example?"];

  return (
    <div className="flex h-full flex-col rounded-xl border border-stone-200 bg-white shadow-xs">
      {/* Adaptive Scaffolding Ladder */}
      <div className="border-b border-stone-200 bg-stone-50/70 px-4 py-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-semibold text-stone-700">
            Hint Progression
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
            <ShieldCheck className="h-3 w-3" />
            No-Spoiler Guardrail
          </span>
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {SCAFFOLDING_STEPS.map((step) => {
            const active = scaffoldingLevel === step.level;
            const passed = scaffoldingLevel > step.level;
            return (
              <div
                key={step.level}
                title={step.desc}
                className={`rounded-lg border px-2 py-1.5 text-center transition ${
                  active
                    ? "border-red-300 bg-red-50 text-red-900"
                    : passed
                    ? "border-stone-200 bg-white text-stone-500"
                    : "border-transparent bg-stone-100/80 text-stone-400"
                }`}
              >
                <div className="text-[11px] font-semibold">{step.label}</div>
                <div className="hidden truncate text-[10px] sm:block">
                  {step.desc}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Chat Messages */}
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.map((msg) => {
          const isTutor = msg.role === "tutor";
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isTutor ? "items-start" : "items-end"}`}
            >
              <div
                className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  isTutor
                    ? "rounded-tl-sm border border-stone-200 bg-stone-50 text-stone-800"
                    : "rounded-tr-sm bg-stone-900 text-white"
                }`}
              >
                <MathText text={msg.content} />
              </div>

              {isTutor && (msg.telemetry || msg.answerLeakBlocked) && (
                <div className="mt-1 flex items-center gap-2 px-1 text-[10px] text-stone-400">
                  {msg.scaffoldingLevel !== undefined && (
                    <span className="font-medium text-red-700">
                      Level {msg.scaffoldingLevel}
                    </span>
                  )}
                  {msg.telemetry && (
                    <span>
                      {msg.telemetry.latencyMs}ms • ₹{msg.telemetry.estimatedCostInr}
                    </span>
                  )}
                  {msg.answerLeakBlocked && (
                    <span className="rounded bg-amber-100 px-1.5 py-0.2 text-amber-800">
                      Spoiler Redacted
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {isSending && (
          <div className="flex items-start">
            <div className="rounded-2xl rounded-tl-sm border border-stone-200 bg-stone-50 px-4 py-3 text-xs text-stone-500">
              Reviewing your step...
            </div>
          </div>
        )}

        {problemSolved && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            Well done - you spotted the mistake and solved it yourself.
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Input Area */}
      <div className="border-t border-stone-200 p-3">
        {!problemSolved && (
          <div className="mb-2 flex flex-wrap gap-1.5">
            {quickPrompts.map((q) => (
              <button
                key={q}
                type="button"
                disabled={isSending}
                onClick={() => onSendMessage(q)}
                className="rounded-full border border-stone-200 bg-stone-50 px-3 py-1 text-xs font-medium text-stone-600 transition hover:border-stone-400 hover:bg-stone-100 hover:text-stone-900 disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isSending}
            placeholder={
              language === "hinglish"
                ? "Apna corrected step ya doubt likho..."
                : "Type your corrected step or ask for help..."
            }
            className="flex-1 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-500 focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={!input.trim() || isSending}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-red-700 text-white transition hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
