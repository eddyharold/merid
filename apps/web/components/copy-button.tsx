"use client";

import { Check, Copy, Link2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Props = {
  /** Text to copy; when absent, the current page address is copied. */
  text?: string;
  label: string;
  doneLabel: string;
  variant: "icon" | "big";
  icon?: "link" | "copy";
  className?: string;
};

const RESET_DELAY_MS = 2000;

export function CopyButton({ text, label, doneLabel, variant, icon = "link", className }: Props) {
  const [done, setDone] = useState(false);
  const Icon = done ? Check : icon === "link" ? Link2 : Copy;

  const copy = () => {
    void navigator.clipboard.writeText(text ?? window.location.href).then(() => {
      setDone(true);
      setTimeout(() => setDone(false), RESET_DELAY_MS);
    });
  };

  if (variant === "icon") {
    return (
      <Button variant="outline" size="icon" aria-label={done ? doneLabel : label} onClick={copy}>
        <Icon className="size-4" aria-hidden="true" />
      </Button>
    );
  }

  return (
    <Button
      variant="outline"
      onClick={copy}
      aria-live="polite"
      className={cn(
        "mt-2 h-12 w-full gap-2 text-base font-bold",
        done && "border-fav text-fav",
        className,
      )}
    >
      <Icon className="size-4" aria-hidden="true" />
      {done ? doneLabel : label}
    </Button>
  );
}
