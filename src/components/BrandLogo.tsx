import Image from "next/image";

const sizes = {
  sm: {
    height: 44,
    className: "h-11 w-auto",
  },
  md: {
    height: 56,
    className: "h-14 w-auto",
  },
  lg: {
    height: 72,
    className: "h-16 w-auto sm:h-[4.5rem]",
  },
  xl: {
    height: 110,
    className: "h-[4.75rem] w-auto sm:h-[6.5rem]",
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

  return (
    <span className={`inline-flex items-center ${className}`} aria-label="icandonate">
      <Image
        src={src}
        alt="icandonate"
        width={640}
        height={s.height}
        priority={priority}
        className={`${s.className} object-contain object-left`}
      />
    </span>
  );
}
