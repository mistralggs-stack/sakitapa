import {
  Activity, ArrowLeftRight, ArrowRight, BicepsFlexed, BookOpen, Bone, Brain, CalendarDays, ClipboardList,
  Ear, Eye, FileText, Flame, Footprints, Hand, HeartPulse, LayoutGrid, Leaf, Mail, Mic, Moon, Newspaper,
  Salad, Scale, Search, ShieldCheck, Soup, Sparkles, Stethoscope, Bot, TrendingUp, Wind, Dumbbell, Info,
  type LucideProps,
} from "lucide-react";

function Lungs(props: LucideProps) {
  const { size = 24, strokeWidth = 2, ...rest } = props;
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" {...rest}>
      <path d="M12 3v8" />
      <path d="M12 11c-1 1-2.5 1.5-3.5 1.5" />
      <path d="M12 11c1 1 2.5 1.5 3.5 1.5" />
      <path d="M8.5 6.5C6 7 3 11 3 16.5c0 2 1.2 3 2.7 2.8 1.7-.2 3.3-1 3.3-3V7.5c0-.6-.2-1-.5-1Z" />
      <path d="M15.5 6.5C18 7 21 11 21 16.5c0 2-1.2 3-2.7 2.8-1.7-.2-3.3-1-3.3-3V7.5c0-.6.2-1 .5-1Z" />
    </svg>
  );
}

const icons = {
  activity: Activity, convert: ArrowLeftRight, arrowRight: ArrowRight, biceps: BicepsFlexed, book: BookOpen,
  bone: Bone, brain: Brain, calendar: CalendarDays, clipboard: ClipboardList, ear: Ear, eye: Eye, file: FileText,
  flame: Flame, footprints: Footprints, hand: Hand, heartPulse: HeartPulse, grid: LayoutGrid, leaf: Leaf,
  mail: Mail, mic: Mic, moon: Moon, news: Newspaper, salad: Salad, scale: Scale, search: Search,
  shield: ShieldCheck, soup: Soup, sparkles: Sparkles, stethoscope: Stethoscope, bot: Bot, trending: TrendingUp,
  wind: Wind, dumbbell: Dumbbell, info: Info, lungs: Lungs,
} as const;

export type IconName = keyof typeof icons;

export function Icon({ name, ...props }: { name: IconName } & LucideProps) {
  const C = icons[name];
  return <C aria-hidden="true" {...props} />;
}
