"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Check } from "lucide-react";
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

const MATH_SYMBOLS = ["x²", "√", "±", "÷", "×", "θ", "="];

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
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const scrollToBottom = () => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isSending]);

  useEffect(() => {
    if (!isSending && messages.length > 0) {
      textareaRef.current?.focus();
    }
  }, [isSending, messages.length]);

  // Auto-resize textarea up to 4 lines
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 112)}px`;
  }, [input]);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollBtn(distanceFromBottom > 120);
  };

  const insertSymbol = (sym: string) => {
    const el = textareaRef.current;
    if (!el) {
      setInput((prev) => prev + sym);
      return;
    }
    const start = el.selectionStart ?? input.length;
    const end = el.selectionEnd ?? input.length;
    const next = input.slice(0, start) + sym + input.slice(end);
    setInput(next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + sym.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const submitMessage = () => {
    if (!input.trim() || isSending) return;
    onSendMessage(input.trim());
    setInput("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitMessage();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submitMessage();
    }
  };

  const quickPrompts =
    language === "hinglish"
      ? ["Samajh nahi aaya", "Ek simple example do", "Kya mera step sahi hai?"]
      : ["I don't understand", "Give me a simpler example", "Is my step right?"];

  let lastTutorId: string | null = null;
  for (const m of messages) if (m.role === "tutor") lastTutorId = m.id;

  const current = SCAFFOLDING_STEPS[scaffoldingLevel];

  return (
    <div className="relative flex h-full flex-col overflow-hidden rounded-3xl border border-[var(--line)] bg-white">
      {/* Hint Progression Bar */}
      <div className="px-5 pb-4 pt-4 sm:px-6">
        <div className="flex items-end justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-block h-2 w-2 rounded-full bg-[var(--red)]" />
            <p className="text-sm font-bold tracking-tight sm:text-base">
              {current?.label}
            </p>
          </div>
          <p className="text-xs font-medium text-[var(--mute)]">
            Hint {scaffoldingLevel + 1} of 4 · {current?.desc}
          </p>
        </div>

        <div className="mt-2.5 flex items-center" aria-hidden>
          <div className="grid flex-1 grid-cols-4 gap-1.5">
            {SCAFFOLDING_STEPS.map((s) => (
              <span
                key={s.level}
                className="relative h-2 overflow-hidden rounded-full bg-[var(--soft)]"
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
        </div>

        <div className="mt-1.5 grid grid-cols-4 gap-1.5 text-[11px] font-semibold">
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

      {/* Conversation Area */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="thin-scroll relative min-h-0 flex-1 space-y-4 overflow-y-auto border-t border-[var(--line)] px-5 py-5 sm:px-6"
      >
        {messages.length === 0 && isSending && (
          <div className="rise flex items-start gap-3 rounded-2xl border border-[var(--line)] bg-[var(--soft)]/60 p-4">
            <PenMark className="mt-0.5 h-6 w-6 shrink-0 animate-pulse" />
            <div>
              <p className="text-sm font-semibold text-[var(--ink)]">
                Reading your notebook &amp; checking each step…
              </p>
              <p className="mt-0.5 text-xs text-[var(--mute)]">
                Finding the first line where the working slipped.
              </p>
            </div>
          </div>
        )}

        {messages.map((msg) => {
          const isTutor = msg.role === "tutor";
          const isCurrent = msg.id === lastTutorId;
          return (
            <div
              key={msg.id}
              className={`rise flex ${isTutor ? "justify-start" : "justify-end"}`}
            >
              {isTutor ? (
                <div
                  className={`flex max-w-[92%] gap-3 rounded-2xl px-4 py-3.5 transition-colors duration-300 ${
                    isCurrent
                      ? "border border-[var(--line)] bg-[var(--soft)]/65"
                      : "bg-transparent px-1 py-1"
                  }`}
                >
                  <PenMark
                    className={`mt-0.5 shrink-0 ${
                      isCurrent ? "h-6 w-6" : "h-4 w-4 opacity-40"
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div
                      className={
                        isCurrent
                          ? "text-[15.5px] font-medium leading-relaxed text-[var(--ink)] sm:text-[16.5px]"
                          : "text-[14px] leading-relaxed text-[var(--mute)]"
                      }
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
                          <span className="rounded-full bg-white px-2 py-0.5 text-[var(--ink)] shadow-xs">
                            Answer withheld
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="max-w-[82%] rounded-2xl rounded-br-sm bg-[var(--ink)] px-4 py-2.5 text-[14.5px] leading-relaxed text-white sm:text-[15px]">
                  <MathText text={msg.content} />
                </div>
              )}
            </div>
          );
        })}

        {messages.length > 0 && isSending && (
          <div className="rise flex items-center gap-3 px-1">
            <PenMark className="h-5 w-5 shrink-0 opacity-40" />
            <div className="dots py-1.5" aria-label="Reviewing your step">
              <span />
              <span />
              <span />
            </div>
          </div>
        )}

        {problemSolved && (
          <div className="rise flex items-center gap-3 rounded-2xl border border-[var(--ok)]/20 bg-[var(--ok)]/10 px-4 py-3.5 text-sm font-semibold text-[var(--ok)] sm:text-base">
            <Check className="h-5 w-5 shrink-0" strokeWidth={3} />
            You found the slip and fixed it yourself.
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Scroll-to-bottom pill */}
      {showScrollBtn && (
        <button
          type="button"
          onClick={scrollToBottom}
          className="absolute bottom-36 right-6 z-10 inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--ink)] shadow-md transition hover:bg-[var(--soft)]"
        >
          <ArrowDown className="h-3.5 w-3.5" />
          Latest
        </button>
      )}

      {/* Composer */}
      <div className="border-t border-[var(--line)] bg-white px-5 pb-4 pt-3 sm:px-6">
        {!problemSolved && (
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {quickPrompts.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={isSending}
                  onClick={() => onSendMessage(q)}
                  className="rounded-full bg-[var(--soft)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] transition hover:bg-[var(--ink)] hover:text-white disabled:opacity-40"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Quick Math Symbol Bar */}
            <div className="hidden items-center gap-1 sm:flex" aria-label="Insert math symbol">
              {MATH_SYMBOLS.map((sym) => (
                <button
                  key={sym}
                  type="button"
                  disabled={isSending}
                  onClick={() => insertSymbol(sym)}
                  className="rounded-md border border-[var(--line)] bg-white px-2 py-0.5 text-xs font-semibold text-[var(--mute)] transition hover:border-[var(--ink)] hover:text-[var(--ink)] disabled:opacity-40"
                >
                  {sym}
                </button>
              ))}
            </div>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="flex items-end gap-2 rounded-2xl border-2 border-[var(--line)] bg-white py-1.5 pl-4 pr-1.5 transition-colors focus-within:border-[var(--ink)]"
        >
          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isSending}
            placeholder={
              language === "hinglish"
                ? "Apna corrected step ya doubt likho… (Enter to send)"
                : "Write your corrected line, or ask for a nudge… (Enter to send)"
            }
            className="thin-scroll max-h-28 flex-1 resize-none bg-transparent py-2 text-sm leading-relaxed placeholder:text-[var(--mute)]/70 focus:outline-none sm:text-[15px]"
          />
          <button
            type="submit"
            aria-label="Send"
            disabled={!input.trim() || isSending}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--ink)] text-white transition duration-300 hover:bg-[var(--red)] active:scale-95 disabled:opacity-25 disabled:hover:bg-[var(--ink)]"
          >
            <ArrowUp className="h-4 w-4" strokeWidth={2.5} />
          </button>
        </form>
      </div>
    </div>
  );
}
