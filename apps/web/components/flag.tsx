export function Flag({ iso2 }: { iso2: string | undefined }) {
  const code = iso2?.toLowerCase();
  const base =
    "inline-block h-4.5 w-6 flex-none rounded-sm border border-border bg-muted bg-cover bg-center";

  return <span className={code ? `${base} fi fi-${code}` : base} aria-hidden="true" />;
}
