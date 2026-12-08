import React, { useId } from 'react';

type Props = {
  label: string;
  value: number;
  displayValue: string;
  unit?: string;
  max: number;
  redZoneStart: number;
  overdrive?: boolean;
  jammed?: boolean;
  size?: 'sm' | 'md';
};

const START_ANGLE = -120;
const END_ANGLE = 120;
const SWEEP = END_ANGLE - START_ANGLE;

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number): { x: number; y: number } {
  // SVG 0deg を上（12時方向）にするため -90° オフセット
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const start = polarToCartesian(cx, cy, r, startDeg);
  const end = polarToCartesian(cx, cy, r, endDeg);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

export const PressureGauge: React.FC<Props> = ({
  label,
  value,
  displayValue,
  unit,
  max,
  redZoneStart,
  overdrive = false,
  jammed = false,
  size = 'md',
}) => {
  const uid = useId();
  const safeMax = max > 0 ? max : 1;
  const ratio = Math.max(0, Math.min(1, value / safeMax));
  const needleAngle = START_ANGLE + ratio * SWEEP;
  const redStartRatio = Math.max(0, Math.min(1, redZoneStart / safeMax));
  const redStartAngle = START_ANGLE + redStartRatio * SWEEP;
  const inRedZone = value >= redZoneStart;

  const cx = 80;
  const cy = 80;

  const ticks: { x1: number; y1: number; x2: number; y2: number; major: boolean; red: boolean }[] = [];
  const totalTicks = 24;
  for (let i = 0; i <= totalTicks; i++) {
    const t = i / totalTicks;
    const deg = START_ANGLE + t * SWEEP;
    const major = i % 4 === 0;
    const outer = polarToCartesian(cx, cy, 57, deg);
    const inner = polarToCartesian(cx, cy, major ? 47 : 52, deg);
    ticks.push({
      x1: inner.x,
      y1: inner.y,
      x2: outer.x,
      y2: outer.y,
      major,
      red: t >= redStartRatio,
    });
  }

  const tremorClass = jammed
    ? 'needle-jammed'
    : inRedZone || overdrive
      ? 'needle-high'
      : 'needle-idle';

  const bezelGradId = `bezel-${uid}`;
  const dialGradId = `dial-${uid}`;
  const glassGradId = `glass-${uid}`;

  return (
    <div
      className={`pressure-gauge pressure-gauge-${size} ${inRedZone || overdrive ? 'in-redzone' : ''} ${jammed ? 'is-jammed' : ''}`}
    >
      <div className="gauge-casing">
        <span className="gauge-screw gauge-screw-tl" aria-hidden="true" />
        <span className="gauge-screw gauge-screw-tr" aria-hidden="true" />
        <span className="gauge-screw gauge-screw-bl" aria-hidden="true" />
        <span className="gauge-screw gauge-screw-br" aria-hidden="true" />

        <svg viewBox="0 0 160 160" className="gauge-svg" aria-label={`${label} ${displayValue} ${unit ?? ''}`}>
          <defs>
            <linearGradient id={bezelGradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#e5be6d" />
              <stop offset="35%" stopColor="#9c7029" />
              <stop offset="70%" stopColor="#593b12" />
              <stop offset="100%" stopColor="#c79a44" />
            </linearGradient>
            <radialGradient id={dialGradId} cx="50%" cy="45%" r="55%">
              <stop offset="0%" stopColor="#262421" />
              <stop offset="75%" stopColor="#171513" />
              <stop offset="100%" stopColor="#0c0b0a" />
            </radialGradient>
            <linearGradient id={glassGradId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="rgba(255, 255, 255, 0.2)" />
              <stop offset="50%" stopColor="rgba(255, 255, 255, 0.03)" />
              <stop offset="100%" stopColor="rgba(255, 255, 255, 0)" />
            </linearGradient>
          </defs>

          {/* 外側真鍮ベゼル */}
          <circle cx={cx} cy={cy} r="75" fill={`url(#${bezelGradId})`} />
          <circle cx={cx} cy={cy} r="68" fill="#100f0e" />
          {/* 暗い文字盤 */}
          <circle cx={cx} cy={cy} r="64" fill={`url(#${dialGradId})`} stroke="#40382d" strokeWidth="1.5" />

          {/* 通常ゾーンの弧 */}
          <path
            d={describeArc(cx, cy, 52, START_ANGLE, redStartAngle)}
            fill="none"
            stroke="rgba(218, 178, 108, 0.25)"
            strokeWidth="5"
          />

          {/* レッドゾーンの弧 */}
          <path
            d={describeArc(cx, cy, 52, redStartAngle, END_ANGLE)}
            fill="none"
            stroke={inRedZone || overdrive ? '#ff4422' : 'rgba(220, 58, 38, 0.55)'}
            strokeWidth="6"
            strokeLinecap="round"
          />

          {/* 目盛り */}
          {ticks.map((t, idx) => (
            <line
              key={idx}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke={t.red ? '#ff5938' : t.major ? '#ecd09b' : 'rgba(236, 208, 155, 0.45)'}
              strokeWidth={t.major ? '2.2' : '1.1'}
              strokeLinecap="round"
            />
          ))}

          {/* 小型ニキシー風デジタル窓 */}
          <rect x="44" y="103" width="72" height="22" rx="4" fill="#090706" stroke="#6d5024" strokeWidth="1.2" />
          <text
            x="80"
            y="118"
            textAnchor="middle"
            className={`gauge-readout-text ${inRedZone || overdrive ? 'hot' : ''}`}
          >
            {displayValue}
            {unit ? ` ${unit}` : ''}
          </text>

          {/* 針（角度遷移＋圧力による微細な揺れ） */}
          <g transform={`translate(${cx}, ${cy}) rotate(${needleAngle})`} className="gauge-needle-pivot">
            <g className={tremorClass}>
              <polygon points="-3.2,10 0,-54 3.2,10" fill={inRedZone || overdrive ? '#ff542b' : '#e84d2c'} />
              <polygon points="-1.2,10 0,-54 1.2,10" fill="#ffb885" opacity="0.65" />
            </g>
          </g>

          {/* 中心キャップ */}
          <circle cx={cx} cy={cy} r="9" fill={`url(#${bezelGradId})`} stroke="#1a140b" strokeWidth="1.5" />
          <circle cx={cx} cy={cy} r="3.5" fill="#1b1814" />

          {/* ガラスの反射 */}
          <path d="M 24 58 A 60 60 0 0 1 136 58 A 65 44 0 0 0 24 58 Z" fill={`url(#${glassGradId})`} />
        </svg>
      </div>

      <div className="gauge-plate">{label}</div>
    </div>
  );
};
