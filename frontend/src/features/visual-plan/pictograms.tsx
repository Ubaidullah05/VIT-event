import { useId, type ReactElement } from 'react';
import type { MedicineIdentity, Pattern, Shape } from './identity';
import type { DoseUnit, FoodRelation, TimeOfDay } from './types';

function polygonPoints(radius: number, sides: number, rotation: number): string {
  const points: string[] = [];
  for (let index = 0; index < sides; index += 1) {
    const angle = rotation + (index * 2 * Math.PI) / sides;
    points.push(
      `${(radius * Math.cos(angle)).toFixed(3)},${(radius * Math.sin(angle)).toFixed(3)}`,
    );
  }
  return points.join(' ');
}

function shapeNode(
  shape: Shape,
  radius: number,
  fill: string,
  stroke: string,
  strokeWidth: number,
): ReactElement {
  switch (shape) {
    case 'circle':
      return (
        <circle
          r={radius}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
        />
      );
    case 'square':
      return (
        <rect
          x={-radius * 0.82}
          y={-radius * 0.82}
          width={radius * 1.64}
          height={radius * 1.64}
          rx={radius * 0.14}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
        />
      );
    case 'triangle':
      return (
        <polygon
          points={polygonPoints(radius, 3, -Math.PI / 2)}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />
      );
    case 'diamond':
      return (
        <polygon
          points={polygonPoints(radius, 4, -Math.PI / 2)}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />
      );
    case 'pentagon':
      return (
        <polygon
          points={polygonPoints(radius, 5, -Math.PI / 2)}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />
      );
    case 'hexagon':
      return (
        <polygon
          points={polygonPoints(radius, 6, 0)}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />
      );
  }
}

function patternNode(pattern: Pattern, radius: number): ReactElement | null {
  const white = '#ffffff';
  const opacity = 0.72;

  switch (pattern) {
    case 'solid':
      return null;
    case 'dots': {
      const step = radius * 0.42;
      const dots: ReactElement[] = [];
      for (let x = -radius; x <= radius; x += step) {
        for (let y = -radius; y <= radius; y += step) {
          dots.push(
            <circle
              key={`dot-${x}-${y}`}
              cx={x}
              cy={y}
              r={radius * 0.085}
              fill={white}
              opacity={opacity}
            />,
          );
        }
      }
      return <g>{dots}</g>;
    }
    case 'stripes': {
      const step = radius * 0.5;
      const lines: ReactElement[] = [];
      for (let x = -radius; x <= radius; x += step) {
        lines.push(
          <line
            key={`stripe-${x}`}
            x1={x}
            y1={-radius * 1.2}
            x2={x}
            y2={radius * 1.2}
            stroke={white}
            strokeWidth={radius * 0.13}
            opacity={opacity}
          />,
        );
      }
      return <g>{lines}</g>;
    }
    case 'crosshatch': {
      const step = radius * 0.5;
      const lines: ReactElement[] = [];
      for (let value = -radius; value <= radius; value += step) {
        lines.push(
          <line
            key={`v-${value}`}
            x1={value}
            y1={-radius * 1.2}
            x2={value}
            y2={radius * 1.2}
            stroke={white}
            strokeWidth={radius * 0.09}
            opacity={opacity}
          />,
        );
        lines.push(
          <line
            key={`h-${value}`}
            x1={-radius * 1.2}
            y1={value}
            x2={radius * 1.2}
            y2={value}
            stroke={white}
            strokeWidth={radius * 0.09}
            opacity={opacity}
          />,
        );
      }
      return <g>{lines}</g>;
    }
    case 'rings':
      return (
        <g fill="none" stroke={white} opacity={opacity}>
          <circle r={radius * 0.3} strokeWidth={radius * 0.1} />
          <circle r={radius * 0.58} strokeWidth={radius * 0.1} />
          <circle r={radius * 0.86} strokeWidth={radius * 0.1} />
        </g>
      );
  }
}

/**
 * The patient-facing medicine marker: geometric shape + colour + internal
 * pattern. The same component renders the chart marker and the package sticker.
 */
export function IdentityMarker({
  identity,
  cx,
  cy,
  r,
  scope,
}: {
  identity: MedicineIdentity;
  cx: number;
  cy: number;
  r: number;
  scope: string;
}): ReactElement {
  const clipId = `${scope}-clip-${identity.key}`;
  return (
    <>
      <defs>
        <clipPath id={clipId}>
          {shapeNode(identity.shape, r, '#000000', 'none', 0)}
        </clipPath>
      </defs>
      <g transform={`translate(${cx} ${cy})`}>
        <g clipPath={`url(#${clipId})`}>
          {shapeNode(identity.shape, r, identity.color, 'none', 0)}
          {patternNode(identity.pattern, r)}
        </g>
        {shapeNode(
          identity.shape,
          r,
          'none',
          '#111827',
          Math.max(2, r * 0.09),
        )}
      </g>
    </>
  );
}

/**
 * Neutral whole-unit pictogram used for dose quantity. Repeated, never a number.
 */
export function UnitIcon({
  unit,
  cx,
  cy,
  scale = 1,
}: {
  unit: DoseUnit;
  cx: number;
  cy: number;
  scale?: number;
}): ReactElement {
  if (unit === 'capsule') {
    return (
      <g transform={`translate(${cx} ${cy}) scale(${scale})`}>
        <path d="M0 -7 H7 A7 7 0 0 1 7 7 H0 Z" fill="#cbd5e1" />
        <rect
          x={-14}
          y={-7}
          width={28}
          height={14}
          rx={7}
          fill="none"
          stroke="#1f2937"
          strokeWidth={2.2}
        />
        <line
          x1={0}
          y1={-7}
          x2={0}
          y2={7}
          stroke="#1f2937"
          strokeWidth={2}
        />
      </g>
    );
  }

  return (
    <g transform={`translate(${cx} ${cy}) scale(${scale})`}>
      <circle r={11} fill="#ffffff" stroke="#1f2937" strokeWidth={2.2} />
      <circle r={5.5} fill="none" stroke="#94a3b8" strokeWidth={1.8} />
    </g>
  );
}

function starPath(cx: number, cy: number, outer: number, inner: number): string {
  const points: string[] = [];
  for (let index = 0; index < 8; index += 1) {
    const radius = index % 2 === 0 ? outer : inner;
    const angle = (index * Math.PI) / 4 - Math.PI / 2;
    points.push(
      `${(cx + radius * Math.cos(angle)).toFixed(2)},${(
        cy +
        radius * Math.sin(angle)
      ).toFixed(2)}`,
    );
  }
  return points.join(' ');
}

/**
 * Visual time-of-day symbols. Shape and ray direction carry the meaning so the
 * cue is not colour-dependent.
 */
export function TimeIcon({
  time,
  cx,
  cy,
}: {
  time: TimeOfDay;
  cx: number;
  cy: number;
}): ReactElement {
  const rawId = useId();
  const maskId = `moon-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  if (time === 'morning') {
    return (
      <g transform={`translate(${cx} ${cy})`}>
        <line
          x1={-20}
          y1={12}
          x2={20}
          y2={12}
          stroke="#1f2937"
          strokeWidth={2.5}
          strokeLinecap="round"
        />
        <path
          d="M -11 12 A 11 11 0 0 1 11 12 Z"
          fill="#f59e0b"
          stroke="#1f2937"
          strokeWidth={2}
          strokeLinejoin="round"
        />
        <g stroke="#1f2937" strokeWidth={2.2} strokeLinecap="round">
          <line x1={-16} y1={2} x2={-20} y2={-5} />
          <line x1={-9} y1={-2} x2={-11} y2={-9} />
          <line x1={0} y1={-4} x2={0} y2={-12} />
          <line x1={9} y1={-2} x2={11} y2={-9} />
          <line x1={16} y1={2} x2={20} y2={-5} />
        </g>
      </g>
    );
  }

  if (time === 'midday') {
    const rays = [0, 45, 90, 135, 180, 225, 270, 315];
    return (
      <g transform={`translate(${cx} ${cy})`}>
        <circle
          cx={0}
          cy={-2}
          r={9}
          fill="#f59e0b"
          stroke="#1f2937"
          strokeWidth={2}
        />
        <g stroke="#1f2937" strokeWidth={2.2} strokeLinecap="round">
          {rays.map((degrees) => {
            const angle = (degrees * Math.PI) / 180;
            return (
              <line
                key={`ray-${degrees}`}
                x1={Math.cos(angle) * 12}
                y1={-2 + Math.sin(angle) * 12}
                x2={Math.cos(angle) * 18}
                y2={-2 + Math.sin(angle) * 18}
              />
            );
          })}
        </g>
        <line
          x1={-18}
          y1={20}
          x2={-6}
          y2={20}
          stroke="#1f2937"
          strokeWidth={2.2}
          strokeLinecap="round"
        />
        <line
          x1={6}
          y1={20}
          x2={18}
          y2={20}
          stroke="#1f2937"
          strokeWidth={2.2}
          strokeLinecap="round"
        />
      </g>
    );
  }

  if (time === 'evening') {
    return (
      <g transform={`translate(${cx} ${cy})`}>
        <line
          x1={-20}
          y1={8}
          x2={20}
          y2={8}
          stroke="#1f2937"
          strokeWidth={2.5}
          strokeLinecap="round"
        />
        <path
          d="M -11 8 A 11 11 0 0 0 11 8 Z"
          fill="#f59e0b"
          stroke="#1f2937"
          strokeWidth={2}
          strokeLinejoin="round"
        />
        <g stroke="#1f2937" strokeWidth={2.2} strokeLinecap="round">
          <line x1={-16} y1={14} x2={-20} y2={20} />
          <line x1={-9} y1={17} x2={-11} y2={23} />
          <line x1={0} y1={18} x2={0} y2={25} />
          <line x1={9} y1={17} x2={11} y2={23} />
          <line x1={16} y1={14} x2={20} y2={20} />
        </g>
      </g>
    );
  }

  return (
    <g transform={`translate(${cx} ${cy})`}>
      <defs>
        <mask id={maskId}>
          <rect x={-24} y={-24} width={48} height={48} fill="#000000" />
          <circle cx={-3} cy={-2} r={12} fill="#ffffff" />
          <circle cx={5} cy={-6} r={10.5} fill="#000000" />
        </mask>
      </defs>
      <circle
        cx={-3}
        cy={-2}
        r={12}
        fill="#facc15"
        stroke="#1f2937"
        strokeWidth={1.6}
        mask={`url(#${maskId})`}
      />
      <polygon points={starPath(-16, -12, 5, 2)} fill="#facc15" stroke="#1f2937" strokeWidth={1} />
      <polygon points={starPath(11, -15, 4, 1.6)} fill="#facc15" stroke="#1f2937" strokeWidth={1} />
      <polygon points={starPath(14, 8, 3.5, 1.4)} fill="#facc15" stroke="#1f2937" strokeWidth={1} />
    </g>
  );
}

function PlateGlyph({ cx, cy }: { cx: number; cy: number }): ReactElement {
  return (
    <g transform={`translate(${cx} ${cy})`}>
      <circle r={9} fill="#ffffff" stroke="#1f2937" strokeWidth={2} />
      <circle r={5} fill="none" stroke="#94a3b8" strokeWidth={1.6} />
    </g>
  );
}

function PillGlyph({ cx, cy }: { cx: number; cy: number }): ReactElement {
  return (
    <g transform={`translate(${cx} ${cy}) rotate(-25)`}>
      <path d="M0 -5 H5 A5 5 0 0 1 5 5 H0 Z" fill="#cbd5e1" />
      <rect
        x={-10}
        y={-5}
        width={20}
        height={10}
        rx={5}
        fill="none"
        stroke="#1f2937"
        strokeWidth={2}
      />
      <line x1={0} y1={-5} x2={0} y2={5} stroke="#1f2937" strokeWidth={1.8} />
    </g>
  );
}

function ArrowGlyph({ x1, x2, y }: { x1: number; x2: number; y: number }): ReactElement {
  return (
    <g>
      <line
        x1={x1}
        y1={y}
        x2={x2 - 5}
        y2={y}
        stroke="#1f2937"
        strokeWidth={2.4}
        strokeLinecap="round"
      />
      <polygon
        points={`${x2 - 7},${y - 4} ${x2},${y} ${x2 - 7},${y + 4}`}
        fill="#1f2937"
      />
    </g>
  );
}

/**
 * Pictorial food relationship sequence. Only rendered when the prescription
 * explicitly states before / with / after food.
 */
export function FoodSequence({
  relation,
  cx,
  cy,
}: {
  relation: FoodRelation;
  cx: number;
  cy: number;
}): ReactElement | null {
  if (relation === 'none') return null;

  return (
    <g transform={`translate(${cx} ${cy})`}>
      {relation === 'before' && (
        <>
          <PillGlyph cx={-30} cy={0} />
          <ArrowGlyph x1={-16} x2={6} y={0} />
          <PlateGlyph cx={22} cy={0} />
        </>
      )}
      {relation === 'after' && (
        <>
          <PlateGlyph cx={-30} cy={0} />
          <ArrowGlyph x1={-16} x2={6} y={0} />
          <PillGlyph cx={22} cy={0} />
        </>
      )}
      {relation === 'with' && (
        <>
          <PlateGlyph cx={-18} cy={-2} />
          <PillGlyph cx={18} cy={-2} />
          <path
            d="M -28 12 L -28 17 L 28 17 L 28 12"
            fill="none"
            stroke="#1f2937"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </>
      )}
    </g>
  );
}

/**
 * Duration as countable day markers (one filled dot per day, grouped by week).
 * Rendered only when a verified, representable duration exists.
 */
export function DurationGrid({
  days,
  x,
  y,
}: {
  days: number;
  x: number;
  y: number;
}): ReactElement {
  const cols = 7;
  const cell = 14;
  const header = 8;
  const rows = Math.ceil(days / 7);
  const frameWidth = cols * cell + 8;
  const frameHeight = header + rows * cell + 8;

  const dots: ReactElement[] = [];
  for (let day = 0; day < days; day += 1) {
    const col = day % cols;
    const row = Math.floor(day / cols);
    dots.push(
      <circle
        key={`day-${day}`}
        cx={x + 4 + col * cell + cell / 2}
        cy={y + header + 4 + row * cell + cell / 2}
        r={4}
        fill="#1f2937"
      />,
    );
  }

  return (
    <g>
      <rect
        x={x}
        y={y}
        width={frameWidth}
        height={frameHeight}
        rx={6}
        fill="#ffffff"
        stroke="#1f2937"
        strokeWidth={1.5}
      />
      <line
        x1={x + 4}
        y1={y + header}
        x2={x + frameWidth - 4}
        y2={y + header}
        stroke="#cbd5e1"
        strokeWidth={1.5}
      />
      <circle
        cx={x + frameWidth * 0.3}
        cy={y}
        r={3}
        fill="#ffffff"
        stroke="#1f2937"
        strokeWidth={1.5}
      />
      <circle
        cx={x + frameWidth * 0.7}
        cy={y}
        r={3}
        fill="#ffffff"
        stroke="#1f2937"
        strokeWidth={1.5}
      />
      {dots}
    </g>
  );
}
