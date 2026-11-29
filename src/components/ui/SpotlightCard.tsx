"use client";

import {
  useCallback,
  type CSSProperties,
  type ElementType,
  type HTMLAttributes,
  type PointerEvent,
  type ReactNode,
} from "react";
import { useApp } from "@/components/providers/AppProvider";
import { useElementSize } from "@/lib/hooks";
import { cn } from "@/lib/utils";

interface BlueprintMeta {
  /** Component name rendered as the top-left annotation. */
  label: string;
  /** Optional architecture note rendered bottom-right. */
  note?: string;
}

interface SpotlightCardProps extends Omit<HTMLAttributes<HTMLElement>, "children" | "className" | "style"> {
  as?: ElementType;
  className?: string;
  innerClassName?: string;
  blueprint?: BlueprintMeta;
  children: ReactNode;
  style?: CSSProperties;
}

/**
 * Elevated surface with a pointer-tracking hairline spotlight.
 * In Blueprint mode it reveals grid hairlines, corner ticks, live dimensions
 * and an architecture annotation. All overlays are absolutely positioned so
 * layout never shifts.
 */
export function SpotlightCard({
  as: Tag = "div",
  className,
  innerClassName,
  blueprint,
  children,
  style,
  ...rest
}: SpotlightCardProps) {
  const { blueprint: bpOn } = useApp();
  const { ref, size } = useElementSize<HTMLElement>(bpOn && Boolean(blueprint));

  const onPointerMove = useCallback((event: PointerEvent<HTMLElement>) => {
    const el = event.currentTarget;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${event.clientX - rect.left}px`);
    el.style.setProperty("--my", `${event.clientY - rect.top}px`);
  }, []);

  return (
    <Tag
      {...rest}
      ref={ref}
      onPointerMove={onPointerMove}
      style={style}
      className={cn(
        "spotlight print-card bp-surface rounded-card border border-line bg-surface/80",
        className,
      )}
    >
      {blueprint && (
        <>
          <span aria-hidden className="bp-only bp-gridlines" />
          <span aria-hidden className="bp-only bp-corner -left-px -top-px border-l border-t" />
          <span aria-hidden className="bp-only bp-corner -right-px -top-px border-r border-t" />
          <span aria-hidden className="bp-only bp-corner -bottom-px -left-px border-b border-l" />
          <span aria-hidden className="bp-only bp-corner -bottom-px -right-px border-b border-r" />
          <span aria-hidden className="bp-only bp-tag -top-2.5 left-3">
            {blueprint.label}
            {size.width > 0 && (
              <span className="text-fg-subtle">
                {" "}
                · {size.width}×{size.height}
              </span>
            )}
          </span>
          {blueprint.note && (
            <span aria-hidden className="bp-only bp-tag -bottom-2.5 right-3 hidden sm:block">
              {blueprint.note}
            </span>
          )}
        </>
      )}
      <div className={cn("relative z-[1] h-full", innerClassName)}>{children}</div>
    </Tag>
  );
}
