"use client";

import { X } from "lucide-react";

import { Flag } from "@/components/flag";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Link, useRouter } from "@/i18n/navigation";

type Country = { code: string; iso2: string | undefined; name: string };

type Props = {
  selected: ReadonlyArray<Country>;
  options: ReadonlyArray<Country>;
  max: number;
  labels: {
    add: string;
    remove: string;
    full: string;
  };
};

function hrefFor(codes: ReadonlyArray<string>) {
  return codes.length === 0
    ? { pathname: "/comparer" as const }
    : { pathname: "/comparer" as const, query: { pays: codes.join(",") } };
}

export function ComparePicker({ selected, options, max, labels }: Props) {
  const router = useRouter();
  const codes = selected.map((country) => country.code);
  const isFull = selected.length >= max;
  const available = options.filter((option) => !codes.includes(option.code));

  return (
    <div className="flex flex-wrap items-center gap-2">
      {selected.map((country) => (
        <span
          key={country.code}
          className="inline-flex h-9 items-center gap-2 rounded-full border border-border bg-surface ps-3 pe-1 text-caption font-semibold"
        >
          <Flag iso2={country.iso2} className="w-4" />
          {country.name}

          <Link
            href={hrefFor(codes.filter((code) => code !== country.code))}
            aria-label={`${labels.remove} ${country.name}`}
            className="inline-flex size-7 items-center justify-center rounded-full text-foreground-3 hover:bg-muted hover:text-foreground"
          >
            <X className="size-3.5" aria-hidden="true" />
          </Link>
        </span>
      ))}

      {isFull ? (
        <span className="text-caption text-foreground-3">{labels.full}</span>
      ) : (
        <Select value="" onValueChange={(code) => router.push(hrefFor([...codes, code]))}>
          <SelectTrigger
            className="min-w-52 border-border-strong bg-surface px-3"
            aria-label={labels.add}
          >
            <SelectValue placeholder={labels.add} />
          </SelectTrigger>

          <SelectContent position="popper" align="start" className="max-h-80">
            {available.map((option) => (
              <SelectItem key={option.code} value={option.code}>
                {option.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </div>
  );
}
