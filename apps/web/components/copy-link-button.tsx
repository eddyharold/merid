"use client";

import { Check, Link2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";

const RESET_DELAY_MS = 2000;

export function CopyLinkButton({ label, doneLabel }: { label: string; doneLabel: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <Button
      variant="outline"
      size="icon"
      aria-label={copied ? doneLabel : label}
      title={copied ? doneLabel : label}
      onClick={() => {
        void navigator.clipboard.writeText(window.location.href).then(
          () => {
            setCopied(true);
            setTimeout(() => setCopied(false), RESET_DELAY_MS);
          },
          () => undefined,
        );
      }}
    >
      {copied ? (
        <Check className="size-4" aria-hidden="true" />
      ) : (
        <Link2 className="size-4" aria-hidden="true" />
      )}
    </Button>
  );
}
