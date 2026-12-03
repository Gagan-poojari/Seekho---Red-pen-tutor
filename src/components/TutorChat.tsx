"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Check, RotateCcw } from "lucide-react";
import type { ChatMessage, LanguageMode, ScaffoldingLevel } from "@/lib/types";
import { MathText } from "./MathText";

interface TutorChatProps {
  messages: ChatMessage[];
  scaffoldingLevel: ScaffoldingLevel;
  language: LanguageMode;
  problemSolved: boolean;
  isSending: boolean;
  isValidMathsAttempt?: boolean;
  onSendMessage: (text: string) => void;
  onReset?: () => void;
}

const SCAFFOLDING_STEPS: { level: ScaffoldingLevel; label: string; desc: string }[] = [
  { level: 0, label: "Pinpoint", desc: "Look at the marked line" },
  { level: 1, label: "Recall", desc: "Refresh the rule" },
  { level: 2, label: "Example", desc: "Try a simpler one" },
  { level: 3, label: "Fill in", desc: "Complete the line" },
];

const MATH_SYMBOLS = ["x²", "√", "±", "÷", "×", "θ", "="];

function TutorAvatar({ active = true }: { active?: boolean }) {
  return (
    <span
      aria-hidden
      className={`relative mt-0.5 inline-flex shrink-0 items-center justify-center rounded-full border border-[var(--line)] bg-white font-bold tracking-tight text-[var(--ink)] ${
        active ? "h-6 w-6 text-[11px]" : "h-5 w-5 text-[10px] opacity-55"
      }`}
    >
      S
      {active && (
        <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full border border-white bg-[var(--red)]" />
      )}
    </span>
  );
}

export function TutorChat({
  messages,
  scaffoldingLevel,
  language,
  problemSolved,
  isSending,
  isValidMathsAttempt = true,
  onSendMessage,
  onReset,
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
    if (!isSending && messages.length > 0 && isValidMathsAttempt) {
      textareaRef.current?.focus();
    }
  }, [isSending, messages.length, isValidMathsAttempt]);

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
      {/* Compact Header */}
      <div className="flex items-center justify-between gap-4 px-5 py-4 sm:px-6">
        <div className="min-w-0">
          <p className="text-sm font-bold tracking-tight text-[var(--ink)] sm:text-base">
            {isValidMathsAttempt ? current?.label : "Upload a maths photo"}
          </p>
          <p className="truncate text-xs text-[var(--mute)]">
            {isValidMathsAttempt
              ? current?.desc
              : "No handwritten maths working detected"}
          </p>
        </div>

        {isValidMathsAttempt && (
          <div className="flex shrink-0 items-center gap-2.5" aria-label={`Hint stage ${scaffoldingLevel + 1} of 4`}>
            <div className="grid w-24 grid-cols-4 gap-1 sm:w-28" aria-hidden>
              {SCAFFOLDING_STEPS.map((s) => (
                <span
                  key={s.level}
                  className="relative h-1.5 overflow-hidden rounded-full bg-[var(--soft)]"
                >
                  <span
                    className="absolute inset-0 origin-left bg-[var(--red)] transition-transform duration-500"
                    style={{
                      transform:
                        scaffoldingLevel >= s.level ? "scaleX(1)" : "scaleX(0)",
                      transitionTimingFunction: "var(--ease)",
                    }}
                  />
                </span>
              ))}
            </div>
            <span className="text-xs font-semibold text-[var(--mute)]">
              {scaffoldingLevel + 1}/4
            </span>
          </div>
        )}
      </div>

      {/* Conversation Area */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="thin-scroll relative min-h-0 flex-1 space-y-4 overflow-y-auto border-t border-[var(--line)] px-5 py-5 sm:px-6"
      >
        {messages.length === 0 && isSending && (
          <div className="rise flex items-start gap-3 rounded-2xl border border-[var(--line)] bg-[var(--soft)]/60 p-4">
            <TutorAvatar active />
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
                  <TutorAvatar active={isCurrent} />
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
                    {msg.answerLeakBlocked && (
                      <div className="mt-2">
                        <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink)] shadow-xs">
                          Answer withheld
                        </span>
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
            <TutorAvatar active={false} />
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

        {!isValidMathsAttempt && !isSending && onReset && (
          <div className="rise pt-1">
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-2 rounded-full bg-[var(--ink)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--red)]"
            >
              <RotateCcw className="h-4 w-4" />
              Try another photo
            </button>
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

      {/* Composer (hidden when photo is not a maths problem) */}
      {isValidMathsAttempt && (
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
      )}
    </div>
  );
}
