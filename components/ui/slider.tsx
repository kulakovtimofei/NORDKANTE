"use client";

import * as React from "react";
import { Slider as S } from "radix-ui";
import { cn } from "@/lib/utils";

export function Slider({
  className,
  thumbLabels,
  ...props
}: React.ComponentProps<typeof S.Root> & { thumbLabels: string[] }) {
  const count = (props.value ?? props.defaultValue ?? [0]).length;
  return (
    <S.Root className={cn("relative flex h-5 w-full touch-none items-center select-none", className)} {...props}>
      <S.Track className="relative h-1.5 grow overflow-hidden rounded-full bg-input">
        <S.Range className="absolute h-full bg-primary" />
      </S.Track>
      {Array.from({ length: count }, (_, i) => (
        <S.Thumb
          key={i}
          aria-label={thumbLabels[i]}
          className="block size-5 rounded-full border-2 border-primary bg-background shadow transition-transform hover:scale-110"
        />
      ))}
    </S.Root>
  );
}
