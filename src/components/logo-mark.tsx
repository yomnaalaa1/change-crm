import type { Academy } from '@/lib/ids';

const COLORS = {
  change: { tile: '#0B1F4B', glyph: '#FFFFFF', accent: '#4C7DFF' },
  xfit: { tile: '#0A0A0A', glyph: '#FFFFFF', accent: '#FF2E93' },
} as const;

interface LogoMarkProps {
  academy: Academy;
  size?: number;
  className?: string;
}

/** App logo: a bold letter (C for Change, X for X Fit) on a tilted tile with an offset colour block. */
export function LogoMark({ academy, size = 38, className }: LogoMarkProps) {
  const isChange = academy === 'change';
  const c = isChange ? COLORS.change : COLORS.xfit;
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      role="img"
      aria-label={isChange ? 'Change logo' : 'X Fit logo'}
      className={className}
    >
      <rect x="12" y="14" width="84" height="84" rx="24" fill={c.accent} />
      <g transform="rotate(-7 50 50)">
        <rect x="4" y="4" width="84" height="84" rx="24" fill={c.tile} />
        <g
          transform="translate(-4 -4)"
          fill="none"
          stroke={c.glyph}
          strokeWidth="15"
          strokeLinecap="round"
        >
          {isChange ? (
            <path d="M70 31 A26 26 0 1 0 70 69" />
          ) : (
            <>
              <path d="M31 31 L69 69" />
              <path d="M69 31 L31 69" />
            </>
          )}
        </g>
      </g>
    </svg>
  );
}
