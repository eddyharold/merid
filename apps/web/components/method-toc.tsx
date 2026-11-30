"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

type Props = {
  label: string;
  items: ReadonlyArray<{ id: string; label: string }>;
};

export function MethodToc({ label, items }: Props) {
  const [active, setActive] = useState(items[0]?.id);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "0px 0px -70% 0px" },
    );

    for (const item of items) {
      const section = document.getElementById(item.id);
      if (section) observer.observe(section);
    }

    return () => observer.disconnect();
  }, [items]);

  return (
    <nav className="flex flex-col gap-0.5" aria-label={label}>
      {items.map((item, index) => (
        <a
          key={item.id}
          href={`#${item.id}`}
          aria-current={active === item.id ? "location" : undefined}
          className={cn(
            "flex h-10 items-center gap-2.5 whitespace-nowrap rounded-lg px-3 font-semibold",
            active === item.id && "bg-muted",
          )}
        >
          <span
            className={cn(
              "flex size-5.5 flex-none items-center justify-center rounded-md bg-muted font-mono text-micro text-foreground-3",
              active === item.id && "bg-foreground text-background",
            )}
          >
            {index + 1}
          </span>

          {item.label}
        </a>
      ))}
    </nav>
  );
}
