import type { SVGProps } from 'react';

const P: Record<string, string> = {
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm9 16-4.35-4.35',
  clock: 'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
  bell: 'M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9zM10 20a2.2 2.2 0 0 0 4 0',
  menu: 'M4 7h16M4 12h16M4 17h16',
  heart: 'M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z',
  pin: 'M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  check: 'M5 12.5 10 17l9-10',
  shield: 'M12 3 4.5 6v5.5c0 4.6 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.9 7.5-9.5V6L12 3zm-3.2 9 2.3 2.3 4.3-4.6',
  compass: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm3.5 5.5-2 5-5 2 2-5 5-2z',
  receipt: 'M6 3h12v18l-3-2-3 2-3-2-3 2V3zm3 5h6M9 12h6',
  sprout: 'M12 21v-8m0 0C12 8 9 5 4 5c0 5 3 8 8 8zm0 0c0-4 2.5-7 7-7 0 4.5-2.5 7-7 7z',
  bookmark: 'M7 3h10v18l-5-4-5 4V3z',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  x: 'M6 6l12 12M18 6 6 18',
  snow: 'M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9',
  flame: 'M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.6 2.8-5.4 4-8.8 1.6 1.6 2 3.2 2 4.5 1-1 1.7-2.1 1.9-3.5 2.4 2 5.1 4.6 5.1 7.8 0 3.6-2.6 6.2-6.5 6.2z',
  box: 'M4 8l8-4 8 4v8l-8 4-8-4V8zm0 0 8 4m0 0 8-4m-8 4v8',
  alert: 'M12 4 2.5 20h19L12 4zm0 6v4m0 3v.01',
  chart: 'M4 20V10m6 10V4m6 16v-7m4 7H3',
  store: 'M4 10v10h16V10M3 10l2-6h14l2 6M3 10c0 1.7 1.3 3 3 3s3-1.3 3-3m0 0c0 1.7 1.3 3 3 3s3-1.3 3-3m0 0c0 1.7 1.3 3 3 3s3-1.3 3-3M10 20v-5h4v5',
  list: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 9a7 7 0 0 1 14 0',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm7.4-3a7.4 7.4 0 0 0-.1-1.3l2-1.6-2-3.4-2.4 1a7.5 7.5 0 0 0-2.2-1.3L14.4 3h-4l-.4 2.4a7.5 7.5 0 0 0-2.2 1.3l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.6l-2 1.6 2 3.4 2.4-1c.6.5 1.4 1 2.2 1.3l.4 2.4h4l.4-2.4c.8-.3 1.6-.8 2.2-1.3l2.4 1 2-3.4-2-1.6c.1-.4.1-.9.1-1.3z',
  arrowBack: 'M15 5l-7 7 7 7',
  star: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8L12 3.5z',
  copy: 'M8 8h11v11H8zM5 16V5h11',
  upload: 'M12 16V4m-5 5 5-5 5 5M4 20h16',
  download: 'M12 4v12m-5-5 5 5 5-5M4 20h16',
  refresh: 'M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7',
  pause: 'M8 5v14M16 5v14',
  play: 'M7 4.5v15L19 12 7 4.5z',
  trash: 'M5 7h14M10 7V4h4v3m-7 0 1 13h8l1-13',
  sparkle: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z',
  scale: 'M12 4v16M5 20h14M6 8h12M6 8l-3 6a3 3 0 0 0 6 0L6 8zm12 0-3 6a3 3 0 0 0 6 0l-3-6z',
  globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9z',
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
};

export type IconName = keyof typeof P;

export function Icon({ name, size = 20, solid, ...rest }: { name: IconName; size?: number; solid?: boolean } & SVGProps<SVGSVGElement>) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={solid ? "currentColor" : "none"} stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
      <path d={P[name]} />
    </svg>
  );
}

/** SaveBite mark: a leaf-shaped bite. Original artwork. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="30" fill="#9BCB3C" />
      <path d="M18 38c0-11 8-20 19-20 4.5 0 8.5 1.4 11 3.6-2.2-.2-4.4.5-6 2 3.6.6 6.4 3.6 6.4 7.6 0 7.5-7.6 12.8-16.4 12.8-8 0-14-2.6-14-6z" fill="#0F5B35" />
      <path d="M22 41c6-2 12-7 17-14" stroke="#9BCB3C" strokeWidth="2.6" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/** Decorative leaf sprig used in hero areas. */
export function LeafArt({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 200 200" fill="none" aria-hidden="true">
      <path d="M100 190C100 120 60 70 10 50c40-5 80 20 90 70 10-50 50-75 90-70-50 20-90 70-90 140z" fill="currentColor" />
    </svg>
  );
}
