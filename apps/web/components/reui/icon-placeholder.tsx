import {
  ArrowDownIcon,
  ArrowLeftIcon,
  ArrowLeftToLineIcon,
  ArrowRightIcon,
  ArrowRightToLineIcon,
  ArrowUpIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronUpIcon,
  ChevronsUpDownIcon,
  CirclePlusIcon,
  GripHorizontalIcon,
  GripVerticalIcon,
  PinOffIcon,
  PlusIcon,
  Loader2Icon,
  Settings2Icon,
} from "lucide-react";
import type { LucideProps } from "lucide-react";

// Merid: the registry resolves this per icon library in its own app; only lucide is kept, with a fixed map so the bundle stays small.
const ICONS = {
  ArrowDownIcon,
  ArrowLeftIcon,
  ArrowLeftToLineIcon,
  ArrowRightIcon,
  ArrowRightToLineIcon,
  ArrowUpIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronUpIcon,
  ChevronsUpDownIcon,
  CirclePlusIcon,
  GripHorizontalIcon,
  GripVerticalIcon,
  PinOffIcon,
  PlusIcon,
  Loader2Icon,
  Settings2Icon,
} as const;

type Props = LucideProps & {
  lucide: keyof typeof ICONS;
  tabler?: string;
  hugeicons?: string;
  phosphor?: string;
  remixicon?: string;
};

export function IconPlaceholder({
  lucide,
  tabler,
  hugeicons,
  phosphor,
  remixicon,
  ...props
}: Props) {
  void tabler;
  void hugeicons;
  void phosphor;
  void remixicon;
  const Icon = ICONS[lucide];
  return <Icon {...props} />;
}
