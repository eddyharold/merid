"use client";

import { Star } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useWatchlist } from "@/lib/use-watchlist";

type Props = {
  code: string;
  addLabel: string;
  removeLabel: string;
  className?: string;
};

export function WatchButton({ code, addLabel, removeLabel, className }: Props) {
  const { has, toggle } = useWatchlist();
  const isWatched = has(code);

  return (
    <Button
      variant="outline"
      size="icon-sm"
      aria-pressed={isWatched}
      aria-label={isWatched ? removeLabel : addLabel}
      onClick={() => toggle(code)}
      className={className}
    >
      <Star
        className={cn("size-3.5", isWatched && "fill-current text-accent")}
        aria-hidden="true"
      />
    </Button>
  );
}
