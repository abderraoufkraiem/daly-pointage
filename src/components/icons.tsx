import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement> & { size?: number };
const base = (size = 24, props: IconProps) => ({ width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true, ...props });

/** A person walking toward an open door (arrival at the dormitory). */
export function PersonEnterIcon({ size, ...props }: IconProps) {
  return <svg {...base(size, props)}>
    <path d="M14 21V4a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v17" /><path d="M12 21h10" /><circle cx="17.5" cy="12" r=".6" fill="currentColor" />
    <circle cx="5" cy="5" r="1.8" /><path d="M5 8.5v5.5l-2 7" /><path d="M5 14l2 7" /><path d="M8.5 12H12" /><path d="m10.5 10 2 2-2 2" />
  </svg>;
}

/** A person walking away from a door (departure from the dormitory). */
export function PersonLeaveIcon({ size, ...props }: IconProps) {
  return <svg {...base(size, props)}>
    <path d="M3 21V4a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v17" /><path d="M2 21h10" /><circle cx="6.5" cy="12" r=".6" fill="currentColor" />
    <circle cx="19" cy="5" r="1.8" /><path d="M19 8.5v5.5l2 7" /><path d="M19 14l-2 7" /><path d="M12 12h3.5" /><path d="m13.5 10 2 2-2 2" />
  </svg>;
}

/** Filled ▶ — start of a break. */
export function PlayIcon({ size, ...props }: IconProps) { return <svg {...base(size, props)} fill="currentColor"><path d="M7 4.5v15a.8.8 0 0 0 1.2.7l12-7.5a.8.8 0 0 0 0-1.4l-12-7.5A.8.8 0 0 0 7 4.5z" /></svg>; }

/** Filled ■ — end of a break. */
export function StopIcon({ size, ...props }: IconProps) { return <svg {...base(size, props)} fill="currentColor"><rect x="5" y="5" width="14" height="14" rx="2" /></svg>; }

/** Minimal "DP" monogram used as the app logo. */
export function DpLogo({ size = 24 }: { size?: number }) { return <span className="dp-logo" style={{ fontSize: size * 0.62 }} aria-label="Daly Pointage">DP</span>; }
