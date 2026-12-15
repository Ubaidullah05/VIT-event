"""Request and response shapes (Pydantic). This is the shared data contract."""
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

PrescriptionStatus = Literal[
    "uploaded", "extracting", "needs_review", "blocked", "verified", "approved", "plan_generated"
]
TimeOfDay = Literal["morning", "midday", "evening", "bedtime"]
FoodRelation = Literal["before", "with", "after", "none", "unknown"]
DoseUnit = Literal["tablet", "capsule"]
RegimenFlag = Literal["prn", "variable_dose", "non_daily", "liquid", "injection", "other_unsupported"]
Role = Literal["pharmacist", "caregiver"]

EXACT_TIME_PATTERN = r"^([01]\d|2[0-3]):[0-5]\d$"  # 24-hour HH:MM


class StrictModel(BaseModel):
    """Rejects unknown fields, so typos are reported instead of silently ignored."""
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class MedicationScheduleEntry(StrictModel):
    time_of_day: TimeOfDay | None
    exact_time: str | None = Field(default=None, pattern=EXACT_TIME_PATTERN)
    food_relation: FoodRelation


class MedicationRecord(BaseModel):
    medicine_id: str
    medicine_name: str
    strength: str | None = None
    dose_units: float | None = None
    dose_unit: DoseUnit | None = None
    route: str | None = None
    frequency: str | None = None
    schedule: list[MedicationScheduleEntry] = []
    duration_days: int | None = None
    special_instructions: str | None = None
    special_instructions_counselled: bool = False
    regimen_flags: list[RegimenFlag] = []
    confidence: dict[str, float | None] = {}
    warnings: list[str] = []
    review_required: bool = True


class MedicationInput(StrictModel):
    """A medicine as corrected by staff.

    Safety-relevant fields have NO defaults: the frontend must send them all
    (null is allowed). Otherwise a forgotten field could silently erase a
    PRN flag or a special instruction.
    """
    medicine_id: str | None = Field(default=None, max_length=40)  # null = newly added medicine
    medicine_name: str = Field(max_length=120)
    strength: str | None = Field(max_length=60)
    dose_units: float | None = Field(gt=0, le=20, allow_inf_nan=False)
    dose_unit: DoseUnit | None
    route: str | None = Field(max_length=40)
    frequency: str | None = Field(default=None, max_length=60)
    schedule: list[MedicationScheduleEntry] = Field(max_length=8)
    duration_days: int | None = Field(ge=1, le=3650)
    special_instructions: str | None = Field(max_length=500)
    special_instructions_counselled: bool = False
    regimen_flags: list[RegimenFlag] = Field(max_length=6)


class PrescriptionRecord(BaseModel):
    id: str
    status: PrescriptionStatus
    version: int
    extraction_mode: Literal["gemini", "demo"] | None
    patient_phone: str | None = None
    patient_name: str | None = None
    medicines: list[MedicationRecord]
    warnings: list[str]
    blocking_reasons: list[str]
    reviewed_by: str | None
    approved_by: str | None
    approved_at: str | None
    approval_is_simulated: bool = True  # hackathon prototype: never a real clinical approval


class PrescriptionSummary(BaseModel):
    id: str
    status: PrescriptionStatus
    version: int
    patient_phone: str | None = None
    patient_name: str | None = None
    medicines_count: int
    reviewed_by: str | None
    approved_by: str | None
    approved_at: str | None
    created_at: str


class ReviewRequest(StrictModel):
    action: Literal["save", "verify"]
    reviewer: str = Field(min_length=1, max_length=60)
    expected_version: int  # the version the staff member was looking at
    medicines: list[MedicationInput] = Field(max_length=20)


class ApproveRequest(StrictModel):
    approved_by: str = Field(min_length=1, max_length=60)
    expected_version: int


class ApprovalRejection(BaseModel):
    approved: Literal[False] = False
    status: PrescriptionStatus
    reasons: list[str]


class VisualIdentity(BaseModel):
    identity_id: str
    color: str
    color_hex: str
    shape: str
    symbol: str


class DoseSlot(BaseModel):
    time_of_day: TimeOfDay
    time_icon: str
    food_icon: str | None
    exact_time: str | None
    dose_units: int
    dose_icon: str


class VisualItem(BaseModel):
    medicine_id: str
    identity: VisualIdentity
    slots: list[DoseSlot]
    duration_days: int | None


class VisualPlanResponse(BaseModel):
    plan_id: str
    prescription_id: str
    prescription_version: int
    validation_status: Literal["valid"] = "valid"
    blocking_reasons: list[str] = []
    notices: list[str]  # for STAFF screens only, never for the patient chart
    items: list[VisualItem]  # patient-facing: icon keys and numbers only


class StaffReference(BaseModel):
    medicine_name: str
    strength: str | None


class PackageLabel(BaseModel):
    medicine_id: str
    patient_artwork: VisualIdentity  # print this on the label
    staff_reference: StaffReference  # tells staff WHICH package gets it; do not print


class PackageLabelsResponse(BaseModel):
    plan_id: str
    prescription_id: str
    prescription_version: int
    labels: list[PackageLabel]


class ComprehensionAnswer(StrictModel):
    """First-attempt answers about one medicine. null = the patient did not know."""
    medicine_id: str
    chosen_identity_id: str | None  # which medicine
    chosen_dose_units: int | None = Field(ge=0, le=20)  # how much
    chosen_times: list[TimeOfDay] | None = Field(max_length=4)  # when


class ComprehensionSubmission(StrictModel):
    plan_id: str
    prescription_version: int
    demo_session_id: str = Field(pattern=r"^demo-[A-Za-z0-9_-]{1,40}$")  # anonymous, no names
    answers: list[ComprehensionAnswer] = Field(min_length=1, max_length=20)
    completion_time_seconds: float | None = Field(default=None, ge=0, le=86400, allow_inf_nan=False)
    assistance_given: bool


class SignupRequest(StrictModel):
    name: str = Field(min_length=2, max_length=80)
    phone: str = Field(min_length=6, max_length=20)
    password: str = Field(min_length=8, max_length=128)
    role: Role


class LoginRequest(StrictModel):
    phone: str = Field(min_length=6, max_length=20)
    password: str = Field(min_length=1, max_length=128)


class UserPublic(BaseModel):
    id: str
    name: str
    phone: str
    role: Role
    permissions: list[str]  # what this role may do, so the UI can hide actions
    created_at: str


class AuthResponse(BaseModel):
    token: str
    user: UserPublic


class PatientMedicineSlot(BaseModel):
    time_of_day: TimeOfDay | None
    exact_time: str | None
    food_relation: FoodRelation


class PatientMedicine(BaseModel):
    """What a patient sees for one medicine: name, amount, and when to take it."""
    medicine_id: str
    medicine_name: str
    strength: str | None
    dose_units: float | None
    dose_unit: DoseUnit | None
    schedule: list[PatientMedicineSlot]
    duration_days: int | None
    special_instructions: str | None


class PatientPrescription(BaseModel):
    prescription_id: str
    approved_at: str | None
    approved_by: str | None  # staff name; the patient does not see the record ID
    medicines: list[PatientMedicine]


class PatientPlanResponse(BaseModel):
    patient_phone: str
    patient_name: str | None
    prescriptions: list[PatientPrescription]  # only pharmacist-approved records


class GradedAnswer(BaseModel):
    medicine_id: str
    chosen_identity_id: str | None
    chosen_dose_units: int | None
    chosen_times: list[TimeOfDay] | None
    which_medicine_correct: bool
    how_much_correct: bool
    when_correct: bool


class ComprehensionResultResponse(BaseModel):
    result_id: str
    plan_id: str
    prescription_version: int
    demo_session_id: str
    answers: list[GradedAnswer]
    correct_count: int
    total_count: int
    completion_time_seconds: float | None
    assistance_given: bool
    created_at: str
