import React from 'react';

export function ConcentricCirclesBg({
  cx = 340,
  cy = 20,
  showAccentDot = false,
  dotCx = 368,
  dotCy = 118,
}: {
  cx?: number;
  cy?: number;
  showAccentDot?: boolean;
  dotCx?: number;
  dotCy?: number;
}) {
  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <g fill="none" stroke="#FFFFFF" strokeOpacity="0.1" strokeWidth="1.5">
        <circle cx={cx} cy={cy} r="60" />
        <circle cx={cx} cy={cy} r="100" />
        <circle cx={cx} cy={cy} r="140" />
        <circle cx={cx} cy={cy} r="210" />
      </g>
      {showAccentDot && <circle cx={dotCx} cy={dotCy} r="6" fill="#FACC15" />}
    </svg>
  );
}

export function CircularProgressRing({
  percentage,
  size = 88,
}: {
  percentage: number;
  size?: number;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(percentage)));
  const radius = 34;
  const circumference = 2 * Math.PI * radius; // ~213.6
  const dash = (clamped / 100) * circumference;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 88 88"
      role="img"
      aria-label={`${clamped} percent delivered`}
      className="shrink-0"
    >
      <circle
        cx="44"
        cy="44"
        r={radius}
        fill="none"
        stroke="rgba(46,16,101,0.15)"
        strokeWidth="10"
      />
      <circle
        cx="44"
        cy="44"
        r={radius}
        fill="none"
        stroke="#2E1065"
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray={`${dash.toFixed(1)} ${circumference.toFixed(1)}`}
        transform="rotate(-90 44 44)"
        className="transition-all duration-500 ease-out"
      />
      <text
        x="44"
        y="49"
        textAnchor="middle"
        fontSize="16"
        fontWeight="800"
        fill="#2E1065"
        className="tabular-nums"
      >
        {clamped}%
      </text>
    </svg>
  );
}

export function RouteMapGraphic({
  targetX = 286,
  targetY = 50,
  heightClass = 'h-[190px]',
  compact = false,
}: {
  targetX?: number;
  targetY?: number;
  heightClass?: string;
  compact?: boolean;
}) {
  // Route path from store hub (60, 140) along orthogonal street grid to target
  const midX = 190;
  const roadY = 90;
  const pathD = compact
    ? `M 60 115 V 75 H ${midX} V ${targetY} H ${targetX}`
    : `M 60 140 V ${roadY} H ${midX} V ${targetY} H ${targetX}`;

  return (
    <svg
      viewBox={compact ? '0 0 350 150' : '0 0 350 190'}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className={`block w-full ${heightClass} bg-[#E7DFFB]`}
    >
      <g fill="#DDD6FE">
        <rect x="86" y="14" width="90" height="58" rx="10" />
        <rect x="206" y="14" width="70" height="58" rx="10" />
        <rect x="86" y={compact ? 92 : 104} width="90" height={compact ? 46 : 50} rx="10" />
        <rect x="296" y={compact ? 92 : 104} width="40" height={compact ? 46 : 50} rx="10" />
      </g>
      <g stroke="#FFFFFF" strokeWidth="12" fill="none">
        <path
          d={
            compact
              ? 'M0 75H350M60 0V150M190 0V150M286 0V150'
              : 'M0 90H350M60 0V190M190 0V190M286 0V190'
          }
        />
      </g>
      <path
        d={pathD}
        stroke="#4C1D95"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      {/* Store Hub Marker */}
      <rect
        x="50"
        y={compact ? 105 : 130}
        width="20"
        height="20"
        rx="6"
        fill="#2E1065"
      />
      {/* Drop Target Marker */}
      <circle cx={targetX} cy={targetY} r="24" fill="#FACC15" fillOpacity="0.35" />
      <circle cx={targetX} cy={targetY} r="13" fill="#FACC15" />
      <circle cx={targetX} cy={targetY} r="5" fill="#2E1065" />
    </svg>
  );
}
