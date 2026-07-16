import type { ReactNode } from "react";
import { SOCIAL_LINKS } from "@/lib/config";

const iconPaths: Record<string, ReactNode> = {
  Instagram: (
    <path d="M12 2.2c3.2 0 3.6 0 4.9.1 1.2.1 1.9.3 2.3.4.6.2 1 .5 1.5.9.4.4.7.9.9 1.5.2.4.4 1.1.4 2.3.1 1.3.1 1.7.1 4.9s0 3.6-.1 4.9c-.1 1.2-.3 1.9-.4 2.3-.2.6-.5 1-.9 1.5-.4.4-.9.7-1.5.9-.4.2-1.1.4-2.3.4-1.3.1-1.7.1-4.9.1s-3.6 0-4.9-.1c-1.2-.1-1.9-.3-2.3-.4-.6-.2-1-.5-1.5-.9-.4-.4-.7-.9-.9-1.5-.2-.4-.4-1.1-.4-2.3C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.9c.1-1.2.3-1.9.4-2.3.2-.6.5-1 .9-1.5.4-.4.9-.7 1.5-.9.4-.2 1.1-.4 2.3-.4C8.4 2.2 8.8 2.2 12 2.2Zm0 1.8c-3.2 0-3.5 0-4.8.1-1 .1-1.6.2-1.9.4-.5.2-.8.4-1.1.7-.3.3-.5.6-.7 1.1-.1.3-.3.9-.4 1.9-.1 1.2-.1 1.6-.1 4.8s0 3.5.1 4.8c.1 1 .2 1.6.4 1.9.2.5.4.8.7 1.1.3.3.6.5 1.1.7.3.1.9.3 1.9.4 1.2.1 1.6.1 4.8.1s3.5 0 4.8-.1c1-.1 1.6-.2 1.9-.4.5-.2.8-.4 1.1-.7.3-.3.5-.6.7-1.1.1-.3.3-.9.4-1.9.1-1.2.1-1.6.1-4.8s0-3.5-.1-4.8c-.1-1-.2-1.6-.4-1.9-.2-.5-.4-.8-.7-1.1-.3-.3-.6-.5-1.1-.7-.3-.1-.9-.3-1.9-.4-1.3-.1-1.6-.1-4.8-.1Zm0 3.1a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 1.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4Zm5.3-2.1a1.2 1.2 0 1 1 0 2.3 1.2 1.2 0 0 1 0-2.3Z" />
  ),
  Facebook: (
    <path d="M14 9h3V6h-3c-2.2 0-4 1.8-4 4v2H7v3h3v7h3v-7h3l1-3h-4v-2c0-.6.4-1 1-1Z" />
  ),
  "X / Twitter": (
    <path d="M17.5 3h3l-6.6 7.6L22 21h-5.7l-4.5-5.9L6.5 21H3.4l7.1-8.1L2 3h5.9l4 5.4L17.5 3Zm-1 16.2h1.7L7.6 4.7H5.8l10.7 14.5Z" />
  ),
  LinkedIn: (
    <path d="M6.5 8.5H3.6V20h2.9V8.5ZM5.1 3.5A1.7 1.7 0 1 0 5.1 6.9 1.7 1.7 0 0 0 5.1 3.5ZM20.4 20h-2.9v-5.6c0-1.3 0-3-1.8-3s-2.1 1.4-2.1 2.9V20H10.7V8.5h2.8v1.6h.1c.4-.7 1.3-1.8 3.1-1.8 3.3 0 3.9 2.2 3.9 5V20Z" />
  ),
};

export function SocialIconLinks({
  className = "",
  iconClassName = "h-5 w-5",
  onNavigate,
  size = "default",
}: {
  className?: string;
  iconClassName?: string;
  onNavigate?: () => void;
  size?: "default" | "compact";
}) {
  const buttonSize =
    size === "compact" ? "h-10 w-10 rounded-xl" : "h-11 w-11 rounded-xl";
  const iconSize = size === "compact" ? "h-[1.1rem] w-[1.1rem]" : iconClassName;

  return (
    <div
      className={`flex flex-wrap items-center gap-2 ${className}`}
    >
      {SOCIAL_LINKS.map((link) => (
        <a
          key={link.label}
          href={link.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={link.label}
          title={link.label}
          onClick={onNavigate}
          className={`inline-flex items-center justify-center border border-border bg-surface text-brown transition hover:border-brown hover:bg-sand hover:text-wall hover:shadow-md ${buttonSize}`}
        >
          <svg
            viewBox="0 0 24 24"
            className={iconSize}
            fill="currentColor"
            aria-hidden
          >
            {iconPaths[link.label] ?? (
              <circle cx="12" cy="12" r="8" fill="currentColor" />
            )}
          </svg>
        </a>
      ))}
    </div>
  );
}
