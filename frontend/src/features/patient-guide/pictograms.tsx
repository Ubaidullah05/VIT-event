import React, { useId } from "react";
import {
  FoodSequence,
  IdentityMarker,
  TimeIcon,
  UnitIcon,
} from "../visual-plan/pictograms";
import type {
  DoseUnit,
  ExplicitFoodRelation,
  MedicineIdentity,
  TimeOfDay,
} from "./types";

/**
 * Reuses Member 4's exact `IdentityMarker` SVG geometry (shape + pattern + color)
 * with a per-instance clipPath scope so interactive cards match the printed chart & stickers.
 */
export const PackageMarkerSvg: React.FC<{
  marker: MedicineIdentity;
  size?: number;
}> = ({ marker, size = 56 }) => {
  const scope = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
    >
      <IdentityMarker
        identity={marker}
        cx={32}
        cy={32}
        r={24}
        scope={`pg-${scope}`}
      />
    </svg>
  );
};

export const MedicineUnitSvg: React.FC<{
  unit: DoseUnit;
  size?: number;
}> = ({ unit, size = 34 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 40 40"
    aria-hidden="true"
    focusable="false"
  >
    <UnitIcon unit={unit} cx={20} cy={20} scale={1.15} />
  </svg>
);

export const RepeatedDoseUnits: React.FC<{
  units: number;
  unitType: DoseUnit;
  iconSize?: number;
}> = ({ units, unitType, iconSize = 34 }) => (
  <span className="pg-dose-units-group" aria-hidden="true">
    {Array.from({ length: units }).map((_, idx) => (
      <MedicineUnitSvg key={idx} unit={unitType} size={iconSize} />
    ))}
  </span>
);

export const TimeOfDaySvg: React.FC<{
  time: TimeOfDay;
  size?: number;
}> = ({ time, size = 56 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 60 60"
    aria-hidden="true"
    focusable="false"
  >
    <rect
      x={2}
      y={2}
      width={56}
      height={56}
      rx={12}
      fill="#f8fafc"
      stroke="#cbd5e1"
      strokeWidth={1.5}
    />
    <TimeIcon time={time} cx={30} cy={29} />
  </svg>
);

export const FoodRelationSvg: React.FC<{
  relation: ExplicitFoodRelation;
  size?: number;
}> = ({ relation, size = 64 }) => (
  <svg
    width={size * 1.5}
    height={size}
    viewBox="0 0 96 52"
    aria-hidden="true"
    focusable="false"
  >
    <rect
      x={2}
      y={2}
      width={92}
      height={48}
      rx={12}
      fill="#f8fafc"
      stroke="#cbd5e1"
      strokeWidth={1.5}
    />
    <FoodSequence relation={relation} cx={48} cy={25} />
  </svg>
);

export const PackageCardVisual: React.FC<{
  marker: MedicineIdentity;
  unitType: DoseUnit;
}> = ({ marker, unitType }) => (
  <div className="pg-package-visual" aria-hidden="true">
    <div className="pg-package-box">
      <div className="pg-package-strip" />
      <PackageMarkerSvg marker={marker} size={74} />
      <div className="pg-package-unit-badge">
        <MedicineUnitSvg unit={unitType} size={26} />
      </div>
    </div>
  </div>
);
