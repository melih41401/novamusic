interface NovaLogoProps {
  compact?: boolean;
}

export function NovaLogo({compact = false}: NovaLogoProps) {
  return (
    <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        width="28"
        height="28"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="36" height="36" rx="9" className="fill-zinc-900 dark:fill-zinc-100" />
        <path
          d="M10.5 25.5V10.5H14.1L21.9 20.6V10.5H25.5V25.5H21.9L14.1 15.4V25.5H10.5Z"
          className="fill-blue-500"
        />
      </svg>
      {!compact && (
        <span className="font-display text-base font-bold tracking-tight text-zinc-950 dark:text-white whitespace-nowrap shrink-0">
          NOVA MUSIC
        </span>
      )}
    </div>
  );
}
