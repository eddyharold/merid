"use client";

import { Plus, X } from "lucide-react";

import { Flag } from "@/components/flag";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Link, useRouter } from "@/i18n/navigation";
import { SERIES_BG } from "@/lib/series-colors";

type Country = { code: string; iso2: string | undefined; name: string };

type Props = {
  selected: ReadonlyArray<Country>;
  options: ReadonlyArray<Country>;
  max: number;
  extra: { indicateur?: string; periode?: string };
  labels: {
    add: string;
    remove: string;
    full: string;
  };
};

export function ComparePicker({ selected, options, max, extra, labels }: Props) {
  const router = useRouter();
  const codes = selected.map((country) => country.code);
  const isFull = selected.length >= max;
  const available = options.filter((option) => !codes.includes(option.code));
  const hrefFor = (next: ReadonlyArray<string>) => ({
    pathname: "/comparer" as const,
    query: {
      ...(next.length > 0 ? { pays: next.join(",") } : {}),
      ...extra,
    },
  });

  return (
    <div className="mt-3.5 flex flex-wrap gap-2">
      {selected.map((country, index) => (
        <span
          key={country.code}
          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-surface ps-3 pe-1.5 text-caption font-medium text-foreground-2"
        >
          <Flag iso2={country.iso2} className="w-4" />
          <span className="font-semibold text-foreground">{country.name}</span>
          <span
            className={`size-2 rounded-full ${SERIES_BG[index % SERIES_BG.length]}`}
            aria-hidden="true"
          />

          <Link
            href={hrefFor(codes.filter((code) => code !== country.code))}
            aria-label={`${labels.remove} ${country.name}`}
            className="flex size-5 items-center justify-center text-foreground-3 hover:text-foreground"
          >
            <X className="size-3.5" aria-hidden="true" />
          </Link>
        </span>
      ))}

      {isFull ? (
        <span className="inline-flex h-8 items-center text-caption text-foreground-3">
          {labels.full}
        </span>
      ) : (
        <Select value="" onValueChange={(code) => router.push(hrefFor([...codes, code]))}>
          <SelectTrigger
            className="h-8 w-auto gap-1.5 rounded-full border-dashed border-border bg-surface px-3 text-caption font-medium text-foreground-2"
            aria-label={labels.add}
          >
            <Plus className="size-3.5" aria-hidden="true" />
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
