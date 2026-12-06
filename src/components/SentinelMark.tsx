interface SentinelMarkProps {
  className?: string;
  title?: string;
}

export function SentinelMark({
  className = 'h-9 w-auto',
  title = 'Sentinel',
}: SentinelMarkProps) {
  return (
    <>
      <img
        src="/brand/sentinel-icon-light.svg"
        alt={title}
        className={`${className} dark:hidden`}
      />
      <img
        src="/brand/sentinel-icon-dark.svg"
        alt={title}
        className={`${className} hidden dark:block`}
      />
    </>
  );
}
