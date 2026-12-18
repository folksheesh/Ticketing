/*
 * Flat, ink-outlined illustrations in the poster style of the site.
 * All colours come from CSS variables so a section can recolour them.
 */
import type { CSSProperties, ReactNode, SVGProps } from 'react';

type Props = SVGProps<SVGSVGElement> & { style?: CSSProperties };

const INK = 'var(--ink, #170f2e)';

export function Microphone(props: Props) {
  return (
    <svg viewBox="0 0 200 520" fill="none" aria-hidden="true" {...props}>
      <defs>
        <pattern id="mic-mesh" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="10" height="10" fill="var(--mic-head, #d9d4e8)" />
          <path d="M0 0H10M0 0V10" stroke={INK} strokeOpacity=".45" strokeWidth="1.6" />
        </pattern>
      </defs>
      {/* hard shadow */}
      <g transform="translate(12 12)" fill={INK} opacity=".9">
        <circle cx="100" cy="92" r="78" />
        <path d="M52 170h96l-22 300a26 26 0 0 1-52 0z" />
      </g>
      {/* body */}
      <path d="M52 170h96l-22 300a26 26 0 0 1-52 0z" fill="var(--mic-body, #ff4f9a)" stroke={INK} strokeWidth="6" strokeLinejoin="round" />
      <path d="M72 186l-4 270" stroke="#fff" strokeOpacity=".55" strokeWidth="8" strokeLinecap="round" />
      {/* ring */}
      <rect x="44" y="160" width="112" height="34" rx="10" fill="var(--mic-ring, #ffd23f)" stroke={INK} strokeWidth="6" />
      {/* switch */}
      <rect x="88" y="250" width="24" height="44" rx="8" fill={INK} />
      <rect x="93" y="256" width="14" height="16" rx="4" fill="var(--mic-ring, #ffd23f)" />
      {/* head */}
      <circle cx="100" cy="92" r="78" fill="url(#mic-mesh)" stroke={INK} strokeWidth="6" />
      <path d="M40 92h120" stroke={INK} strokeWidth="6" />
      <path d="M58 52a62 62 0 0 1 40-26" stroke="#fff" strokeWidth="10" strokeLinecap="round" />
    </svg>
  );
}

/** The NEO20 company logo (transparent PNG in /public). */
export const LOGO_SRC = '/neo20-logo.png';

/**
 * The logo on a cream disc with an ink outline, so its blue ring stays
 * readable on violet, pink and dark backgrounds alike.
 */
export function LogoBadge({ className = '', alt = 'NEO20', style }: { className?: string; alt?: string; style?: CSSProperties }) {
  return (
    <span className={`logo-badge ${className}`} style={style}>
      <img src={LOGO_SRC} alt={alt} draggable={false} />
    </span>
  );
}

/** A record whose label is the NEO20 logo. */
export function Vinyl(props: Props) {
  return (
    <svg viewBox="0 0 400 400" aria-hidden="true" {...props}>
      <circle cx="200" cy="200" r="196" fill={INK} />
      {Array.from({ length: 14 }, (_, i) => (
        <circle key={i} cx="200" cy="200" r={184 - i * 8} fill="none" stroke="#fff" strokeOpacity={i % 3 === 0 ? 0.14 : 0.06} strokeWidth="1.5" />
      ))}
      <path d="M200 10a190 190 0 0 1 150 72" stroke="#fff" strokeOpacity=".22" strokeWidth="18" fill="none" strokeLinecap="round" />
      <path d="M50 318a190 190 0 0 0 60 52" stroke="#fff" strokeOpacity=".12" strokeWidth="14" fill="none" strokeLinecap="round" />
      <circle cx="200" cy="200" r="76" fill="var(--vinyl-label, #fff4e2)" />
      <circle cx="200" cy="200" r="76" fill="none" stroke="var(--pink, #ff4f9a)" strokeWidth="6" />
      <image href={LOGO_SRC} x="140" y="140" width="120" height="120" />
    </svg>
  );
}

export function Cassette(props: Props) {
  const reel = (cx: number) => (
    <g className="cassette-reel">
      <circle cx={cx} cy="150" r="30" fill="var(--paper, #fff4e2)" stroke={INK} strokeWidth="5" />
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <rect key={a} x={cx - 4} y="124" width="8" height="14" rx="2" fill={INK} transform={`rotate(${a} ${cx} 150)`} />
      ))}
      <circle cx={cx} cy="150" r="9" fill={INK} />
    </g>
  );
  return (
    <svg viewBox="0 0 420 270" fill="none" aria-hidden="true" {...props}>
      <rect x="22" y="22" width="390" height="240" rx="22" fill={INK} />
      <rect x="10" y="10" width="390" height="240" rx="22" fill="var(--tape-body, #5b2bf0)" stroke={INK} strokeWidth="6" />
      <rect x="40" y="34" width="330" height="150" rx="12" fill="var(--tape-label, #fff4e2)" stroke={INK} strokeWidth="5" />
      <rect x="40" y="34" width="330" height="34" rx="12" fill="var(--tape-stripe, #ff4f9a)" />
      <text x="58" y="61" fontFamily="Anton, Impact, sans-serif" fontSize="22" fill={INK}>NEO20 · MIXTAPE</text>
      <rect x="100" y="112" width="210" height="76" rx="38" fill={INK} />
      {reel(150)}
      {reel(260)}
      <path d="M180 150h50" stroke="#7a5b3a" strokeWidth="10" />
      <path d="M90 250l24-46h182l24 46" fill="var(--tape-stripe, #ff4f9a)" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      {[130, 175, 235, 280].map((x) => <circle key={x} cx={x} cy="230" r="7" fill={INK} />)}
    </svg>
  );
}

export function DiscoBall(props: Props) {
  const tiles = [];
  for (let row = 0; row < 12; row++) {
    for (let col = 0; col < 12; col++) {
      const light = (row * 7 + col * 3) % 5;
      const fills = ['#ffffff', '#e8e3f7', '#c9c0ea', '#a497d6', 'var(--disco-pop, #3ef0c8)'];
      tiles.push(<rect key={`${row}-${col}`} x={40 + col * 27} y={70 + row * 27} width="25" height="25" fill={fills[light]} />);
    }
  }
  return (
    <svg viewBox="0 0 400 440" fill="none" aria-hidden="true" {...props}>
      <defs>
        <clipPath id="disco-clip"><circle cx="200" cy="232" r="160" /></clipPath>
      </defs>
      <path d="M200 0v72" stroke={INK} strokeWidth="6" />
      <rect x="182" y="58" width="36" height="22" rx="4" fill={INK} />
      <circle cx="212" cy="244" r="160" fill={INK} />
      <g clipPath="url(#disco-clip)">
        <rect x="40" y="70" width="320" height="330" fill={INK} />
        {tiles}
      </g>
      <circle cx="200" cy="232" r="160" stroke={INK} strokeWidth="6" />
      <path d="M128 140l14 30 30 14-30 14-14 30-14-30-30-14 30-14z" fill="#fff" />
    </svg>
  );
}

export function Note({ double = false, ...props }: Props & { double?: boolean }) {
  return double ? (
    <svg viewBox="0 0 120 120" aria-hidden="true" {...props}>
      <path d="M36 96V24l70-14v70" fill="none" stroke="currentColor" strokeWidth="10" strokeLinejoin="round" />
      <path d="M36 24l70-14v18l-70 14z" fill="currentColor" />
      <ellipse cx="24" cy="96" rx="18" ry="14" transform="rotate(-20 24 96)" fill="currentColor" />
      <ellipse cx="94" cy="82" rx="18" ry="14" transform="rotate(-20 94 82)" fill="currentColor" />
    </svg>
  ) : (
    <svg viewBox="0 0 90 120" aria-hidden="true" {...props}>
      <path d="M44 98V10c12 18 34 20 34 44" fill="none" stroke="currentColor" strokeWidth="10" strokeLinecap="round" />
      <ellipse cx="30" cy="98" rx="20" ry="15" transform="rotate(-20 30 98)" fill="currentColor" />
    </svg>
  );
}

export function Sparkle(props: Props) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" {...props}>
      <path d="M50 0c4 30 16 42 50 50-34 8-46 20-50 50-4-30-16-42-50-50 34-8 46-20 50-50z" fill="currentColor" />
    </svg>
  );
}

/** A starburst sticker with text set on it. */
export function Burst({ children, ...props }: Props & { children?: ReactNode }) {
  const points = Array.from({ length: 32 }, (_, i) => {
    const a = (i / 32) * Math.PI * 2;
    const r = i % 2 === 0 ? 100 : 84;
    return `${100 + Math.cos(a) * r},${100 + Math.sin(a) * r}`;
  }).join(' ');
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true" {...props}>
      <polygon points={points} fill="var(--burst, #ffd23f)" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      {children}
    </svg>
  );
}

/** Text running round a circle: the classic spinning badge. */
export function CircleText({ text, ...props }: Props & { text: string }) {
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true" {...props}>
      <defs>
        <path id="circle-text-path" d="M100 100m-78 0a78 78 0 1 1 156 0a78 78 0 1 1-156 0" />
      </defs>
      <circle cx="100" cy="100" r="98" fill="var(--badge, #ffd23f)" stroke={INK} strokeWidth="4" />
      <text fontFamily="Space Grotesk, sans-serif" fontWeight="700" fontSize="17" letterSpacing="3.2" fill={INK}>
        <textPath href="#circle-text-path">{text}</textPath>
      </text>
    </svg>
  );
}

/** A steaming bowl with chopsticks: the lunch break. */
export function Bowl(props: Props) {
  return (
    <svg viewBox="0 0 400 380" fill="none" aria-hidden="true" {...props}>
      <g className="bowl-steam" stroke={INK} strokeWidth="9" strokeLinecap="round">
        <path d="M140 94c-20-20 20-36 0-62" />
        <path d="M200 86c-20-20 20-36 0-62" />
        <path d="M260 94c-20-20 20-36 0-62" />
      </g>
      <path transform="translate(12 12)" d="M30 170h340c0 100-64 190-170 190S30 270 30 170z" fill={INK} />
      <path d="M30 170h340c0 100-64 190-170 190S30 270 30 170z" fill="var(--bowl, #fff4e2)" stroke={INK} strokeWidth="6" strokeLinejoin="round" />
      <path d="M52 232c70 26 226 26 296 0" stroke="var(--bowl-band, #ff4f9a)" strokeWidth="14" strokeLinecap="round" />
      <path d="M52 170c8-62 70-92 148-92s140 30 148 92z" fill="var(--bowl-food, #ffd23f)" stroke={INK} strokeWidth="6" strokeLinejoin="round" />
      <circle cx="148" cy="132" r="22" fill="var(--pink, #ff4f9a)" stroke={INK} strokeWidth="5" />
      <circle cx="252" cy="124" r="18" fill="var(--mint, #3ef0c8)" stroke={INK} strokeWidth="5" />
      <circle cx="204" cy="106" r="12" fill="var(--paper, #fff4e2)" stroke={INK} strokeWidth="5" />
      <path d="M52 170h296" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <g stroke={INK} strokeWidth="9" strokeLinecap="round">
        <path d="M270 14L356 128" />
        <path d="M298 6L380 112" />
      </g>
    </svg>
  );
}
