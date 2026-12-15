"""HTTP routes (Member 2). Routes stay thin: rules live in the service modules."""
import io
import uuid
from typing import Literal

from fastapi import APIRouter, Depends, File, Form, HTTPException, Response, UploadFile
from fastapi.responses import JSONResponse
from PIL import Image
from pydantic import BaseModel, Field
from sqlalchemy import desc, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from . import database, models, security
from .comprehension_service import count_correct, grade_answers
from .prescription_extraction import ExtractionError, extract_prescription, is_demo_mode
from .schemas import (ApprovalRejection, ApproveRequest, AuthResponse,
                      ComprehensionResultResponse, ComprehensionSubmission,
                      LoginRequest, MedicationRecord, PackageLabelsResponse,
                      PatientMedicine, PatientMedicineSlot, PatientPlanResponse,
                      PatientPrescription, PrescriptionRecord,
                      PrescriptionSummary, ReviewRequest, SignupRequest,
                      UserPublic, VisualPlanResponse)
from .tts_service import TtsError, synthesize_speech
from .visual_plan_service import build_plan_items, find_blocking_reasons, staff_notices

router = APIRouter(prefix="/api")

APPROVED_STATES = ("approved", "plan_generated")
REVIEWABLE_STATES = ("needs_review", "blocked", "verified", *APPROVED_STATES)


# --- Helpers ----------------------------------------------------------------
def get_prescription(db: Session, prescription_id: str) -> models.Prescription:
    prescription = db.get(models.Prescription, prescription_id)
    if prescription is None:
        raise HTTPException(404, "Prescription not found.")
    return prescription


def medicine_records(p: models.Prescription) -> list[MedicationRecord]:
    return [MedicationRecord(**m) for m in p.medicines]


def to_record(p: models.Prescription, db: Session | None = None) -> PrescriptionRecord:
    medicines = medicine_records(p)
    has_data = p.status not in ("uploaded", "extracting")
    patient = db.get(models.Patient, p.patient_id) if (db is not None and p.patient_id) else None
    return PrescriptionRecord(
        id=p.id, status=p.status, version=p.version, extraction_mode=p.extraction_mode,
        patient_phone=patient.phone if patient else None,
        patient_name=patient.name if patient else None,
        medicines=medicines, warnings=p.warnings,
        blocking_reasons=find_blocking_reasons(medicines) if has_data else [],
        reviewed_by=p.reviewed_by, approved_by=p.approved_by, approved_at=p.approved_at,
    )


def user_public(user: models.User) -> UserPublic:
    return UserPublic(
        id=user.id, name=user.name, phone=user.phone, role=user.role,
        permissions=sorted(security.permissions_for(user.role)),
        created_at=user.created_at,
    )


def get_or_create_patient(db: Session, phone: str, name: str | None = None) -> models.Patient | None:
    """Link a prescription to the patient whose phone number staff entered."""
    normalized = security.normalize_phone(phone)
    if not normalized:
        return None
    if not security.valid_phone(normalized):
        raise HTTPException(422, "Enter the patient's phone number as 10 to 15 digits.")
    patient = db.scalar(select(models.Patient).where(models.Patient.phone == normalized))
    if patient is None:
        patient = models.Patient(phone=normalized, name=(name or "").strip() or None)
        db.add(patient)
        db.commit()
    elif name and name.strip() and patient.name != name.strip():
        patient.name = name.strip()
        db.commit()
    return patient


def check_version(p: models.Prescription, expected: int) -> None:
    if p.version != expected:
        raise HTTPException(409, f"This record changed (now version {p.version}). Reload and check it again.")


def detect_file_type(data: bytes) -> tuple[str, str]:
    """Decide the type from the file's CONTENT, not its name or claimed type."""
    if data.startswith(b"%PDF-"):
        return "application/pdf", ".pdf"
    try:
        with Image.open(io.BytesIO(data)) as image:
            kind = image.format
            image.verify()
    except Exception:
        kind = None
    types_by_format = {"JPEG": ("image/jpeg", ".jpg"), "PNG": ("image/png", ".png"),
                       "WEBP": ("image/webp", ".webp")}
    if kind not in types_by_format:
        raise HTTPException(415, "Only JPEG, PNG, WEBP or PDF files are accepted.")
    return types_by_format[kind]


def current_plan(db: Session, p: models.Prescription) -> models.VisualPlan | None:
    """The only plan that may be shown: valid AND built from the current version."""
    return db.scalars(
        select(models.VisualPlan).where(
            models.VisualPlan.prescription_id == p.id,
            models.VisualPlan.prescription_version == p.version,
            models.VisualPlan.is_valid.is_(True),
        )
    ).first()


def require_plan(db: Session, prescription_id: str):
    p = get_prescription(db, prescription_id)
    if p.status not in APPROVED_STATES:
        raise HTTPException(409, f"No current plan: prescription status is '{p.status}'.")
    plan = current_plan(db, p)
    if plan is None:
        raise HTTPException(404, "No plan yet. Call generate-plan first.")
    return p, plan


def plan_response(p: models.Prescription, plan: models.VisualPlan) -> dict:
    return {"plan_id": plan.id, "prescription_id": p.id, "prescription_version": p.version,
            "notices": staff_notices(medicine_records(p)), "items": plan.items}


# --- Routes -----------------------------------------------------------------
@router.get("/health")
def health():
    return {"status": "ok", "extraction_mode": "demo" if is_demo_mode() else "gemini"}


# --- Accounts and roles -----------------------------------------------------
@router.post("/auth/signup", response_model=AuthResponse, status_code=201)
def signup(body: SignupRequest, db: Session = Depends(database.get_db)):
    """Create a staff account. New accounts are never a patient account."""
    phone = security.normalize_phone(body.phone)
    if not security.valid_phone(phone):
        raise HTTPException(422, "Enter a phone number with 10 to 15 digits.")
    existing = db.scalar(select(models.User).where(models.User.phone == phone))
    if existing is not None:
        raise HTTPException(409, "An account with this phone number already exists. Log in instead.")
    if body.role not in security.ROLES:
        raise HTTPException(422, "Role must be 'pharmacist' or 'caregiver'.")
    user = models.User(
        name=body.name.strip(), phone=phone, role=body.role,
        password_hash=security.hash_password(body.password),
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "An account with this phone number already exists. Log in instead.")
    return AuthResponse(token=security.create_token(user), user=user_public(user))


@router.post("/auth/login", response_model=AuthResponse)
def login(body: LoginRequest, db: Session = Depends(database.get_db)):
    phone = security.normalize_phone(body.phone)
    user = db.scalar(select(models.User).where(models.User.phone == phone))
    # One message for both cases, so the reply does not reveal which accounts exist.
    if user is None or not security.verify_password(body.password, user.password_hash):
        raise HTTPException(401, "Phone number and password do not match an account.")
    return AuthResponse(token=security.create_token(user), user=user_public(user))


@router.get("/auth/me", response_model=UserPublic)
def me(user: models.User = Depends(security.get_current_user)):
    return user_public(user)


# --- Patient-facing view ----------------------------------------------------
@router.get("/patients/{phone}/medicines", response_model=PatientPlanResponse)
def patient_medicines(phone: str, db: Session = Depends(database.get_db)):
    """Public: a patient opens the app, enters their number, and sees their
    medicines and timings. Only pharmacist-approved records are returned, and
    no staff-only fields (record IDs, warnings, confidence) are exposed."""
    normalized = security.normalize_phone(phone)
    if not security.valid_phone(normalized):
        raise HTTPException(422, "Enter the phone number your pharmacy saved (10 to 15 digits).")
    patient = db.scalar(select(models.Patient).where(models.Patient.phone == normalized))
    if patient is None:
        return PatientPlanResponse(patient_phone=normalized, patient_name=None, prescriptions=[])
    rows = db.scalars(
        select(models.Prescription)
        .where(models.Prescription.patient_id == patient.id,
               models.Prescription.status.in_(APPROVED_STATES))
        .order_by(desc(models.Prescription.approved_at))
    ).all()
    prescriptions = []
    for row in rows:
        medicines = [
            PatientMedicine(
                medicine_id=m.medicine_id, medicine_name=m.medicine_name, strength=m.strength,
                dose_units=m.dose_units, dose_unit=m.dose_unit,
                schedule=[PatientMedicineSlot(time_of_day=s.time_of_day, exact_time=s.exact_time,
                                              food_relation=s.food_relation) for s in m.schedule],
                duration_days=m.duration_days, special_instructions=m.special_instructions,
            )
            for m in medicine_records(row)
        ]
        if not medicines:
            continue
        prescriptions.append(PatientPrescription(
            prescription_id=row.id, approved_at=row.approved_at,
            approved_by=row.approved_by, medicines=medicines,
        ))
    return PatientPlanResponse(patient_phone=patient.phone, patient_name=patient.name,
                               prescriptions=prescriptions)


@router.get("/prescriptions", response_model=list[PrescriptionSummary])
def list_prescriptions(db: Session = Depends(database.get_db),
                       _user: models.User = Depends(security.require_permission("prescriptions:read"))):
    """Staff queue: lists uploaded and reviewed prescriptions so pharmacists can verify caregiver drafts."""
    rows = db.scalars(
        select(models.Prescription).order_by(desc(models.Prescription.created_at)).limit(50)
    ).all()
    patient_ids = {r.patient_id for r in rows if r.patient_id}
    patients = (
        {p.id: p for p in db.scalars(select(models.Patient).where(models.Patient.id.in_(patient_ids))).all()}
        if patient_ids else {}
    )
    return [
        PrescriptionSummary(
            id=r.id,
            status=r.status,
            version=r.version,
            patient_phone=patients[r.patient_id].phone if r.patient_id in patients else None,
            patient_name=patients[r.patient_id].name if r.patient_id in patients else None,
            medicines_count=len(r.medicines or []),
            reviewed_by=r.reviewed_by,
            approved_by=r.approved_by,
            approved_at=r.approved_at,
            created_at=r.created_at,
        )
        for r in rows
    ]


@router.post("/prescriptions/upload", response_model=PrescriptionRecord, status_code=201)
def upload(file: UploadFile = File(...), patient_phone: str | None = Form(default=None),
           patient_name: str | None = Form(default=None),
           db: Session = Depends(database.get_db),
           user: models.User = Depends(security.require_permission("prescriptions:create"))):
    data = file.file.read(database.MAX_UPLOAD_BYTES + 1)
    if not data:
        raise HTTPException(400, "The file is empty.")
    if len(data) > database.MAX_UPLOAD_BYTES:
        raise HTTPException(413, f"File is larger than {database.MAX_UPLOAD_BYTES // (1024 * 1024)} MB.")
    mime_type, extension = detect_file_type(data)

    filename = uuid.uuid4().hex + extension  # the user's filename is never used
    database.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    (database.UPLOAD_DIR / filename).write_bytes(data)

    p = models.Prescription(stored_filename=filename, mime_type=mime_type, medicines=[], warnings=[],
                            uploaded_by=user.id)
    patient = get_or_create_patient(db, patient_phone, patient_name) if patient_phone else None
    p.patient_id = patient.id if patient else None
    db.add(p)
    db.commit()
    return to_record(p, db)


@router.post("/prescriptions/{prescription_id}/extract", response_model=PrescriptionRecord)
def extract(prescription_id: str, demo_scenario: Literal["clear", "unclear"] = "clear",
            db: Session = Depends(database.get_db),
            _user: models.User = Depends(security.require_permission("prescriptions:create"))):
    p = get_prescription(db, prescription_id)
    # Claim the record in one step, so two clicks cannot run two extractions.
    claimed = db.execute(
        update(models.Prescription)
        .where(models.Prescription.id == p.id, models.Prescription.status == "uploaded")
        .values(status="extracting", row_version=models.Prescription.row_version + 1)
    ).rowcount
    db.commit()
    if not claimed:
        raise HTTPException(409, "Only a newly uploaded prescription can be extracted.")
    db.refresh(p)

    try:
        result = extract_prescription(database.UPLOAD_DIR / p.stored_filename, p.mime_type, demo_scenario)
    except Exception as exc:
        p.status = "uploaded"  # allow a retry
        db.commit()
        if isinstance(exc, ExtractionError):
            raise HTTPException(502, str(exc))
        raise

    p.medicines = [m.model_dump() for m in result.medicines]
    p.warnings = result.warnings
    p.extraction_mode = result.mode
    p.status = "needs_review"  # never "approved"
    db.commit()
    return to_record(p, db)


@router.get("/prescriptions/{prescription_id}", response_model=PrescriptionRecord)
def read_prescription(prescription_id: str, db: Session = Depends(database.get_db),
                      _user: models.User = Depends(security.require_permission("prescriptions:read"))):
    return to_record(get_prescription(db, prescription_id), db)


@router.put("/prescriptions/{prescription_id}/review", response_model=PrescriptionRecord)
def review(prescription_id: str, body: ReviewRequest, db: Session = Depends(database.get_db),
           user: models.User = Depends(security.require_permission("prescriptions:review"))):
    p = get_prescription(db, prescription_id)
    if p.status not in REVIEWABLE_STATES:
        raise HTTPException(409, f"Cannot review while status is '{p.status}'. Extract first.")
    check_version(p, body.expected_version)

    existing = {m["medicine_id"]: m for m in p.medicines}
    medicines, seen = [], set()
    for item in body.medicines:
        medicine_id = item.medicine_id or uuid.uuid4().hex
        if item.medicine_id and item.medicine_id not in existing:
            raise HTTPException(422, f"Unknown medicine_id '{item.medicine_id}'. Use null for a new medicine.")
        if medicine_id in seen:
            raise HTTPException(422, "The same medicine_id appears twice.")
        seen.add(medicine_id)
        old = existing.get(medicine_id, {})
        medicines.append(MedicationRecord(
            **item.model_dump(exclude={"medicine_id"}),
            medicine_id=medicine_id,
            confidence=old.get("confidence", {}),  # AI history is kept, staff cannot fake it
            warnings=old.get("warnings", []),
            review_required=body.action != "verify",
        ))

    p.medicines = [m.model_dump() for m in medicines]
    p.version += 1
    p.reviewed_by = body.reviewer
    p.approved_by = None
    p.approved_at = None
    if body.action == "save":
        p.status = "needs_review"
    else:
        # Only a pharmacist may sign a review off; caregivers save corrections.
        if "prescriptions:verify" not in security.permissions_for(user.role):
            raise HTTPException(403, "Only a pharmacist can verify a prescription. Your corrections were not saved — use Save Draft Corrections.")
        p.status = "blocked" if find_blocking_reasons(medicines) else "verified"

    # Any change makes earlier plans and labels unusable.
    db.execute(update(models.VisualPlan)
               .where(models.VisualPlan.prescription_id == p.id)
               .values(is_valid=False))
    db.commit()
    return to_record(p, db)


@router.post("/prescriptions/{prescription_id}/approve", response_model=PrescriptionRecord,
             responses={409: {"model": ApprovalRejection}})
def approve(prescription_id: str, body: ApproveRequest, db: Session = Depends(database.get_db),
            user: models.User = Depends(security.require_permission("prescriptions:approve"))):
    p = get_prescription(db, prescription_id)
    check_version(p, body.expected_version)
    if p.status in APPROVED_STATES:
        return to_record(p, db)  # already approved: calling twice is harmless

    medicines = medicine_records(p)
    has_data = p.status not in ("uploaded", "extracting")
    reasons = find_blocking_reasons(medicines) if has_data else ["The prescription has not been extracted."]
    if has_data and reasons:
        p.status = "blocked"
        db.commit()
    elif has_data and p.status != "verified":
        reasons = ["Staff must review and verify the prescription first."]
    if reasons:
        rejection = ApprovalRejection(status=p.status, reasons=reasons)
        return JSONResponse(status_code=409, content=rejection.model_dump())

    p.status = "approved"
    p.approved_by = f"{user.name} ({user.role})"
    p.approved_at = models.now_iso()
    db.commit()
    return to_record(p, db)


@router.post("/prescriptions/{prescription_id}/generate-plan", response_model=VisualPlanResponse)
def generate_plan(prescription_id: str, db: Session = Depends(database.get_db),
                  _user: models.User = Depends(security.require_permission("prescriptions:read"))):
    p = get_prescription(db, prescription_id)
    if p.status not in APPROVED_STATES:
        raise HTTPException(409, f"A plan needs an approved prescription; status is '{p.status}'.")
    medicines = medicine_records(p)
    reasons = find_blocking_reasons(medicines)  # checked again, just in case
    if reasons:
        raise HTTPException(409, {"message": "Plan generation is blocked.", "reasons": reasons})

    plan = current_plan(db, p)
    if plan is None:
        plan = models.VisualPlan(prescription_id=p.id, prescription_version=p.version,
                                 items=build_plan_items(medicines))
        db.add(plan)
        p.status = "plan_generated"
        p.plan_generated_at = models.now_iso()  # touching the row detects concurrent edits
        db.commit()
    return plan_response(p, plan)


@router.get("/prescriptions/{prescription_id}/visual-plan", response_model=VisualPlanResponse)
def visual_plan(prescription_id: str, db: Session = Depends(database.get_db),
                _user: models.User = Depends(security.require_permission("prescriptions:read"))):
    return plan_response(*require_plan(db, prescription_id))


@router.get("/prescriptions/{prescription_id}/package-labels", response_model=PackageLabelsResponse)
def package_labels(prescription_id: str, db: Session = Depends(database.get_db),
                   _user: models.User = Depends(security.require_permission("prescriptions:read"))):
    p, plan = require_plan(db, prescription_id)
    names = {m.medicine_id: m for m in medicine_records(p)}
    labels = [
        {"medicine_id": item["medicine_id"],
         "patient_artwork": item["identity"],  # the same data the chart uses
         "staff_reference": {"medicine_name": names[item["medicine_id"]].medicine_name,
                             "strength": names[item["medicine_id"]].strength}}
        for item in plan.items
    ]
    return {"plan_id": plan.id, "prescription_id": p.id,
            "prescription_version": p.version, "labels": labels}


def result_response(r: models.ComprehensionResult) -> dict:
    return {"result_id": r.id, "plan_id": r.plan_id, "prescription_version": r.prescription_version,
            "demo_session_id": r.demo_session_id, "answers": r.answers,
            "correct_count": r.correct_count, "total_count": r.total_count,
            "completion_time_seconds": r.completion_time_seconds,
            "assistance_given": r.assistance_given, "created_at": r.created_at}


@router.post("/comprehension/submit", response_model=ComprehensionResultResponse, status_code=201)
def submit_comprehension(body: ComprehensionSubmission, db: Session = Depends(database.get_db)):
    plan = db.get(models.VisualPlan, body.plan_id)
    if plan is None:
        raise HTTPException(404, "Plan not found.")
    p = get_prescription(db, plan.prescription_id)
    if not plan.is_valid or plan.prescription_version != p.version \
            or body.prescription_version != p.version:
        raise HTTPException(409, "This plan is out of date. Load the current plan and test again.")
    try:
        graded = grade_answers(plan.items, body.answers)
    except ValueError as exc:
        raise HTTPException(422, str(exc))
    correct, total = count_correct(graded)
    result = models.ComprehensionResult(
        prescription_id=p.id, plan_id=plan.id, prescription_version=p.version,
        demo_session_id=body.demo_session_id, answers=graded,
        correct_count=correct, total_count=total,
        completion_time_seconds=body.completion_time_seconds,
        assistance_given=body.assistance_given,
    )
    db.add(result)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "A first attempt is already saved for this session and plan.")
    return result_response(result)


@router.get("/comprehension/results/{prescription_id}",
            response_model=list[ComprehensionResultResponse])
def comprehension_results(prescription_id: str, db: Session = Depends(database.get_db),
                          _user: models.User = Depends(security.require_permission("prescriptions:read"))):
    """Staff view. Includes results from older versions; check prescription_version."""
    get_prescription(db, prescription_id)
    rows = db.scalars(
        select(models.ComprehensionResult)
        .where(models.ComprehensionResult.prescription_id == prescription_id)
        .order_by(models.ComprehensionResult.created_at)
    ).all()
    return [result_response(r) for r in rows]


class PatientSpeechRequest(BaseModel):
    text: str = Field(min_length=1, max_length=600)
    language: Literal["en", "hi", "ta", "en-IN", "hi-IN", "ta-IN"]


@router.post("/patient-tts")
def patient_tts(body: PatientSpeechRequest):
    """Generate spoken WAV audio for patient medicine instructions (en/hi/ta)."""
    try:
        wav = synthesize_speech(body.text, body.language)
    except TtsError as exc:
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "detail": exc.message,
                "error": {"code": exc.code, "message": exc.message},
            },
        )
    return Response(
        content=wav,
        media_type="audio/wav",
        headers={"Cache-Control": "public, max-age=3600"},
    )
