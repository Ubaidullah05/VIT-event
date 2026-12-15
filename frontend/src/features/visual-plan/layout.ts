import type { ResolvedPlan } from './types';

export const CHART = {
  pad: 28,
  markerR: 34,
  markerColW: 76,
  colGap: 18,
  timeIcon: 46,
  unitW: 30,
  unitH: 20,
  unitGap: 8,
  foodW: 110,
  lineH: 50,
  rowGap: 26,
  durationCell: 14,
  durationHeader: 8,
} as const;

export const STICKER = {
  pad: 28,
  gap: 24,
  tileW: 260,
  tileH: 300,
  markerR: 52,
  cutRadius: 18,
} as const;

export interface RowLayout {
  top: number;
  height: number;
  scheduleLines: number;
  durationRows: number;
}

export interface ChartLayout {
  width: number;
  height: number;
  rows: RowLayout[];
  markerX: number;
  scheduleX: number;
  durationX: number;
  scheduleWidth: number;
  durationColW: number;
  maxDoseUnits: number;
  hasFood: boolean;
  hasDuration: boolean;
}

export function computeChartLayout(plan: ResolvedPlan): ChartLayout {
  const maxDoseUnits = Math.max(
    1,
    ...plan.medications.map((medication) => medication.dose_units),
  );
  const hasFood = plan.medications.some((medication) =>
    medication.schedule.some((entry) => entry.food_relation !== 'none'),
  );
  const hasDuration = plan.medications.some(
    (medication) => typeof medication.duration_days === 'number',
  );

  const scheduleWidth =
    CHART.timeIcon +
    16 +
    maxDoseUnits * (CHART.unitW + CHART.unitGap) +
    (hasFood ? 16 + CHART.foodW : 0);

  const durationColW = hasDuration ? 7 * CHART.durationCell + 12 : 0;

  const markerX = CHART.pad + CHART.markerColW / 2;
  const scheduleX = CHART.pad + CHART.markerColW + CHART.colGap;
  const durationX = scheduleX + scheduleWidth + CHART.colGap;

  const width =
    CHART.pad * 2 +
    CHART.markerColW +
    CHART.colGap +
    scheduleWidth +
    (hasDuration ? CHART.colGap + durationColW : 0);

  let y = CHART.pad;
  const rows: RowLayout[] = [];

  plan.medications.forEach((medication, index) => {
    const scheduleLines = medication.schedule.length;
    const durationRows =
      typeof medication.duration_days === 'number'
        ? Math.ceil(medication.duration_days / 7)
        : 0;

    const contentHeight = Math.max(
      CHART.markerR * 2,
      scheduleLines * CHART.lineH,
      durationRows * CHART.durationCell + CHART.durationHeader + 8,
    );

    rows.push({
      top: y,
      height: contentHeight,
      scheduleLines,
      durationRows,
    });

    y += contentHeight;
    if (index < plan.medications.length - 1) {
      y += CHART.rowGap;
    }
  });

  const height = y + CHART.pad;

  return {
    width,
    height,
    rows,
    markerX,
    scheduleX,
    durationX,
    scheduleWidth,
    durationColW,
    maxDoseUnits,
    hasFood,
    hasDuration,
  };
}

export interface StickerSheetLayout {
  width: number;
  height: number;
  cols: number;
  rows: number;
  tiles: Array<{ x: number; y: number }>;
}

export function computeStickerSheetLayout(plan: ResolvedPlan): StickerSheetLayout {
  const cols = plan.medications.length <= 1 ? 1 : 2;
  const rows = Math.ceil(plan.medications.length / cols);
  const width =
    STICKER.pad * 2 + cols * STICKER.tileW + (cols - 1) * STICKER.gap;
  const height =
    STICKER.pad * 2 + rows * STICKER.tileH + (rows - 1) * STICKER.gap;

  const tiles: Array<{ x: number; y: number }> = [];
  plan.medications.forEach((_medication, index) => {
    const col = index % cols;
    const row = Math.floor(index / cols);
    tiles.push({
      x: STICKER.pad + col * (STICKER.tileW + STICKER.gap),
      y: STICKER.pad + row * (STICKER.tileH + STICKER.gap),
    });
  });

  return { width, height, cols, rows, tiles };
}
