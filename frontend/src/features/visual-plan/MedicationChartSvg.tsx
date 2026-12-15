import { forwardRef, type ReactElement } from 'react';
import { CHART, computeChartLayout } from './layout';
import {
  DurationGrid,
  FoodSequence,
  IdentityMarker,
  TimeIcon,
  UnitIcon,
} from './pictograms';
import type { ResolvedPlan } from './types';

export interface MedicationChartSvgProps {
  plan: ResolvedPlan;
  scope?: string;
}

/**
 * Text-free patient medication chart. Every visible element is geometry:
 * no <text>, no <title>, no <desc>, no numeric labels.
 */
export const MedicationChartSvg = forwardRef<
  SVGSVGElement,
  MedicationChartSvgProps
>(function MedicationChartSvg({ plan, scope = 'chart' }, ref): ReactElement {
  const layout = computeChartLayout(plan);
  const { width, height } = layout;

  return (
    <svg
      ref={ref}
      xmlns="http://www.w3.org/2000/svg"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-hidden="true"
    >
      <rect x={0} y={0} width={width} height={height} fill="#ffffff" />

      {plan.medications.map((medication, index) => {
        const row = layout.rows[index];
        const markerCenterY = row.top + CHART.markerR;
        const separatorY = row.top + row.height + CHART.rowGap / 2;
        const unitsStart = layout.scheduleX + CHART.timeIcon + 16;
        const foodCenterX =
          unitsStart +
          layout.maxDoseUnits * (CHART.unitW + CHART.unitGap) +
          16 +
          CHART.foodW / 2;

        return (
          <g key={medication.medicine_id}>
            {index < plan.medications.length - 1 && (
              <line
                x1={CHART.pad}
                y1={separatorY}
                x2={width - CHART.pad}
                y2={separatorY}
                stroke="#e5e7eb"
                strokeWidth={1.5}
              />
            )}

            <IdentityMarker
              identity={medication.identity}
              cx={layout.markerX}
              cy={markerCenterY}
              r={CHART.markerR}
              scope={`${scope}-m${index}`}
            />

            {medication.schedule.map((entry, scheduleIndex) => {
              const lineTop = row.top + scheduleIndex * CHART.lineH;
              const centerY = lineTop + CHART.lineH / 2;

              return (
                <g key={`${medication.medicine_id}-s${scheduleIndex}`}>
                  <TimeIcon
                    time={entry.time_of_day}
                    cx={layout.scheduleX + CHART.timeIcon / 2}
                    cy={centerY}
                  />

                  {Array.from({ length: medication.dose_units }).map(
                    (_unused, unitIndex) => (
                      <UnitIcon
                        key={`unit-${unitIndex}`}
                        unit={medication.dose_unit}
                        cx={
                          unitsStart +
                          unitIndex * (CHART.unitW + CHART.unitGap) +
                          CHART.unitW / 2
                        }
                        cy={centerY}
                      />
                    ),
                  )}

                  {entry.food_relation !== 'none' && (
                    <FoodSequence
                      relation={entry.food_relation}
                      cx={foodCenterX}
                      cy={centerY}
                    />
                  )}
                </g>
              );
            })}

            {typeof medication.duration_days === 'number' && (
              <DurationGrid
                days={medication.duration_days}
                x={layout.durationX}
                y={row.top + 4}
              />
            )}
          </g>
        );
      })}
    </svg>
  );
});
