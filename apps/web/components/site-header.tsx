import { Globe, Info, Menu, Search, Star } from "lucide-react";
import { getTranslations } from "next-intl/server";

import {
  buttonClass,
  iconButtonClass,
  primaryButtonClass,
  wrapClass,
} from "@/components/button-classes";
import { ThemeToggle } from "@/components/theme-toggle";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import type { Locale } from "@/i18n/routing";

const navLinkClass =
  "flex h-9 items-center whitespace-nowrap text-lead font-semibold text-foreground-3 hover:text-foreground";

export async function SiteHeader({ locale }: { locale: Locale }) {
  const t = await getTranslations("nav");
  const otherLocale = routing.locales.find((candidate) => candidate !== locale) ?? locale;

  return (
    <header className="h-16 border-b border-border bg-background">
      <div className={`${wrapClass} flex h-16 items-center gap-6`}>
        <Link href="/" className="flex items-center gap-2 text-xl font-bold tracking-tight">
          <svg
            viewBox="0 0 26 26"
            className="size-6.5 fill-none"
            strokeWidth={1.75}
            aria-hidden="true"
          >
            <circle className="stroke-foreground" cx="13" cy="13" r="11" />
            <ellipse className="stroke-accent" cx="13" cy="13" rx="4.5" ry="11" />
          </svg>
          Merid
        </Link>

        <span className="hidden h-5 w-px flex-none bg-border-strong md:block" />

        <nav className="hidden gap-5 md:flex" aria-label={t("main")}>
          <Link href="/" className={navLinkClass}>
            {t("countries")}
          </Link>
          <Link href="/indicateurs" className={navLinkClass}>
            {t("indicators")}
          </Link>
          <Link href="/" className={navLinkClass}>
            {t("compare")}
          </Link>
          <Link href="/" className={navLinkClass}>
            {t("news")}
          </Link>
        </nav>

        <div className="mx-auto hidden h-10 min-w-0 max-w-120 flex-1 items-center gap-2 overflow-hidden whitespace-nowrap rounded-md bg-muted px-3 text-foreground-3 md:flex">
          <Search className="size-4 flex-none" aria-hidden="true" />
          {t("search")}
          <kbd className="ms-auto rounded border border-border-strong px-1.5 font-mono text-micro">
            /
          </kbd>
        </div>

        <div className="ms-auto flex flex-none items-center gap-2 md:ms-0">
          <Link
            href="/"
            className="me-2 hidden items-center gap-1.5 whitespace-nowrap font-semibold xl:flex"
          >
            <Info className="size-4 text-foreground-3" aria-hidden="true" />
            {t("howItWorks")}
          </Link>

          <ThemeToggle label={t("theme")} />
          <Link href="/" locale={otherLocale} className={buttonClass} aria-label={t("language")}>
            <Globe className="size-4" aria-hidden="true" />
            {otherLocale.toUpperCase()}
          </Link>
          <Link href="/" className={`${primaryButtonClass} hidden sm:inline-flex`}>
            <Star className="size-4" aria-hidden="true" />
            {t("myList")}
          </Link>

          <button type="button" className={`${iconButtonClass} md:hidden`} aria-label={t("menu")}>
            <Menu className="size-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
}
