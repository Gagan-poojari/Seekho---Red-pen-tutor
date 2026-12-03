"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, PlayCircle, X } from "lucide-react";
import type { LanguageMode } from "@/lib/types";

interface SessionStats {
  turns: number;
  avgLatency: number;
  totalInr: string;
}

interface NavbarProps {
  language?: LanguageMode;
  onLanguageChange?: (lang: LanguageMode) => void;
  sessionStats?: SessionStats;
  onReset?: () => void;
}

export function Navbar({
  language,
  onLanguageChange,
  sessionStats,
  onReset,
}: NavbarProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isHome = pathname === "/";
  const isHowItWorks = pathname === "/how-it-works";

  const handleHomeClick = () => {
    setMobileOpen(false);
    onReset?.();
  };

  const handleSamplesClick = () => {
    setMobileOpen(false);
    if (isHome && onReset) {
      onReset();
      requestAnimationFrame(() => {
        document.getElementById("samples")?.scrollIntoView({ behavior: "smooth" });
      });
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-1.5">
        {/* Brand Logo */}
        <Link
          href="/"
          onClick={handleHomeClick}
          className="flex shrink-0 items-center"
          title="Seekho — Back to start"
        >
          <img
            src="/home/logo.png"
            alt="Seekho — Red-Pen Tutor"
            className="-my-2 h-14 w-auto object-contain sm:h-16"
          />
        </Link>

        {/* Center Navigation Pill */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-1 rounded-full border border-[var(--line)] bg-[var(--soft)]/80 p-1 md:flex"
        >
          <Link
            href="/"
            onClick={handleHomeClick}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-all duration-200 ${
              isHome
                ? "bg-white text-[var(--ink)] shadow-xs"
                : "text-[var(--mute)] hover:text-[var(--ink)]"
            }`}
          >
            Mark a Page
          </Link>
          <Link
            href="/#samples"
            onClick={handleSamplesClick}
            className="rounded-full px-4 py-1.5 text-sm font-semibold text-[var(--mute)] transition-all duration-200 hover:text-[var(--ink)]"
          >
            Sample Pages
          </Link>
          <Link
            href="/how-it-works"
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold transition-all duration-200 ${
              isHowItWorks
                ? "bg-white text-[var(--ink)] shadow-xs"
                : "text-[var(--mute)] hover:text-[var(--ink)]"
            }`}
          >
            <PlayCircle
              className={`h-3.5 w-3.5 ${
                isHowItWorks ? "text-[var(--red)]" : "text-[var(--mute)]"
              }`}
            />
            How it works
          </Link>
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-3">
          {sessionStats && sessionStats.turns > 0 && (
            <div className="hidden rounded-full bg-[var(--soft)] px-3.5 py-1.5 text-xs font-medium text-[var(--mute)] lg:block">
              {sessionStats.turns} turns · {sessionStats.avgLatency}ms avg · ₹
              {sessionStats.totalInr}
            </div>
          )}

          {language && onLanguageChange && (
            <div
              role="group"
              aria-label="Language"
              className="relative grid grid-cols-2 rounded-full bg-[var(--soft)] p-1 text-xs font-semibold sm:text-sm"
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
                onClick={() => onLanguageChange("en")}
                className={`relative z-10 rounded-full px-3 py-1.5 transition-colors duration-300 sm:px-4 ${
                  language === "en" ? "text-white" : "text-[var(--mute)]"
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => onLanguageChange("hinglish")}
                className={`relative z-10 rounded-full px-3 py-1.5 transition-colors duration-300 sm:px-4 ${
                  language === "hinglish" ? "text-white" : "text-[var(--mute)]"
                }`}
              >
                Hinglish
              </button>
            </div>
          )}

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--line)] bg-white text-[var(--ink)] transition hover:bg-[var(--soft)] md:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation */}
      {mobileOpen && (
        <div className="border-t border-[var(--line)] bg-white px-5 py-3 md:hidden">
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            <Link
              href="/"
              onClick={handleHomeClick}
              className={`rounded-xl px-3.5 py-2 text-sm font-semibold ${
                isHome
                  ? "bg-[var(--soft)] text-[var(--ink)]"
                  : "text-[var(--mute)] hover:bg-[var(--soft)]/60"
              }`}
            >
              Mark a Page
            </Link>
            <Link
              href="/#samples"
              onClick={handleSamplesClick}
              className="rounded-xl px-3.5 py-2 text-sm font-semibold text-[var(--mute)] hover:bg-[var(--soft)]/60"
            >
              Sample Pages
            </Link>
            <Link
              href="/how-it-works"
              onClick={() => setMobileOpen(false)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold ${
                isHowItWorks
                  ? "bg-[var(--soft)] text-[var(--ink)]"
                  : "text-[var(--mute)] hover:bg-[var(--soft)]/60"
              }`}
            >
              <PlayCircle className="h-4 w-4 text-[var(--red)]" />
              How it works
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
