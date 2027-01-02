import { cn } from '../../utils/cn.js';

export function Logo({ size = 24, showWordmark = true, className }) {
  return (
    <span className={cn('crums-logo', className)}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
      >
        <rect width="32" height="32" rx="7" fill="currentColor" />
        <path
          d="M20.5 11a6.8 6.8 0 1 0 0 10"
          stroke="var(--bg)"
          strokeWidth="2.6"
          strokeLinecap="square"
        />
        <circle cx="20.5" cy="16" r="2" fill="var(--bg)" />
      </svg>
      {showWordmark && <span className="crums-logo-wordmark">CRUMS</span>}
    </span>
  );
}
