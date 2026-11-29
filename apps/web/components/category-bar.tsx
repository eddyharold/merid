import { TrendingUp } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { THEME_IDS } from "@merid/domain";

import { wrapClass } from "@/components/button-classes";
import { Link } from "@/i18n/navigation";

const activeClass = "border-foreground text-foreground";
const itemClass =
  "-mb-px flex h-13 flex-none items-center gap-1.5 whitespace-nowrap border-b-2 border-transparent font-medium text-foreground-3 hover:text-foreground";

export async function CategoryBar() {
  const t = await getTranslations();

  return (
    <nav className="h-13 border-b border-border" aria-label={t("nav.themes")}>
      <div className={`${wrapClass} flex h-13 items-center gap-5 overflow-x-auto scrollbar-none`}>
        <Link href="/" className={`${itemClass} ${activeClass}`} aria-current="page">
          <TrendingUp className="size-4" aria-hidden="true" />
          {t("categories.trending")}
        </Link>

        <Link href="/actualites" className={itemClass}>
          {t("categories.records")}
        </Link>

        <Link href="/actualites" className={itemClass}>
          {t("categories.newcomers")}
        </Link>

        <span className="h-4 w-px flex-none bg-border-strong" />

        {THEME_IDS.map((themeId) => (
          <Link key={themeId} href={`/themes/${themeId}`} className={itemClass}>
            {t(`themes.${themeId}`)}
          </Link>
        ))}
      </div>
    </nav>
  );
}
