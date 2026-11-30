"use client";

import { Download, Moon, Sun } from "lucide-react";
import { useState } from "react";

import { CopyButton } from "@/components/copy-button";
import { NETWORK_IDS, NetworkIcon } from "@/components/network-icons";
import type { NetworkId } from "@/components/network-icons";
import { SHARE_SIZES, ShareImage } from "@/components/share-image";
import type { ShareFormat, ShareImageData } from "@/components/share-image";
import { Button } from "@/components/ui/button";
import { emojiFor } from "@/lib/news/emoji";
import { usePreferences } from "@/lib/use-preferences";
import { cn } from "@/lib/utils";

const FORMATS: ShareFormat[] = ["landscape", "square", "story"];
const STAGE_SIZE = 466;
const MAX_LENGTH = 280;
const BRAND_CLASSES: Record<NetworkId, string> = {
  x: "text-brand-x",
  linkedin: "text-brand-linkedin",
  facebook: "text-brand-facebook",
  whatsapp: "text-brand-whatsapp",
  bluesky: "text-brand-bluesky",
  mastodon: "text-brand-mastodon",
};
const NETWORK_URLS: Record<NetworkId, (text: string, url: string) => string> = {
  x: (text, url) =>
    `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,
  linkedin: (_, url) =>
    `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
  facebook: (_, url) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
  whatsapp: (text, url) => `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`,
  bluesky: (text, url) =>
    `https://bsky.app/intent/compose?text=${encodeURIComponent(`${text} ${url}`)}`,
  mastodon: (text, url) =>
    `https://mastodon.social/share?text=${encodeURIComponent(`${text} ${url}`)}`,
};

type Props = {
  type: string;
  data: ShareImageData;
  text: string;
  path: string;
  alt: string;
  labels: {
    preview: string;
    formatLabel: string;
    formats: Record<ShareFormat, string>;
    formatSizes: Record<ShareFormat, string>;
    formatUses: Record<ShareFormat, string>;
    themeTitle: string;
    light: string;
    dark: string;
    emojis: string;
    emojisHint: string;
    textTitle: string;
    template: string;
    download: string;
    copyText: string;
    textCopied: string;
    copyLink: string;
    linkCopied: string;
    shareOn: string;
    networkNames: Record<NetworkId, string>;
    shareOnNetwork: string;
  };
};

export function ShareStudio({ type, data, text, path, alt, labels }: Props) {
  const { preferences } = usePreferences();
  const [format, setFormat] = useState<ShareFormat>("landscape");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [emojiOverride, setEmojiOverride] = useState<boolean | undefined>();
  const withEmoji = emojiOverride ?? preferences.emojis;
  const size = SHARE_SIZES[format];
  const scale = STAGE_SIZE / Math.max(size.width, size.height);
  const shown = format === "landscape" ? 0.8964 : scale;
  const shareText = withEmoji ? `${emojiFor(type)} ${text}`.trim() : text;
  const fullPath = `${path}`;

  const open = (id: NetworkId) => {
    const url = `${window.location.origin}${fullPath}`;
    window.open(NETWORK_URLS[id](shareText, url), "_blank", "noopener,noreferrer");
  };

  return (
    <div className="grid grid-cols-1 items-start gap-x-8 gap-y-6 lg:grid-cols-aside">
      <article className="min-w-0">
        <div className="flex h-8 items-center gap-3">
          <h2 className="text-base font-semibold">{labels.preview}</h2>

          <span className="flex items-center text-xs font-medium text-foreground-3">
            {labels.formatSizes[format]}
            <span className="mx-2 h-3 w-px bg-border-strong" aria-hidden="true" />
            {labels.formatUses[format]}
          </span>

          <span className="flex-1" />

          <div className="inline-flex gap-0.5" role="group" aria-label={labels.formatLabel}>
            {FORMATS.map((candidate) => (
              <button
                key={candidate}
                type="button"
                aria-pressed={candidate === format}
                onClick={() => setFormat(candidate)}
                className="flex h-7 cursor-pointer items-center rounded-md px-2.5 text-xs font-semibold text-foreground-3 hover:text-foreground aria-pressed:bg-muted aria-pressed:text-foreground"
              >
                {labels.formats[candidate]}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 flex h-116.5 items-center justify-center rounded-xl bg-muted">
          <div
            className={cn(theme === "dark" ? "dark" : "light", "flex-none")}
            style={{ width: size.width * shown, height: size.height * shown }}
          >
            <div style={{ transform: `scale(${shown})`, transformOrigin: "0 0" }}>
              <ShareImage format={format} data={data} alt={alt} />
            </div>
          </div>
        </div>
      </article>

      <aside className="flex flex-col gap-4">
        <div className="rounded-lg border border-border bg-surface p-4">
          <div className="text-xs font-medium text-foreground-3">{labels.themeTitle}</div>

          <div
            className="mt-1.5 grid h-10 grid-cols-2 gap-0.5 rounded-lg bg-muted p-0.75"
            role="tablist"
            aria-label={labels.themeTitle}
          >
            {(["light", "dark"] as const).map((candidate) => {
              const Icon = candidate === "light" ? Sun : Moon;

              return (
                <button
                  key={candidate}
                  type="button"
                  role="tab"
                  aria-selected={theme === candidate}
                  onClick={() => setTheme(candidate)}
                  className={cn(
                    "flex cursor-pointer items-center justify-center gap-1.5 rounded-md font-semibold text-foreground-3",
                    theme === candidate && "bg-surface text-foreground shadow-sm",
                  )}
                >
                  <Icon className="size-4" aria-hidden="true" />
                  {labels[candidate]}
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex items-center gap-3 border-t border-border pt-4">
            <div className="min-w-0">
              <div className="text-caption font-semibold">{labels.emojis}</div>
              <div className="text-xs font-medium text-foreground-3">{labels.emojisHint}</div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={withEmoji}
              aria-label={labels.emojis}
              onClick={() => setEmojiOverride(!withEmoji)}
              className={cn(
                "relative ms-auto h-5.5 w-10 flex-none cursor-pointer rounded-full border border-border-strong bg-muted",
                withEmoji && "border-accent bg-accent",
              )}
            >
              <span
                className={cn(
                  "absolute top-0.5 size-4 rounded-full bg-surface shadow-sm transition-all",
                  withEmoji ? "start-5" : "start-0.5",
                )}
              />
            </button>
          </div>
        </div>

        <div className="rounded-lg border border-border bg-surface p-4">
          <div className="flex h-4 items-center justify-between text-xs font-medium text-foreground-3">
            <span>{labels.textTitle}</span>
            <span className="font-mono">
              {shareText.length} / {MAX_LENGTH}
            </span>
          </div>

          <div className="mt-2 h-34 overflow-hidden rounded-lg border border-border bg-subtle p-3 text-caption">
            {shareText}
            <br />
            <span className="font-mono text-xs text-accent">{fullPath}</span>
          </div>

          <p className="mt-1.5 text-xs font-medium text-foreground-3">{labels.template}</p>

          <Button
            disabled
            title={labels.download}
            className="mt-3 h-12 w-full gap-2 text-base font-bold"
          >
            <Download className="size-4" aria-hidden="true" />
            {labels.download}
          </Button>

          <CopyButton
            text={shareText}
            label={labels.copyText}
            doneLabel={labels.textCopied}
            variant="big"
            icon="copy"
          />
          <CopyButton
            text={fullPath}
            label={labels.copyLink}
            doneLabel={labels.linkCopied}
            variant="big"
          />

          <div className="mt-4 h-4 text-xs font-medium text-foreground-3">{labels.shareOn}</div>

          <div className="mt-2 grid grid-cols-6 gap-2">
            {NETWORK_IDS.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => open(id)}
                aria-label={labels.shareOnNetwork.replace("{network}", labels.networkNames[id])}
                title={labels.networkNames[id]}
                className={cn(
                  "flex h-11 cursor-pointer items-center justify-center rounded-lg border border-border bg-surface",
                  BRAND_CLASSES[id],
                )}
              >
                <NetworkIcon id={id} />
              </button>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}
