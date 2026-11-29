import { cn } from "@/lib/utils";
import { Hash } from "lucide-react";

type Props = {
  value: string | number;
  className?: string;
};

export function Rank({ value, className }: Props) {
  return (
    <span className={cn("font-mono", className)}>
      <Hash className="me-0.5 inline size-3 opacity-50" strokeWidth={2} aria-hidden="true" />
      {value}
    </span>
  );
}
