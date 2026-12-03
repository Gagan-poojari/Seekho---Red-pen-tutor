import React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Eye, MessageSquare, PenTool } from "lucide-react";
import { Navbar } from "@/components/Navbar";

const WORKFLOW_STEPS = [
  {
    number: "01",
    icon: Eye,
    title: "Reads your handwritten steps",
    description:
      "Upload any Class 10 maths notebook photo. Seekho transcribes each line in order and locates the exact step where the reasoning first broke.",
  },
  {
    number: "02",
    icon: PenTool,
    title: "Circles the slip in red",
    description:
      "Instead of rewriting the whole solution, it draws a red-pen box directly over the broken line on your page and labels the misconception.",
  },
  {
    number: "03",
    icon: MessageSquare,
    title: "Guides you to fix it yourself",
    description:
      "Through 4 progressive hint levels — in English or Hinglish — you correct your own mistake and reach the final answer without spoilers.",
  },
];

const HINT_LEVELS = [
  {
    level: "L0 · Pinpoint",
    detail: "Points to the exact broken line and asks one focused question.",
  },
  {
    level: "L1 · Rule Recall",
    detail: "Refreshes the underlying Class 10 identity or sign rule.",
  },
  {
    level: "L2 · Micro-Example",
    detail: "Demonstrates the pattern on a tiny parallel example.",
  },
  {
    level: "L3 · Fill-in-the-Blank",
    detail: "Gives the structure of that single line with a blank to complete.",
  },
];

export default function HowItWorksPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-12 sm:py-16">
        {/* Hero */}
        <section className="text-center">
          <p className="rise text-xs font-bold uppercase tracking-[0.18em] text-[var(--red)]">
            How it works
          </p>
          <h1
            className="rise mt-3 text-4xl font-extrabold tracking-[-0.035em] sm:text-6xl"
            style={{ ["--d" as string]: "80ms" }}
          >
            Red-pen feedback,
            <br />
            without spoiling the answer.
          </h1>
          <p
            className="rise mx-auto mt-5 max-w-xl text-base text-[var(--mute)] sm:text-lg"
            style={{ ["--d" as string]: "160ms" }}
          >
            Watch a quick walkthrough of how Seekho spots handwritten mistakes
            and coaches Class 10 students step-by-step.
          </p>
        </section>

        {/* Tutorial Video */}
        <section
          className="rise mt-10 overflow-hidden rounded-3xl border border-[var(--line)] bg-[var(--soft)] p-2 shadow-sm sm:p-3"
          style={{ ["--d" as string]: "220ms" }}
        >
          <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-[var(--ink)]">
            <video
              controls
              playsInline
              preload="metadata"
              className="h-full w-full object-cover"
            >
              <source src="/tutorial/seekho-tutorial.mp4" type="video/mp4" />
              Your browser does not support HTML5 video playback.
            </video>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-2.5 text-xs text-[var(--mute)] sm:px-4">
            <span>Seekho Red-Pen Tutor · Walkthrough</span>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink)] transition hover:text-[var(--red)]"
            >
              Try it on a sample page
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>

        {/* 3-Step Flow */}
        <section className="mt-16 grid gap-6 sm:grid-cols-3">
          {WORKFLOW_STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.number}
                className="flex flex-col rounded-2xl border border-[var(--line)] bg-white p-6"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--soft)] text-[var(--ink)]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="font-hand text-xl font-bold text-[var(--red)]">
                    {step.number}
                  </span>
                </div>
                <h2 className="mt-5 text-lg font-bold tracking-tight">
                  {step.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[var(--mute)]">
                  {step.description}
                </p>
              </div>
            );
          })}
        </section>

        {/* 4-Level Hint Progression */}
        <section className="mt-16 rounded-3xl border border-[var(--line)] bg-[var(--soft)]/60 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold tracking-tight">
                4-Level Hint Progression
              </h2>
              <p className="mt-1 text-sm text-[var(--mute)]">
                If you are still stuck, Seekho adapts its hint style instead of
                repeating itself.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-[var(--ok)] shadow-xs">
              <CheckCircle2 className="h-3.5 w-3.5" />
              No-spoiler guardrail active
            </span>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {HINT_LEVELS.map((item) => (
              <div
                key={item.level}
                className="rounded-2xl border border-[var(--line)] bg-white p-4"
              >
                <p className="text-xs font-bold text-[var(--red)]">
                  {item.level}
                </p>
                <p className="mt-1.5 text-sm leading-snug text-[var(--ink)]">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="mt-16 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-3 rounded-full bg-[var(--ink)] px-7 py-3.5 text-base font-semibold text-white transition duration-300 hover:bg-[var(--red)]"
          >
            Mark a notebook page now
            <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      </main>
    </div>
  );
}
