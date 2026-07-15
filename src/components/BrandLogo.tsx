import Image from "next/image";

const sizes = {
  sm: { height: 36, className: "h-9 w-auto" },
  md: { height: 48, className: "h-12 w-auto" },
  lg: { height: 72, className: "h-16 w-auto sm:h-[4.5rem]" },
  xl: { height: 110, className: "h-[4.75rem] w-auto sm:h-[6.5rem]" },
} as const;

export function BrandLogo({
  size = "md",
  className = "",
  priority = false,
  onDark = false,
}: {
  size?: keyof typeof sizes;
  className?: string;
  priority?: boolean;
  /** Soft sand plate so logo stays readable on dark panels */
  onDark?: boolean;
}) {
  const s = sizes[size];

  const image = (
    <Image
      src="/images/Logo_icandonate_main.png"
      alt="icandonate"
      width={640}
      height={s.height}
      priority={priority}
      className={`${s.className} object-contain object-left`}
    />
  );

  if (onDark) {
    return (
      <span
        className={`inline-flex items-center rounded-xl bg-sand/95 px-2.5 py-1.5 shadow-sm ${className}`}
      >
        {image}
      </span>
    );
  }

  return <span className={`inline-flex items-center ${className}`}>{image}</span>;
}
