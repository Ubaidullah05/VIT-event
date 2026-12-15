"""HTTP routes (Member 2). Routes stay thin: rules live in the service modules."""
import io
import uuid
from typing import Literal

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.responses import JSONResponse
from PIL import Image
from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from . import database, models
from .comprehension_service import count_correct, grade_answers
from .prescription_extraction import ExtractionError, extract_prescription, is_demo_mode
from .schemas import (ApprovalRejection, ApproveRequest, ComprehensionResultResponse,
                      ComprehensionSubmission, MedicationRecord, PackageLabelsResponse,
                      PrescriptionRecord, ReviewRequest, VisualPlanResponse)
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


def to_record(p: models.Prescription) -> PrescriptionRecord:
    medicines = medicine_records(p)
    has_data = p.status not in ("uploaded", "extracting")
    return PrescriptionRecord(
        id=p.id, status=p.status, version=p.version, extraction_mode=p.extraction_mode,
        medicines=medicines, warnings=p.warnings,
        blocking_reasons=find_blocking_reasons(medicines) if has_data else [],
        reviewed_by=p.reviewed_by, approved_by=p.approved_by, approved_at=p.approved_at,
    )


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


@router.post("/prescriptions/upload", response_model=PrescriptionRecord, status_code=201)
def upload(file: UploadFile = File(...), db: Session = Depends(database.get_db)):
    data = file.file.read(database.MAX_UPLOAD_BYTES + 1)
    if not data:
        raise HTTPException(400, "The file is empty.")
    if len(data) > database.MAX_UPLOAD_BYTES:
        raise HTTPException(413, f"File is larger than {database.MAX_UPLOAD_BYTES // (1024 * 1024)} MB.")
    mime_type, extension = detect_file_type(data)

    filename = uuid.uuid4().hex + extension  # the user's filename is never used
    database.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    (database.UPLOAD_DIR / filename).write_bytes(data)

    p = models.Prescription(stored_filename=filename, mime_type=mime_type, medicines=[], warnings=[])
    db.add(p)
    db.commit()
    return to_record(p)


@router.post("/prescriptions/{prescription_id}/extract", response_model=PrescriptionRecord)
def extract(prescription_id: str, demo_scenario: Literal["clear", "unclear"] = "clear",
            db: Session = Depends(database.get_db)):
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
    return to_record(p)


@router.get("/prescriptions/{prescription_id}", response_model=PrescriptionRecord)
def read_prescription(prescription_id: str, db: Session = Depends(database.get_db)):
    return to_record(get_prescription(db, prescription_id))


@router.put("/prescriptions/{prescription_id}/review", response_model=PrescriptionRecord)
def review(prescription_id: str, body: ReviewRequest, db: Session = Depends(database.get_db)):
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
        p.status = "blocked" if find_blocking_reasons(medicines) else "verified"

    # Any change makes earlier plans and labels unusable.
    db.execute(update(models.VisualPlan)
               .where(models.VisualPlan.prescription_id == p.id)
               .values(is_valid=False))
    db.commit()
    return to_record(p)


@router.post("/prescriptions/{prescription_id}/approve", response_model=PrescriptionRecord,
             responses={409: {"model": ApprovalRejection}})
def approve(prescription_id: str, body: ApproveRequest, db: Session = Depends(database.get_db)):
    p = get_prescription(db, prescription_id)
    check_version(p, body.expected_version)
    if p.status in APPROVED_STATES:
        return to_record(p)  # already approved: calling twice is harmless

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
    p.approved_by = body.approved_by
    p.approved_at = models.now_iso()
    db.commit()
    return to_record(p)


@router.post("/prescriptions/{prescription_id}/generate-plan", response_model=VisualPlanResponse)
def generate_plan(prescription_id: str, db: Session = Depends(database.get_db)):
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
def visual_plan(prescription_id: str, db: Session = Depends(database.get_db)):
    return plan_response(*require_plan(db, prescription_id))


@router.get("/prescriptions/{prescription_id}/package-labels", response_model=PackageLabelsResponse)
def package_labels(prescription_id: str, db: Session = Depends(database.get_db)):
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
def comprehension_results(prescription_id: str, db: Session = Depends(database.get_db)):
    """Staff view. Includes results from older versions; check prescription_version."""
    get_prescription(db, prescription_id)
    rows = db.scalars(
        select(models.ComprehensionResult)
        .where(models.ComprehensionResult.prescription_id == prescription_id)
        .order_by(models.ComprehensionResult.created_at)
    ).all()
    return [result_response(r) for r in rows]
