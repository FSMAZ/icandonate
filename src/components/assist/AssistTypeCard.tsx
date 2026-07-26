import Link from "next/link";

export function AssistTypeCard({
  title,
  description,
  href,
  newHref,
  badge,
}: {
  title: string;
  description: string;
  href: string;
  newHref: string;
  badge?: string;
}) {
  return (
    <article className="group rounded-2xl border border-border/80 bg-surface p-5 shadow-sm transition duration-soft ease-smooth hover:-translate-y-1 hover:border-wall/35 hover:shadow-[0_18px_36px_-24px_var(--shadow-color)]">
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-display text-xl font-semibold text-ink">{title}</h2>
        {badge ? (
          <span className="rounded-md bg-sand-deep px-2.5 py-0.5 text-xs font-semibold text-moss">
            {badge}
          </span>
        ) : null}
      </div>
      <p className="mt-2 text-sm leading-relaxed text-ink-muted">{description}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link href={newHref} className="btn-primary text-sm">
          Request help
        </Link>
        <Link href={href} className="btn-secondary text-sm">
          Browse campaigns
        </Link>
      </div>
    </article>
  );
}
