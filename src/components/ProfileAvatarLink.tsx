"use client";

import Link from "next/link";

export function ProfileAvatarLink({
  name,
  email,
  image,
  href = "/dashboard",
}: {
  name?: string | null;
  email?: string | null;
  image?: string | null;
  href?: string;
}) {
  const label = email?.trim() || name?.trim() || "Account";
  const initial = (name?.trim()?.[0] || email?.trim()?.[0] || "?").toUpperCase();

  return (
    <Link
      href={href}
      title={label}
      aria-label={`Open dashboard (${label})`}
      className="inline-flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-surface text-wall transition hover:border-brown hover:bg-sand"
    >
      {image ? (
        // External Google (etc.) avatars — plain img avoids remotePatterns config.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="" className="h-full w-full object-cover" />
      ) : (
        <span className="flex h-full w-full items-center justify-center bg-sand-deep font-display text-sm font-semibold text-wall">
          {initial}
        </span>
      )}
    </Link>
  );
}
