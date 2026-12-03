"use client";

import katex from "katex";
import React from "react";

interface MathTextProps {
  text: string;
  block?: boolean;
  className?: string;
}

/**
 * Safely renders mixed prose and $...$ / $$...$$ LaTeX using KaTeX.
 * If `block` is true, renders the entire string as a KaTeX display/inline formula.
 */
export function MathText({ text, block = false, className = "" }: MathTextProps) {
  if (block) {
    try {
      const html = katex.renderToString(text, {
        throwOnError: false,
        displayMode: false,
      });
      return (
        <span
          className={className}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
    } catch {
      return <span className={className}>{text}</span>;
    }
  }

  // Split on $$...$$ or $...$
  const parts = text.split(/(\$\$[^$]+\$\$|\$[^$]+\$)/g);

  return (
    <span className={className}>
      {parts.map((part, idx) => {
        if (part.startsWith("$$") && part.endsWith("$$")) {
          const expr = part.slice(2, -2);
          try {
            const html = katex.renderToString(expr, {
              throwOnError: false,
              displayMode: true,
            });
            return (
              <span
                key={idx}
                className="my-1 block"
                dangerouslySetInnerHTML={{ __html: html }}
              />
            );
          } catch {
            return <span key={idx}>{part}</span>;
          }
        }
        if (part.startsWith("$") && part.endsWith("$")) {
          const expr = part.slice(1, -1);
          try {
            const html = katex.renderToString(expr, {
              throwOnError: false,
              displayMode: false,
            });
            return (
              <span key={idx} dangerouslySetInnerHTML={{ __html: html }} />
            );
          } catch {
            return <span key={idx}>{part}</span>;
          }
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </span>
  );
}
