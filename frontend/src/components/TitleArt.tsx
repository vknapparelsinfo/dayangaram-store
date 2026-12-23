import React from 'react';

const GLYPHS: Record<string, [number, string]> = {
  D: [78, 'M0 0H60L78 18V80L58 100H0ZM26 22V78H45L52 71V29L45 22Z'],
  A: [81, 'M0 100L19 0H62L81 100H53L51 83H30L28 100ZM33 62H48L41 19H40Z'],
  Y: [78, 'M0 0H29L39 35L50 0H78L52 62V100H26V62Z'],
  N: [80, 'M0 0H26L55 50V0H80V100H55L25 49V100H0Z'],
  G: [79, 'M0 18L18 0H61L79 18V33H52V26L47 21H32L27 26V74L32 79H47L53 73V61H39V42H79V82L61 100H18L0 82Z'],
  R: [81, 'M0 0H61L78 17V50L64 64L81 100H51L37 68H27V100H0ZM27 22V47H46L52 41V28L46 22Z'],
  M: [100, 'M0 0H34L50 43L66 0H100V100H74V49L58 94H42L26 49V100H0Z'],
};

export const TitleArt: React.FC<{ className?: string }> = ({ className = 'word' }) => {
  let x = 0;
  const items: Array<{ x: number; d: string; key: string }> = [];
  'DAYANGARAM'.split('').forEach((c, idx) => {
    const [width, path] = GLYPHS[c];
    items.push({ x, d: path, key: `${c}-${idx}` });
    x += width + 5;
  });

  return (
    <svg
      className={className}
      role="img"
      aria-label="Dayangaram"
      viewBox={`0 0 ${x + 12} 100`}
      preserveAspectRatio="none"
    >
      <g transform="translate(16 0) skewX(-9)" fill="currentColor" fillRule="evenodd">
        {items.map((item) => (
          <path key={item.key} transform={`translate(${item.x} 0)`} d={item.d} />
        ))}
      </g>
    </svg>
  );
};

export const StarIcon: React.FC = () => (
  <svg className="star" viewBox="0 0 32 32" aria-hidden="true">
    <path
      fill="currentColor"
      d="M13 0h6v9l7-6 4 5-8 5h10v6H22l8 5-4 5-7-6v9h-6v-9l-7 6-4-5 8-5H0v-6h10L2 8l4-5 7 6z"
    />
  </svg>
);
