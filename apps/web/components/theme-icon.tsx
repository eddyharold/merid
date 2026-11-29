import {
  BriefcaseBusiness,
  GraduationCap,
  HeartPulse,
  Leaf,
  Users,
  Wallet,
  Wifi,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import type { ThemeId } from "@merid/domain";

const THEME_ICONS: Record<ThemeId, LucideIcon> = {
  population: Users,
  income: Wallet,
  cost_of_living: Wallet,
  employment: BriefcaseBusiness,
  health: HeartPulse,
  education: GraduationCap,
  digital: Wifi,
  energy: Zap,
  environment: Leaf,
  money: Wallet,
};

export function ThemeIcon({ themeId, className }: { themeId: ThemeId; className?: string }) {
  const Icon = THEME_ICONS[themeId];

  return <Icon className={className ?? "size-4"} aria-hidden="true" />;
}
