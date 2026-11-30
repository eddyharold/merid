"use client";

import { Search, Star } from "lucide-react";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export function SearchBox({
  value,
  onChange,
  label,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  placeholder: string;
}) {
  return (
    <label className="relative block h-10 w-full flex-none text-foreground-3 md:w-70">
      <Search
        className="pointer-events-none absolute inset-s-3 top-1/2 size-4 -translate-y-1/2"
        aria-hidden="true"
      />

      <span className="sr-only">{label}</span>

      <Input
        type="search"
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 rounded-md border-transparent bg-muted ps-9 text-foreground dark:bg-muted"
      />
    </label>
  );
}

export function SelectChip({
  value,
  onValueChange,
  options,
  label,
}: {
  value: string;
  onValueChange: (value: string) => void;
  options: ReadonlyArray<{ value: string; label: string }>;
  label: string;
}) {
  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger
        aria-label={label}
        className="gap-2 border-border-strong bg-surface px-3 font-semibold text-foreground"
      >
        <SelectValue />
      </SelectTrigger>

      <SelectContent position="popper" align="start">
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function WatchPill({
  active,
  onToggle,
  label,
  count,
}: {
  active: boolean;
  onToggle: () => void;
  label: string;
  count: number;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={active}
      onClick={onToggle}
      className={cn(
        "inline-flex h-8 flex-none items-center gap-1.5 rounded-full border px-3 text-caption font-medium whitespace-nowrap",
        active
          ? "border-foreground bg-foreground text-background"
          : "border-border bg-surface text-foreground-2",
      )}
    >
      <Star className="size-3.5" aria-hidden="true" />
      {label}
      <span className={cn("font-mono", active ? "opacity-70" : "text-foreground-3")}>{count}</span>
    </button>
  );
}
