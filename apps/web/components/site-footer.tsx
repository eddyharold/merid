import { getTranslations } from "next-intl/server";

import { wrapClass } from "@/components/button-classes";
import { Link } from "@/i18n/navigation";

const SOURCE_CODE_URL = "https://github.com/merid-data/merid";
const linkClass = "hover:text-foreground";

export async function SiteFooter() {
  const t = await getTranslations("footer");

  return (
    <footer className="min-h-24 border-t border-border text-caption text-foreground-3">
      <div className={`${wrapClass} flex min-h-24 flex-wrap items-center justify-between gap-4`}>
        <span>{t("tagline")}</span>

        <span className="flex gap-5">
          <Link href="/themes" className={linkClass}>
            {t("themes")}
          </Link>

          <Link href="/quiz" className={linkClass}>
            {t("quiz")}
          </Link>

          <Link href="/methode" className={linkClass}>
            {t("method")}
          </Link>

          <Link href="/reglages" className={linkClass}>
            {t("settings")}
          </Link>

          <Link href="/actualites/rss.xml" className={linkClass}>
            {t("rss")}
          </Link>

          <a href={SOURCE_CODE_URL} rel="noreferrer" className={linkClass}>
            {t("source")}
          </a>
        </span>
      </div>
    </footer>
  );
}
