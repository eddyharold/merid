"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Props = {
  text: string;
  label: string;
  copiedLabel: string;
  icon?: ReactNode;
  className?: string;
};

const RESET_DELAY_MS = 2000;

export function CopyTextButton({ text, label, copiedLabel, icon, className }: Props) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), RESET_DELAY_MS);
  };

  return (
    <Button
      variant="outline"
      className={cn("h-8 px-2.5 text-caption font-semibold", className)}
      onClick={() => void copy()}
    >
      {copied ? <Check aria-hidden="true" /> : (icon ?? <Copy aria-hidden="true" />)}

      <span aria-live="polite">{copied ? copiedLabel : label}</span>
    </Button>
  );
}
