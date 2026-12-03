"use client";

import React, { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "seekho_walkthrough_seen_v1";

interface TourStep {
  selector: string;
  title: string;
  body: string;
  placement: "bottom" | "top";
  radius?: number;
}

const TOUR_STEPS: TourStep[] = [
  {
    selector: '[data-tour="tutorial"]',
    title: "Watch how it works",
    body: "A quick 20-second walkthrough showing how Seekho spots handwritten slips.",
    placement: "bottom",
    radius: 999,
  },
  {
    selector: '[data-tour="language"]',
    title: "Switch language anytime",
    body: "Get hints in clear English or natural classroom Hinglish.",
    placement: "bottom",
    radius: 999,
  },
  {
    selector: '[data-tour="upload"]',
    title: "Drop your notebook photo",
    body: "Upload any Class 10 maths working — Seekho circles the exact line where it slipped.",
    placement: "bottom",
    radius: 999,
  },
  {
    selector: '[data-tour="samples"]',
    title: "Or try a marked page",
    body: "Test three real Class 10 mistakes in one click, no photo needed.",
    placement: "top",
    radius: 20,
  },
];

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function WalkthroughModal() {
  const [open, setOpen] = useState(false);
  const [steps, setSteps] = useState<TourStep[]>([]);
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const [vw, setVw] = useState(1280);
  const [vh, setVh] = useState(800);

  const measureCurrent = useCallback(
    (activeSteps: TourStep[], idx: number) => {
      const step = activeSteps[idx];
      if (!step) return;
      const el = document.querySelector(step.selector) as HTMLElement | null;
      if (!el) return;
      const r = el.getBoundingClientRect();
      setVw(window.innerWidth);
      setVh(window.innerHeight);
      setRect({
        top: r.top,
        left: r.left,
        width: r.width,
        height: r.height,
      });
    },
    []
  );

  // Initialize on first visit after landing animations settle
  useEffect(() => {
    try {
      if (window.localStorage.getItem(STORAGE_KEY)) return;
    } catch {
      return;
    }

    const timer = window.setTimeout(() => {
      const visible = TOUR_STEPS.filter((s) => {
        const el = document.querySelector(s.selector) as HTMLElement | null;
        if (!el) return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      });
      if (visible.length === 0) return;
      setSteps(visible);
      setIndex(0);
      setOpen(true);
      measureCurrent(visible, 0);
    }, 550);

    return () => window.clearTimeout(timer);
  }, [measureCurrent]);

  const closeAndRemember = useCallback(() => {
    setOpen(false);
    try {
      window.localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // Ignore storage access errors
    }
  }, []);

  // Re-measure on step change, scroll, or resize + ensure target is in view
  useEffect(() => {
    if (!open || steps.length === 0) return;
    const step = steps[index];
    const el = document.querySelector(step.selector) as HTMLElement | null;
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.top < 72 || r.bottom > window.innerHeight - 40) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }

    const update = () => measureCurrent(steps, index);
    update();
    const rafTimer = window.setTimeout(update, 280);

    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.clearTimeout(rafTimer);
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [open, steps, index, measureCurrent]);

  // Keyboard navigation (Escape to skip, Arrow keys to step)
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeAndRemember();
      if (e.key === "ArrowRight") {
        if (index < steps.length - 1) setIndex((i) => i + 1);
        else closeAndRemember();
      }
      if (e.key === "ArrowLeft" && index > 0) {
        setIndex((i) => i - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, index, steps.length, closeAndRemember]);

  if (!open || !rect || steps.length === 0) return null;

  const current = steps[index];
  const isLast = index === steps.length - 1;
  const pad = 8;

  const spotTop = rect.top - pad;
  const spotLeft = rect.left - pad;
  const spotW = rect.width + pad * 2;
  const spotH = rect.height + pad * 2;

  // Popover geometry (320px wide, clamped inside viewport)
  const popW = Math.min(328, vw - 32);
  const popHGuess = 178;
  const centerTargetX = rect.left + rect.width / 2;
  const popLeft = Math.max(16, Math.min(vw - popW - 16, centerTargetX - popW / 2));

  let placeBelow = current.placement === "bottom";
  if (placeBelow && spotTop + spotH + 16 + popHGuess > vh) {
    placeBelow = false;
  } else if (!placeBelow && spotTop - 16 - popHGuess < 16) {
    placeBelow = true;
  }

  const popTop = placeBelow
    ? spotTop + spotH + 14
    : Math.max(16, spotTop - popHGuess - 14);

  const caretLeft = Math.max(20, Math.min(popW - 28, centerTargetX - popLeft - 6));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tour-title"
      className="fixed inset-0 z-50"
    >
      {/* Click-outside backdrop */}
      <div
        className="fixed inset-0"
        onClick={closeAndRemember}
        aria-hidden
      />

      {/* Morphing spotlight cutout + red-pen highlight ring */}
      <div
        aria-hidden
        className="pointer-events-none fixed border-2 border-[var(--red)]"
        style={{
          top: spotTop,
          left: spotLeft,
          width: spotW,
          height: spotH,
          borderRadius: current.radius ?? 16,
          boxShadow: "0 0 0 9999px rgba(12, 12, 13, 0.42)",
          transition:
            "top 420ms var(--ease), left 420ms var(--ease), width 420ms var(--ease), height 420ms var(--ease), border-radius 420ms var(--ease)",
        }}
      />

      {/* Anchored Popover Card */}
      <div
        className="fixed w-full rounded-2xl border border-[var(--line)] bg-white p-5 shadow-2xl"
        style={{
          width: popW,
          top: 0,
          left: 0,
          transform: `translate3d(${popLeft}px, ${popTop}px, 0)`,
          transition: "transform 420ms var(--ease), opacity 250ms ease",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Directional Caret */}
        <span
          aria-hidden
          className={`absolute h-3 w-3 rotate-45 border-[var(--line)] bg-white ${
            placeBelow
              ? "-top-[7px] border-l border-t"
              : "-bottom-[7px] border-b border-r"
          }`}
          style={{
            left: caretLeft,
            transition: "left 420ms var(--ease)",
          }}
        />

        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold tracking-[0.14em] text-[var(--red)]">
            0{index + 1} / 0{steps.length}
          </span>
          <button
            type="button"
            onClick={closeAndRemember}
            className="rounded-full px-2 py-0.5 text-xs font-semibold text-[var(--mute)] transition hover:bg-[var(--soft)] hover:text-[var(--ink)]"
          >
            Skip
          </button>
        </div>

        <h2
          id="tour-title"
          className="mt-2.5 text-base font-extrabold tracking-tight text-[var(--ink)]"
        >
          {current.title}
        </h2>
        <p className="mt-1 text-[13px] leading-relaxed text-[var(--mute)]">
          {current.body}
        </p>

        <div className="mt-4 flex items-center justify-between">
          <div className="flex items-center gap-1.5" aria-hidden>
            {steps.map((s, i) => (
              <span
                key={s.selector}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  i === index
                    ? "w-5 bg-[var(--red)]"
                    : "w-1.5 bg-[var(--line)]"
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            {index > 0 && (
              <button
                type="button"
                onClick={() => setIndex((i) => i - 1)}
                className="rounded-full px-3 py-1.5 text-xs font-semibold text-[var(--mute)] transition hover:bg-[var(--soft)] hover:text-[var(--ink)]"
              >
                Back
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (isLast) closeAndRemember();
                else setIndex((i) => i + 1);
              }}
              className="rounded-full bg-[var(--ink)] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[var(--red)]"
            >
              {isLast ? "Done" : "Next"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
