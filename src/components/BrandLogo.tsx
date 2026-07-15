import Image from "next/image";

const sizes = {
  sm: {
    height: 44,
    className: "h-11 w-auto",
    dotClass: "text-[1.05rem] sm:text-[1.15rem]",
  },
  md: {
    height: 56,
    className: "h-14 w-auto",
    dotClass: "text-[1.35rem] sm:text-[1.5rem]",
  },
  lg: {
    height: 72,
    className: "h-16 w-auto sm:h-[4.5rem]",
    dotClass: "text-[1.65rem] sm:text-[1.85rem]",
  },
  xl: {
    height: 110,
    className: "h-[4.75rem] w-auto sm:h-[6.5rem]",
    dotClass: "text-[2.25rem] sm:text-[2.75rem]",
  },
} as const;

export function BrandLogo({
  size = "md",
  className = "",
  priority = false,
  /** Use light wordmark for dark backgrounds (footer, auth panel) */
  onDark = false,
}: {
  size?: keyof typeof sizes;
  className?: string;
  priority?: boolean;
  onDark?: boolean;
}) {
  const s = sizes[size];
  const src = onDark
    ? "/images/logo_light.png"
    : "/images/Logo_icandonate_main.png";
  const suffixColor = onDark ? "text-sand" : "text-wall";

  return (
    <span
      className={`inline-flex items-center gap-0.5 ${className}`}
      aria-label="icandonate.com"
    >
      <Image
        src={src}
        alt=""
        width={640}
        height={s.height}
        priority={priority}
        className={`${s.className} object-contain object-left`}
      />
      <span
        className={`select-none font-sans font-semibold leading-none tracking-tight ${s.dotClass} ${suffixColor}`}
        style={{ marginLeft: "-0.05em" }}
        aria-hidden
      >
        .com
      </span>
    </span>
  );
}
