export { default as VisualMedicationPlan } from './VisualMedicationPlan';
export type { VisualMedicationPlanProps } from './VisualMedicationPlan';

export { buildPlan } from './plan';
export { evaluatePrescription } from './safety';
export type { GateError, GateResult } from './safety';
export {
  mapPrescriptionRecord,
  planVersionFromRecord,
} from './fromPrescriptionRecord';

export { assignIdentities, IDENTITY_CAPACITY, SHAPES, PATTERNS, COLORS } from './identity';
export type { MedicineIdentity, Shape, Pattern } from './identity';

export type {
  PrescriptionInput,
  MedicationInput,
  ScheduleEntryInput,
  PrescriptionStatus,
  TimeOfDay,
  FoodRelation,
  DoseUnit,
  ResolvedPlan,
  ResolvedMedication,
  ResolvedSchedule,
} from './types';

export { IdentityMarker, TimeIcon, UnitIcon, FoodSequence, DurationGrid } from './pictograms';
export { MedicationChartSvg } from './MedicationChartSvg';
export { StickerSheetSvg, StickerTileSvg } from './StickerSheetSvg';

export { validateTextFreeSvg } from './validation';
export type { ValidationResult } from './validation';
export { exportSvgElement, printSvgElement } from './export';
export type { ExportFormat, ExportOptions } from './export';
