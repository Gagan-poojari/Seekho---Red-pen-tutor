"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowUp, Check } from "lucide-react";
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
  { level: 0, label: "Pinpoint", desc: "Look at the marked line" },
  { level: 1, label: "Recall", desc: "Refresh the rule" },
  { level: 2, label: "Example", desc: "Try a simpler one" },
  { level: 3, label: "Fill in", desc: "Complete the line" },
];

function PenMark({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 28 28"
      className={className}
      fill="none"
      stroke="var(--red)"
      strokeWidth="2.4"
      strokeLinecap="round"
    >
      <ellipse cx="14" cy="14" rx="11.5" ry="8.5" transform="rotate(-8 14 14)" />
      <path d="M10.5 11l7 6M17.5 11l-7 6" />
    </svg>
  );
}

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
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, isSending]);

  useEffect(() => {
    if (!isSending && messages.length > 1) inputRef.current?.focus();
  }, [isSending, messages.length]);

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

  let lastTutorId: string | null = null;
  for (const m of messages) if (m.role === "tutor") lastTutorId = m.id;

  const current = SCAFFOLDING_STEPS[scaffoldingLevel];

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-3xl border border-[var(--line)] bg-white">
      {/* Ink gauge */}
      <div className="px-6 pb-5 pt-5">
        <div className="flex items-end justify-between">
          <p className="text-base font-bold tracking-tight">{current?.label}</p>
          <p className="text-xs font-medium text-[var(--mute)]">
            Hint {scaffoldingLevel + 1} of 4 · {current?.desc}
          </p>
        </div>

        <div className="mt-3 flex items-center" aria-hidden>
          <div className="grid flex-1 grid-cols-4 gap-1">
            {SCAFFOLDING_STEPS.map((s) => (
              <span
                key={s.level}
                className="relative h-3.5 overflow-hidden rounded-full bg-[var(--soft)]"
              >
                <span
                  className="absolute inset-0 origin-left bg-[var(--red)] transition-transform duration-700"
                  style={{
                    transform:
                      scaffoldingLevel >= s.level ? "scaleX(1)" : "scaleX(0)",
                    transitionTimingFunction: "var(--ease)",
                    transitionDelay: `${s.level * 90}ms`,
                  }}
                />
              </span>
            ))}
          </div>
          <span
            className="ml-1 h-3.5 w-5 bg-[var(--ink)]"
            style={{ clipPath: "polygon(0 0, 100% 50%, 0 100%)" }}
          />
        </div>
        <div className="mt-2 grid grid-cols-4 gap-1 pr-6 text-[11px] font-semibold">
          {SCAFFOLDING_STEPS.map((s) => (
            <span
              key={s.level}
              className={
                scaffoldingLevel === s.level
                  ? "text-[var(--ink)]"
                  : "text-[var(--mute)]/70"
              }
            >
              {s.label}
            </span>
          ))}
        </div>
      </div>

      {/* Conversation: the current question is big, the past recedes */}
      <div className="thin-scroll min-h-0 flex-1 space-y-6 overflow-y-auto border-t border-[var(--line)] px-6 py-6">
        {messages.map((msg) => {
          const isTutor = msg.role === "tutor";
          const isCurrent = msg.id === lastTutorId;
          return (
            <div
              key={msg.id}
              className={`rise flex ${isTutor ? "justify-start" : "justify-end"}`}
            >
              {isTutor ? (
                <div className="flex max-w-full gap-3">
                  <PenMark
                    className={`mt-1 shrink-0 ${isCurrent ? "h-7 w-7" : "h-5 w-5 opacity-40"}`}
                  />
                  <div>
                    <div
                      className={`transition-all duration-500 ${
                        isCurrent
                          ? "text-[1.4rem] font-semibold leading-[1.35] tracking-tight text-[var(--ink)] sm:text-[1.65rem]"
                          : "text-[15px] leading-relaxed text-[var(--mute)]"
                      }`}
                    >
                      <MathText text={msg.content} />
                    </div>
                    {(msg.telemetry || msg.answerLeakBlocked) && (
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium text-[var(--mute)]/80">
                        {msg.scaffoldingLevel !== undefined && (
                          <span className="text-[var(--red)]">
                            {SCAFFOLDING_STEPS[msg.scaffoldingLevel]?.label}
                          </span>
                        )}
                        {msg.telemetry && (
                          <span>
                            {msg.telemetry.latencyMs}ms · ₹
                            {msg.telemetry.estimatedCostInr}
                          </span>
                        )}
                        {msg.answerLeakBlocked && (
                          <span className="rounded-full bg-[var(--soft)] px-2 py-0.5 text-[var(--ink)]">
                            Answer withheld
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="max-w-[80%] rounded-2xl rounded-br-sm bg-[var(--ink)] px-4 py-2.5 text-[15px] leading-relaxed text-white">
                  <MathText text={msg.content} />
                </div>
              )}
            </div>
          );
        })}

        {isSending && (
          <div className="rise flex gap-3">
            <PenMark className="mt-0.5 h-6 w-6 shrink-0 opacity-40" />
            <div className="dots py-2" aria-label="Reviewing your step">
              <span />
              <span />
              <span />
            </div>
          </div>
        )}

        {problemSolved && (
          <div className="rise flex items-center gap-3 rounded-2xl bg-[var(--ok)]/10 px-5 py-4 text-base font-semibold text-[var(--ok)]">
            <Check className="h-5 w-5 shrink-0" strokeWidth={3} />
            You found the slip and fixed it yourself.
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Composer */}
      <div className="px-6 pb-5 pt-3">
        {!problemSolved && (
          <div className="mb-3 flex flex-wrap gap-2">
            {quickPrompts.map((q) => (
              <button
                key={q}
                type="button"
                disabled={isSending}
                onClick={() => onSendMessage(q)}
                className="rounded-full bg-[var(--soft)] px-4 py-2 text-sm font-medium transition hover:bg-[var(--ink)] hover:text-white disabled:opacity-40"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 rounded-full border-2 border-[var(--line)] py-1.5 pl-5 pr-1.5 transition-colors focus-within:border-[var(--ink)]"
        >
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isSending}
            placeholder={
              language === "hinglish"
                ? "Apna corrected step ya doubt likho…"
                : "Write your corrected line, or ask for a nudge…"
            }
            className="flex-1 bg-transparent py-2 text-base placeholder:text-[var(--mute)]/70 focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Send"
            disabled={!input.trim() || isSending}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[var(--ink)] text-white transition duration-300 hover:bg-[var(--red)] active:scale-95 disabled:opacity-25 disabled:hover:bg-[var(--ink)]"
          >
            <ArrowUp className="h-5 w-5" strokeWidth={2.5} />
          </button>
        </form>
      </div>
    </div>
  );
}