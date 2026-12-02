interface SentinelMarkProps {
  className?: string;
  title?: string;
}

export function SentinelMark({ className = 'h-8 w-8', title = 'Sentinel' }: SentinelMarkProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      role="img"
      aria-label={title}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect x="3" y="3" width="58" height="58" rx="15" fill="var(--primary)" />
      <rect
        x="5.5"
        y="5.5"
        width="53"
        height="53"
        rx="12.5"
        fill="none"
        stroke="var(--primary-foreground)"
        strokeOpacity="0.13"
        strokeWidth="1"
      />
      <path
        d="M 30.5 13.5 C 23 16.2 16.5 18.6 14.2 22.2 C 12.4 25 12.2 28.4 12.2 32.2 C 12.2 41.8 20.2 48.6 32 54.5 C 43.8 48.6 51.8 41.8 51.8 32.2 C 51.8 26.4 51 22.4 48.2 19.5"
        fill="none"
        stroke="var(--primary-foreground)"
        strokeWidth="3.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M 24.2 33.2 C 26.4 35.1 28.2 37 30.2 39.2 C 33.8 34.1 37.8 29.3 42.2 24.8"
        fill="none"
        stroke="var(--primary-foreground)"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="41.2" cy="15.6" r="2.35" fill="var(--primary-foreground)" />
      <circle
        cx="18.6"
        cy="46.2"
        r="0.9"
        fill="var(--primary-foreground)"
        fillOpacity="0.55"
      />
    </svg>
  );
}
