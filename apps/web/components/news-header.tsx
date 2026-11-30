import { ArrowRight, CalendarDays, ChevronRight, Share } from "lucide-react";

import { CopyButton } from "@/components/copy-button";
import { Flag } from "@/components/flag";
import { Button } from "@/components/ui/button";
import { WatchButton } from "@/components/watch-button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

type Props = {
  id: string;
  themeId: string | undefined;
  theme: string;
  country: { code: string; iso2: string | undefined; name: string } | undefined;
  title: string;
  sub: string;
  date: string;
  shareActive: boolean;
  labels: {
    news: string;
    share: string;
    copyLink: string;
    copied: string;
    follow: string;
    unfollow: string;
    countryPage: string;
  };
};

const crumbLink = "hover:text-foreground";

export function NewsHeader({
  id,
  themeId,
  theme,
  country,
  title,
  sub,
  date,
  shareActive,
  labels,
}: Props) {
  return (
    <div className="mb-5 col-span-full">
      <div className="flex h-6 items-center justify-between">
        <nav
          className="flex h-6 items-center gap-1.5 text-caption text-foreground-3"
          aria-label={labels.news}
        >
          <Link href="/actualites" className={crumbLink}>
            {labels.news}
          </Link>

          <ChevronRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />

          <Link href={themeId ? `/themes/${themeId}` : "/themes"} className={crumbLink}>
            {theme}
          </Link>

          {country && (
            <>
              <ChevronRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />

              <Link href={`/pays/${country.code}`} className="text-foreground">
                {country.name}
              </Link>
            </>
          )}
        </nav>

        <span className="flex items-center gap-1.5 text-xs font-medium whitespace-nowrap text-foreground-3">
          <CalendarDays className="size-3.5" aria-hidden="true" />
          {date}
        </span>
      </div>

      <div className="mt-2 flex h-18 items-center gap-4">
        {country ? (
          <Flag iso2={country.iso2} className="size-16 rounded-lg border border-border" />
        ) : (
          <span className="size-16 flex-none rounded-lg border border-border bg-muted" />
        )}

        <div className="min-w-0 flex-1">
          <h1 className="text-2xl leading-8 font-bold">{title}</h1>
          <p className="mt-1 truncate text-base leading-6 font-medium text-foreground-2">{sub}</p>
        </div>

        <div className="flex flex-none items-center gap-2">
          <Button
            asChild
            variant="outline"
            size="icon"
            className={cn(shareActive && "border-accent text-accent")}
          >
            <Link
              href={shareActive ? `/actualites/${id}` : `/actualites/${id}/partager`}
              aria-label={labels.share}
              aria-pressed={shareActive}
            >
              <Share className="size-4" aria-hidden="true" />
            </Link>
          </Button>

          <CopyButton label={labels.copyLink} doneLabel={labels.copied} variant="icon" />

          {country && (
            <WatchButton
              code={country.code}
              addLabel={labels.follow}
              removeLabel={labels.unfollow}
              className="size-9"
            />
          )}

          {country && (
            <Button asChild variant="outline" className="px-3.5 font-semibold">
              <Link href={`/pays/${country.code}`}>
                {labels.countryPage}
                <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
              </Link>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
