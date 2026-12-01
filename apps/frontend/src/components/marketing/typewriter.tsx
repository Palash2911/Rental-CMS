"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";

const TYPE_MS = 75;
const DELETE_MS = 40;
const HOLD_MS = 1600;
const GAP_MS = 350;

type TypewriterProps = {
  /** Static text before the typed words, for example "Built for ". */
  prefix: string;
  /** The words typed and deleted in turn. */
  words: readonly string[];
  /** The full sentence for screen readers, also shown as-is under reduced motion. */
  sentence: string;
  className?: string;
};

/**
 * Types and deletes each word in turn after a fixed prefix, with a blinking charcoal caret.
 * Screen readers get the full sentence once (the animation is hidden from them, and nothing is
 * announced as it changes). Reduced motion shows the sentence with no animation.
 */
export function Typewriter({ prefix, words, sentence, className }: TypewriterProps) {
  const reducedMotion = usePrefersReducedMotion();
  const [wordIndex, setWordIndex] = useState(0);
  const [length, setLength] = useState(0);
  const [deleting, setDeleting] = useState(false);

  const word = words[wordIndex % words.length] ?? "";

  useEffect(() => {
    if (reducedMotion || words.length === 0) return;

    let delay: number;
    let step: () => void;

    if (!deleting && length < word.length) {
      delay = TYPE_MS;
      step = () => setLength(length + 1);
    } else if (!deleting) {
      delay = HOLD_MS;
      step = () => setDeleting(true);
    } else if (length > 0) {
      delay = DELETE_MS;
      step = () => setLength(length - 1);
    } else {
      delay = GAP_MS;
      step = () => {
        setDeleting(false);
        setWordIndex((index) => (index + 1) % words.length);
      };
    }

    const timer = window.setTimeout(step, delay);
    return () => window.clearTimeout(timer);
  }, [reducedMotion, words.length, word.length, length, deleting]);

  if (reducedMotion) {
    return <span className={className}>{sentence}</span>;
  }

  return (
    <span className={className}>
      <span aria-hidden="true">
        {prefix}
        <span className="font-medium text-ink">{word.slice(0, length)}</span>
        <span className="ml-0.5 inline-block h-[1.05em] w-[2px] translate-y-[0.15em] animate-caret bg-ink" />
      </span>
      <span className="sr-only">{sentence}</span>
    </span>
  );
}
