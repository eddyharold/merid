import type { ReactNode } from "react";

import { CategoryBar } from "@/components/category-bar";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import type { Locale } from "@/i18n/routing";

export function PageShell({ locale, children }: { locale: Locale; children: ReactNode }) {
  return (
    <>
      <SiteHeader locale={locale} />

      <CategoryBar />

      <main>{children}</main>

      <div className="h-12" />

      <SiteFooter />
    </>
  );
}
