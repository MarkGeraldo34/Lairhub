"use client";

import { useLayoutEffect, useRef } from "react";

const B = "• ";

/** Make every line start with a bullet (handles typing, Enter and pasted text). */
function bulletize(v: string): string {
  if (!v) return "";
  return v
    .split("\n")
    .map((l) => (l.startsWith(B) ? l : l.startsWith("•") ? B + l.slice(1).trimStart() : B + l.replace(/^[-*]\s+/, "")))
    .join("\n");
}

/** A textarea where every rule is its own bullet. Enter starts the next bullet. */
export default function RulesEditor({
  value,
  onChange,
  maxLength,
}: {
  value: string;
  onChange: (v: string) => void;
  maxLength: number;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);

  const caret = useRef<number | null>(null);

  // Put the caret where we decided as soon as React has re-rendered the new text.
  useLayoutEffect(() => {
    if (caret.current !== null && ref.current) {
      ref.current.setSelectionRange(caret.current, caret.current);
      caret.current = null;
    }
  }, [value]);

  function set(next: string, at: number) {
    caret.current = at;
    onChange(next);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    const el = e.currentTarget;
    const s = el.selectionStart;
    const end = el.selectionEnd;
    if (e.key === "Enter") {
      e.preventDefault();
      const lineStart = value.lastIndexOf("\n", s - 1) + 1;
      // Enter on an empty bullet ends the list instead of adding another.
      if (value.slice(lineStart, s) === B.trimEnd() + " " && s === end && value.slice(s).split("\n")[0] === "") {
        set(value.slice(0, lineStart).replace(/\n$/, ""), Math.max(lineStart - 1, 0));
        return;
      }
      const next = value.slice(0, s) + "\n" + B + value.slice(end);
      set(next, s + 1 + B.length);
    } else if (e.key === "Backspace" && s === end) {
      const lineStart = value.lastIndexOf("\n", s - 1) + 1;
      if (value.slice(lineStart, s) === B) {
        e.preventDefault();
        const cut = lineStart > 0 ? lineStart - 1 : 0;
        set(value.slice(0, cut) + value.slice(s), cut);
      }
    }
  }

  return (
    <textarea
      ref={ref}
      className="rules-in"
      value={value}
      rows={5}
      maxLength={maxLength}
      placeholder={"• Check in after 6pm, check out by 10am\n• No smoking indoors\n• Quiet after 10pm"}
      onFocus={() => !value && onChange(B)}
      onBlur={() => value.trim() === "•" && onChange("")}
      onChange={(e) => onChange(bulletize(e.target.value))}
      onKeyDown={onKeyDown}
    />
  );
}
