import Link from "next/link";

export function LingoraLogo({
  href = "/",
  compact = false,
}: {
  href?: string;
  compact?: boolean;
}) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2.5 focus:outline-none group"
      aria-label="LINGORA Home"
    >
      <svg
        width="34"
        height="34"
        viewBox="0 0 34 34"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 transition-transform duration-200 group-hover:scale-105"
      >
        <rect width="34" height="34" rx="10" fill="#4263EB" />
        <rect x="22" y="5" width="7" height="7" rx="3.5" fill="#EC4899" />
        <path
          d="M10 10V23.5H19"
          stroke="#FFFFFF"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="22.5" cy="18.5" r="2.75" fill="#20B486" />
        <circle cx="15" cy="11.5" r="1.75" fill="#F4B544" />
      </svg>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span className="text-[15px] font-bold tracking-[0.07em] text-brand-text">
            LINGORA
          </span>
          <span className="mt-1 text-[10px] font-semibold tracking-[0.14em] text-brand-secondary">
            CEFR STUDIO
          </span>
        </div>
      )}
    </Link>
  );
}
