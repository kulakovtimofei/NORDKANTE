import { ArrowRight } from "lucide-react";
import { Link } from "@/lib/i18n/navigation";
import { cn } from "@/lib/utils";

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  link,
  className,
  id,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  link?: { href: string | { pathname: string; query?: Record<string, string> }; label: string };
  className?: string;
  id?: string;
}) {
  return (
    <div className={cn("mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 md:mb-8", className)}>
      <div className="max-w-3xl">
        {eyebrow && <p className="mb-2 eyebrow opacity-70">{eyebrow}</p>}
        <h2 id={id} className="heading-lg">{title}</h2>
        {subtitle && <p className="mt-2 opacity-70">{subtitle}</p>}
      </div>
      {link && (
        <Link href={link.href as never} className="inline-flex items-center gap-2 font-semibold hover:underline">
          {link.label} <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}
