import { cn } from "@/lib/utils";

type Props = { iso2: string | undefined; className?: string };

export function Flag({ iso2, className }: Props) {
  const code = iso2?.toLowerCase();

  return (
    <span
      className={cn(
        "inline-block h-auto w-6 flex-none shrink-0 rounded-sm bg-muted bg-cover bg-center",
        code && `fi fi-${code}`,
        className,
      )}
      aria-hidden="true"
    />
  );
}
