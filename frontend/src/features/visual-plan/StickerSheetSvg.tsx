import { forwardRef, type ReactElement } from 'react';
import { STICKER, computeStickerSheetLayout } from './layout';
import { IdentityMarker, TimeIcon, UnitIcon } from './pictograms';
import type { ResolvedMedication, ResolvedPlan } from './types';

const UNIT_STEP = 34;
const TIME_STEP = 50;

/**
 * One visual-only package sticker. The identity marker is identical to the
 * chart marker; the unit and time rows reinforce the matching aid.
 */
export function StickerTileContent({
  medication,
  x,
  y,
  scope,
}: {
  medication: ResolvedMedication;
  x: number;
  y: number;
  scope: string;
}): ReactElement {
  const centerX = x + STICKER.tileW / 2;
  const markerY = y + 96;
  const unitY = y + 198;
  const timeY = y + 258;

  const unitFirstCenter =
    centerX - ((medication.dose_units - 1) * UNIT_STEP) / 2;
  const timeFirstCenter =
    centerX - ((medication.schedule.length - 1) * TIME_STEP) / 2;

  return (
    <g>
      <rect
        x={x + 1.5}
        y={y + 1.5}
        width={STICKER.tileW - 3}
        height={STICKER.tileH - 3}
        rx={STICKER.cutRadius}
        fill="#ffffff"
        stroke="#9ca3af"
        strokeWidth={1.5}
        strokeDasharray="10 7"
      />

      <IdentityMarker
        identity={medication.identity}
        cx={centerX}
        cy={markerY}
        r={STICKER.markerR}
        scope={scope}
      />

      {Array.from({ length: medication.dose_units }).map((_unused, index) => (
        <UnitIcon
          key={`unit-${index}`}
          unit={medication.dose_unit}
          cx={unitFirstCenter + index * UNIT_STEP}
          cy={unitY}
          scale={1.2}
        />
      ))}

      {medication.schedule.map((entry, index) => (
        <TimeIcon
          key={`time-${index}`}
          time={entry.time_of_day}
          cx={timeFirstCenter + index * TIME_STEP}
          cy={timeY}
        />
      ))}
    </g>
  );
}

export interface StickerSheetSvgProps {
  plan: ResolvedPlan;
  scope?: string;
}

/**
 * Printable, text-free sticker sheet with one matching sticker per medicine.
 */
export const StickerSheetSvg = forwardRef<SVGSVGElement, StickerSheetSvgProps>(
  function StickerSheetSvg({ plan, scope = 'sticker' }, ref): ReactElement {
    const layout = computeStickerSheetLayout(plan);

    return (
      <svg
        ref={ref}
        xmlns="http://www.w3.org/2000/svg"
        width={layout.width}
        height={layout.height}
        viewBox={`0 0 ${layout.width} ${layout.height}`}
        role="img"
        aria-hidden="true"
      >
        <rect
          x={0}
          y={0}
          width={layout.width}
          height={layout.height}
          fill="#ffffff"
        />
        {plan.medications.map((medication, index) => {
          const tile = layout.tiles[index];
          return (
            <StickerTileContent
              key={medication.medicine_id}
              medication={medication}
              x={tile.x}
              y={tile.y}
              scope={`${scope}-t${index}`}
            />
          );
        })}
      </svg>
    );
  },
);

/**
 * A single sticker rendered as its own SVG, used for the physical package demo.
 */
export function StickerTileSvg({
  medication,
  scope,
}: {
  medication: ResolvedMedication;
  scope: string;
}): ReactElement {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={STICKER.tileW}
      height={STICKER.tileH}
      viewBox={`0 0 ${STICKER.tileW} ${STICKER.tileH}`}
      role="img"
      aria-hidden="true"
    >
      <rect
        x={0}
        y={0}
        width={STICKER.tileW}
        height={STICKER.tileH}
        fill="#ffffff"
      />
      <StickerTileContent medication={medication} x={0} y={0} scope={scope} />
    </svg>
  );
}
