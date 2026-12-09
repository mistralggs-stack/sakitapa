import Link from "next/link";
import { Icon, type IconName } from "./Icon";

export function SectionHeader({ icon, title, subtitle, href, linkLabel }: {
  icon: IconName; title: string; subtitle?: string; href?: string; linkLabel?: string;
}) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div>
        <h2 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
          <Icon name={icon} size={26} className="text-teal-600" />
          {title}
        </h2>
        {subtitle && <p className="mt-1 text-sm text-slate-600">{subtitle}</p>}
      </div>
      {href && linkLabel && (
        <Link href={href} className="flex shrink-0 items-center gap-1 text-sm font-semibold text-teal-700 hover:underline">
          {linkLabel} <Icon name="arrowRight" size={16} />
        </Link>
      )}
    </div>
  );
}
