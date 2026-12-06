interface SentinelLogoProps {
  className?: string;
  title?: string;
}

export function SentinelLogo({
  className = 'h-8 w-auto',
  title = 'Sentinel',
}: SentinelLogoProps) {
  return (
    <>
      <img
        src="/brand/sentinel-logo-light.svg"
        alt={title}
        className={`${className} dark:hidden`}
      />
      <img
        src="/brand/sentinel-logo-dark.svg"
        alt={title}
        className={`${className} hidden dark:block`}
      />
    </>
  );
}
