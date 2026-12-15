export const SHAPES = [
  'circle',
  'triangle',
  'square',
  'diamond',
  'hexagon',
  'pentagon',
] as const;

export const PATTERNS = [
  'solid',
  'dots',
  'stripes',
  'crosshatch',
  'rings',
] as const;

/**
 * High-contrast, print-friendly palette. Colour is never the only cue: every
 * identity also carries a distinct shape and an internal pattern.
 */
export const COLORS = [
  '#1565c0',
  '#ef6c00',
  '#6a1b9a',
  '#00695c',
  '#ad1457',
  '#827717',
  '#5d4037',
  '#00838f',
] as const;

export type Shape = (typeof SHAPES)[number];
export type Pattern = (typeof PATTERNS)[number];

export interface MedicineIdentity {
  medicine_id: string;
  shape: Shape;
  pattern: Pattern;
  color: string;
  colorIndex: number;
  /** Stable, id-safe key: shape-pattern-colorIndex */
  key: string;
}

function fnv1a(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
}

function lcm(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return Math.abs(a * b) / gcd(a, b);
}

/**
 * How many medications can receive a mathematically unique
 * shape + pattern + colour combination before the diagonal traversal repeats.
 */
export const IDENTITY_CAPACITY = lcm(
  lcm(SHAPES.length, PATTERNS.length),
  COLORS.length,
);

/**
 * Deterministically assigns a unique identity to every medicine in a plan
 * version. Consecutive (sorted) medicines differ in shape AND pattern AND
 * colour, which keeps small prescriptions strongly distinguishable and keeps
 * colour-blind patients covered by shape/pattern cues.
 *
 * The seed includes plan id + version, so re-approving a changed prescription
 * regenerates labels consistently while a given version stays stable.
 */
export function assignIdentities(
  planId: string,
  version: number,
  medicineIds: string[],
): Map<string, MedicineIdentity> {
  const uniqueIds = Array.from(new Set(medicineIds));
  const sortedIds = [...uniqueIds].sort((a, b) => a.localeCompare(b));

  if (sortedIds.length > IDENTITY_CAPACITY) {
    throw new Error(
      `Cannot assign distinct identities to ${sortedIds.length} medicines (capacity ${IDENTITY_CAPACITY}).`,
    );
  }

  const seed = fnv1a(`${planId}::v${version}`);
  const shapeOffset = seed % SHAPES.length;
  const patternOffset = Math.floor(seed / 7) % PATTERNS.length;
  const colorOffset = Math.floor(seed / 13) % COLORS.length;

  const result = new Map<string, MedicineIdentity>();
  sortedIds.forEach((medicineId, index) => {
    const shape = SHAPES[(index + shapeOffset) % SHAPES.length];
    const pattern = PATTERNS[(index + patternOffset) % PATTERNS.length];
    const colorIndex = (index + colorOffset) % COLORS.length;
    result.set(medicineId, {
      medicine_id: medicineId,
      shape,
      pattern,
      color: COLORS[colorIndex],
      colorIndex,
      key: `${shape}-${pattern}-${colorIndex}`,
    });
  });

  return result;
}
