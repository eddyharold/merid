"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useRouter } from "@/i18n/navigation";

type Props = {
  value: string;
  options: ReadonlyArray<{ id: string; name: string }>;
  codes: ReadonlyArray<string>;
  period: string | undefined;
  label: string;
};

export function CompareIndicatorSelect({ value, options, codes, period, label }: Props) {
  const router = useRouter();

  return (
    <div className="flex w-90 flex-none flex-col gap-1.5">
      <span className="text-xs font-medium text-foreground-3">{label}</span>

      <Select
        value={value}
        onValueChange={(next) =>
          router.push({
            pathname: "/comparer",
            query: {
              ...(codes.length > 0 ? { pays: codes.join(",") } : {}),
              indicateur: next,
              ...(period ? { periode: period } : {}),
            },
          })
        }
      >
        <SelectTrigger
          className="h-10 w-full justify-between rounded-lg border-border bg-surface px-3.5 font-semibold"
          aria-label={label}
        >
          <SelectValue />
        </SelectTrigger>

        <SelectContent position="popper" align="end" className="max-h-80">
          {options.map((option) => (
            <SelectItem key={option.id} value={option.id}>
              {option.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
