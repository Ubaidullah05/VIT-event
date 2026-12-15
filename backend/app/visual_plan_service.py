"""Safety checks and the text-free visual plan (coordinate with Member 4).

Everything here is deterministic: the same approved data gives the same plan.
"""
from .schemas import MedicationRecord

# Each medicine gets a different colour AND shape AND symbol, so it can still be
# told apart by a colour-blind patient or on a black-and-white printout.
IDENTITIES = [
    ("blue", "#0072B2", "circle", "star"),
    ("orange", "#E69F00", "square", "leaf"),
    ("green", "#009E73", "triangle", "fish"),
    ("purple", "#7B4FA0", "diamond", "house"),
    ("red", "#D55E00", "hexagon", "cup"),
    ("sky", "#56B4E9", "pentagon", "flower"),
    ("yellow", "#F0E442", "oval", "key"),
    ("black", "#222222", "cross", "bell"),
]
TIME_ORDER = ["morning", "midday", "evening", "bedtime"]
TIME_ICONS = {"morning": "sunrise", "midday": "sun", "evening": "sunset", "bedtime": "moon"}
FOOD_ICONS = {"before": "pill_then_plate", "with": "pill_and_plate",
              "after": "plate_then_pill", "none": None}
MAX_DOSE_UNITS = 6  # display limit: more cannot be drawn clearly as countable icons


def find_blocking_reasons(medicines: list[MedicationRecord]) -> list[str]:
    """Return every reason this data must NOT be approved. Empty list = OK."""
    if not medicines:
        return ["There are no medicines on this record."]
    reasons = []
    if len(medicines) > len(IDENTITIES):
        reasons.append(f"More than {len(IDENTITIES)} medicines is not supported.")

    for number, m in enumerate(medicines, start=1):
        label = f"Medicine {number} ({m.medicine_name or 'no name'})"
        problems = []
        if not m.medicine_name.strip():
            problems.append("Medicine name is missing.")
        if m.dose_units is None:
            problems.append("Dose is missing or unclear.")
        elif m.dose_units <= 0 or m.dose_units != int(m.dose_units):
            problems.append("Fractional or zero doses are not supported.")
        elif m.dose_units > MAX_DOSE_UNITS:
            problems.append(f"More than {MAX_DOSE_UNITS} units per intake is not supported.")
        if m.dose_unit is None:
            problems.append("Dose unit must be tablet or capsule.")
        if (m.route or "").strip().lower() not in ("oral", "by mouth", "po"):
            problems.append("Route is missing or is not oral.")
        if not m.schedule:
            problems.append("Administration time is missing.")
        times = [s.time_of_day for s in m.schedule]
        if None in times:
            problems.append("Administration time is unclear.")
        if len(set(times)) != len(times):
            problems.append("Two doses fall in the same time of day; this is not supported.")
        if any(s.food_relation == "unknown" for s in m.schedule):
            problems.append("Food instruction is unknown. Staff must confirm it.")
        if m.regimen_flags:
            problems.append("Unsupported regimen: " + ", ".join(m.regimen_flags) + ".")
        if m.special_instructions and not m.special_instructions_counselled:
            problems.append("Special instructions cannot be drawn. Staff must explain them to the "
                            "patient and set special_instructions_counselled to true.")
        reasons.extend(f"{label}: {p}" for p in problems)
    return reasons


def build_plan_items(medicines: list[MedicationRecord]) -> list[dict]:
    """Patient-facing data. Contains NO medicine names and no written instructions."""
    items = []
    for index, m in enumerate(medicines):
        color, color_hex, shape, symbol = IDENTITIES[index]
        dose = int(m.dose_units)
        slots = [
            {
                "time_of_day": s.time_of_day,
                "time_icon": TIME_ICONS[s.time_of_day],
                "food_icon": FOOD_ICONS[s.food_relation],
                "exact_time": s.exact_time,
                "dose_units": dose,
                "dose_icon": m.dose_unit,
            }
            for s in sorted(m.schedule, key=lambda s: TIME_ORDER.index(s.time_of_day))
        ]
        items.append({
            "medicine_id": m.medicine_id,
            "identity": {"identity_id": f"{color}-{shape}-{symbol}", "color": color,
                         "color_hex": color_hex, "shape": shape, "symbol": symbol},
            "slots": slots,
            "duration_days": m.duration_days,
        })
    return items


def staff_notices(medicines: list[MedicationRecord]) -> list[str]:
    notices = []
    for m in medicines:
        if m.duration_days is None:
            notices.append(f"{m.medicine_name}: no duration recorded; the chart shows no end date.")
        if m.special_instructions:
            notices.append(f"{m.medicine_name}: special instructions are not on the chart.")
    return notices
