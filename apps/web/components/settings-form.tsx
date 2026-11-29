"use client";

import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link } from "@/i18n/navigation";
import { usePreferences } from "@/lib/use-preferences";

type ThemeChoice = "system" | "light" | "dark";

type Props = {
  locale: string;
  locales: ReadonlyArray<{ code: string; name: string }>;
  countries: ReadonlyArray<{ code: string; name: string }>;
  labels: {
    language: string;
    languageHint: string;
    theme: string;
    themeHint: string;
    themes: Record<ThemeChoice, string>;
    emojis: string;
    emojisHint: string;
    country: string;
    countryHint: string;
    countryNone: string;
  };
};

const THEME_CHOICES: ReadonlyArray<ThemeChoice> = ["system", "light", "dark"];
const NONE = "none";

function subscribeNever() {
  return () => undefined;
}

export function SettingsForm({ locale, locales, countries, labels }: Props) {
  const { theme, setTheme } = useTheme();
  const { preferences, update } = usePreferences();
  const isMounted = useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  );

  const rowClass =
    "flex flex-wrap items-start justify-between gap-4 border-t border-border p-5 first:border-t-0";

  return (
    <div className="rounded-lg border border-border bg-surface">
      <div className={rowClass}>
        <div>
          <h2 className="text-base font-semibold">{labels.language}</h2>
          <p className="mt-1 text-caption text-foreground-3">{labels.languageHint}</p>
        </div>

        <Tabs value={locale}>
          <TabsList aria-label={labels.language}>
            {locales.map((item) => (
              <TabsTrigger key={item.code} value={item.code} asChild className="font-semibold">
                <Link href="/reglages" locale={item.code}>
                  {item.name}
                </Link>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      <div className={rowClass}>
        <div>
          <h2 className="text-base font-semibold">{labels.theme}</h2>
          <p className="mt-1 text-caption text-foreground-3">{labels.themeHint}</p>
        </div>

        <Tabs value={isMounted ? (theme ?? "system") : ""} onValueChange={setTheme}>
          <TabsList aria-label={labels.theme}>
            {THEME_CHOICES.map((choice) => (
              <TabsTrigger key={choice} value={choice} className="font-semibold">
                {labels.themes[choice]}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      <div className={rowClass}>
        <div>
          <h2 className="text-base font-semibold">{labels.emojis}</h2>
          <p className="mt-1 max-w-xl text-caption text-foreground-3">{labels.emojisHint}</p>
        </div>

        <Checkbox
          checked={isMounted && preferences.emojis}
          onCheckedChange={(checked) => update({ emojis: checked === true })}
          aria-label={labels.emojis}
        />
      </div>

      <div className={rowClass}>
        <div>
          <h2 className="text-base font-semibold">{labels.country}</h2>
          <p className="mt-1 text-caption text-foreground-3">{labels.countryHint}</p>
        </div>

        <Select
          value={isMounted && preferences.defaultCountry ? preferences.defaultCountry : NONE}
          onValueChange={(value) => update({ defaultCountry: value === NONE ? "" : value })}
        >
          <SelectTrigger
            className="min-w-52 border-border-strong bg-surface px-3"
            aria-label={labels.country}
          >
            <SelectValue />
          </SelectTrigger>

          <SelectContent position="popper" align="end" className="max-h-80">
            <SelectItem value={NONE}>{labels.countryNone}</SelectItem>

            {countries.map((country) => (
              <SelectItem key={country.code} value={country.code}>
                {country.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
