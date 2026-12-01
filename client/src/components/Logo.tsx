export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden>
      <defs>
        <linearGradient id="sh-grad" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop stopColor="#6366F1" />
          <stop offset=".55" stopColor="#8B5CF6" />
          <stop offset="1" stopColor="#06B6D4" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="12" fill="url(#sh-grad)" />
      <rect x="10" y="11" width="8" height="26" rx="2.5" fill="#fff" fillOpacity=".95" />
      <rect x="20" y="11" width="8" height="17" rx="2.5" fill="#fff" fillOpacity=".75" />
      <rect x="30" y="11" width="8" height="21" rx="2.5" fill="#fff" fillOpacity=".55" />
    </svg>
  );
}

export function Logo({ size = 36 }: { size?: number }) {
  return (
    <div className="flex items-center gap-2.5">
      <LogoMark size={size} />
      <span className="text-lg font-extrabold tracking-tight text-white">
        SH-<span className="text-brand-gradient">BoardHub</span>
      </span>
    </div>
  );
}