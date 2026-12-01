"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useLayoutEffect, useRef, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const HEIGHT = 52;
const CIRCLE = 40;
const INSET = (HEIGHT - CIRCLE) / 2;
// The label's side padding: wide on the circle's side, narrow on the other. On hover the two swap,
// so the label moves by their difference.
const PAD_NEAR_CIRCLE = INSET + CIRCLE + 12;
const PAD_FAR = 24;

type CommonProps = {
  children: ReactNode;
  className?: string;
};

type LinkProps = CommonProps & {
  href: string;
} & Omit<ComponentProps<typeof Link>, "href" | "className" | "children">;

type ButtonProps = CommonProps & {
  href?: undefined;
} & Omit<ComponentProps<"button">, "className" | "children">;

export type SlideButtonProps = LinkProps | ButtonProps;

/**
 * The primary action: a blue pill with the label on the left and a white arrow circle on the
 * right. On hover or keyboard focus the label slides right while the circle travels to the left
 * edge and turns 45 degrees. Transforms only; the travel distance is measured, so it stays smooth
 * at any width. Renders a Link when `href` is given, otherwise a button.
 */
export function SlideButton(props: SlideButtonProps) {
  const rootRef = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    const element = rootRef.current;
    if (!element) return;

    const update = () => {
      const travel = Math.max(0, element.offsetWidth - CIRCLE - INSET * 2);
      element.style.setProperty("--travel", `${travel}px`);
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const setRoot = (node: HTMLElement | null) => {
    rootRef.current = node;
  };

  if (isLinkProps(props)) {
    const { children, className, href, ...rest } = props;
    return (
      <Link {...rest} href={href} ref={setRoot} className={rootClasses(className)}>
        <SlideButtonContent>{children}</SlideButtonContent>
      </Link>
    );
  }

  const { children, className, type = "button", ...rest } = props;
  return (
    <button {...rest} type={type} ref={setRoot} className={rootClasses(className)}>
      <SlideButtonContent>{children}</SlideButtonContent>
    </button>
  );
}

function isLinkProps(props: SlideButtonProps): props is LinkProps {
  return props.href !== undefined;
}

function rootClasses(className: string | undefined): string {
  return cn(
    "group/slide relative inline-flex h-[52px] shrink-0 items-center overflow-hidden rounded-full bg-accent font-medium whitespace-nowrap text-white",
    "transition-colors duration-[650ms] ease-slide hover:bg-accent-hover focus-visible:bg-accent-hover",
    "disabled:pointer-events-none disabled:opacity-60",
    className,
  );
}

const MOVED = "group-hover/slide:[transform:translateX(calc(var(--travel,0px)*-1))_rotate(45deg)] group-focus-visible/slide:[transform:translateX(calc(var(--travel,0px)*-1))_rotate(45deg)]";

function SlideButtonContent({ children }: { children: ReactNode }) {
  return (
    <>
      <span
        className="transition-transform duration-[650ms] ease-slide group-hover/slide:translate-x-(--shift) group-focus-visible/slide:translate-x-(--shift)"
        style={{
          paddingLeft: PAD_FAR,
          paddingRight: PAD_NEAR_CIRCLE,
          ["--shift" as string]: `${PAD_NEAR_CIRCLE - PAD_FAR}px`,
        }}
      >
        {children}
      </span>
      <span
        aria-hidden="true"
        className={cn(
          "absolute top-1.5 right-1.5 flex size-10 items-center justify-center rounded-full bg-white text-accent transition-transform duration-[650ms] ease-slide",
          MOVED,
        )}
      >
        <ArrowUpRight className="size-5" strokeWidth={2} />
      </span>
    </>
  );
}
