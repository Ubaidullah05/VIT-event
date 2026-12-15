# Member 1 — Prescription Workflow & Staff Frontend

**Primary owner:** Member 1 — Frontend developer  
**Primary implementation file:** `frontend/src/features/prescription/PrescriptionWorkflow.tsx`  
**Product:** PictaDose  
**Track:** VIT Unscripted — Track 02, *Care for Patients Who Can't Read*

## 1. Your mission

Build the pharmacist/caregiver workflow that takes a prescription from upload through extraction, human review and approval. This is the **staff-facing** part of the product. The central product outcome remains the patient's completely text-free medication plan: the patient must be able to identify **which medicine, how much and when** without reading.

Do not turn this into a generic hospital dashboard. Keep the workflow focused on preparing a safe, understandable plan for a patient who cannot read.

## 2. Ownership and boundaries

You own:

- `PrescriptionWorkflow.tsx`
- The screens and interactions contained in that feature.
- Feature-local styling or small feature-local helpers, when necessary.

You may request shared changes, but do not independently rewrite:

- `backend/app/api.py` — Member 2 owns this.
- `backend/app/prescription_extraction.py` — Member 3 owns this.
- `VisualMedicationPlan.tsx` — Member 4 owns this.
- `PatientIndependentUse.tsx` — Member 5 owns this.

Use the shared API contract below. Do not invent a different field name or endpoint without agreeing it with the relevant owner.

## 3. Required user journey

Implement these visible states:

1. **Upload:** staff selects a prescription image or PDF. Show file name, type, preview when possible, and upload progress.
2. **Extract:** staff starts extraction. Show a real loading state and whether the result came from Gemini or clearly labelled demo mode.
3. **Review:** show extracted medicine details in editable form. Highlight missing, low-confidence or ambiguous fields.
4. **Correct:** allow staff to correct extracted fields. Do not silently fill missing medical instructions.
5. **Verify:** require the staff member to review the fields and explicitly confirm them.
6. **Approve:** enable approval only when required details are present and the backend says the prescription is eligible.
7. **Continue:** after approval, provide a clear route to the generated visual plan and package labels.

The interface must clearly distinguish `Needs review`, `Blocked`, `Verified` and `Approved`. A button click must not imply clinical approval until the backend confirms it.

## 4. Required prescription fields

Display the fields supplied by the backend, when present:

- Medicine name and prescribed strength.
- Dose quantity and unit (for the supported MVP, whole tablets or capsules only).
- Frequency and each explicitly prescribed administration time.
- Food relationship (`before`, `with`, `after`, `none`, or `unknown`) only when explicitly stated.
- Route.
- Duration.
- Special instructions.
- Field-level confidence/uncertainty and review warnings.

Do not infer `morning`, `night`, food relation, frequency or duration from vague handwriting. If the source is unclear, mark it for review or block the workflow.

## 5. Healthcare UI requirements

Use a professional healthcare interface, not a generic admin template:

- Medical navy `#12304A`, teal `#0D9488`, soft mint `#E8F5F1`, light background `#F5F8FA`, white cards.
- Clear hierarchy, accessible contrast, readable staff-facing text, restrained medical icons.
- Responsive layout and visible keyboard focus.
- Clear loading, success, empty and error states.
- Do not use colour alone to communicate status; pair it with an icon and label.

The staff portal may contain text. **The exported patient plan may not contain any text or numbers.** Do not add patient-facing instructions to this staff component's preview of the final plan.

## 6. Shared API contract

Use these endpoints (Member 2 implements them):

- `POST /api/prescriptions/upload` — multipart upload; returns `{ id, status }`.
- `POST /api/prescriptions/{id}/extract` — starts extraction; returns the prescription record.
- `GET /api/prescriptions/{id}` — retrieves current record and status.
- `PUT /api/prescriptions/{id}/review` — submits staff corrections; returns updated record and warnings.
- `POST /api/prescriptions/{id}/approve` — requests approval; returns approved record or a structured rejection.
- `GET /api/health` — backend health check.

Expected prescription record shape (optional fields may be `null`):

```ts
 type PrescriptionStatus =
   | "uploaded" | "extracting" | "needs_review"
   | "blocked" | "verified" | "approved";

 type TimeOfDay = "morning" | "midday" | "evening" | "bedtime";
 type FoodRelation = "before" | "with" | "after" | "none" | "unknown";

 interface MedicationScheduleEntry {
   time_of_day: TimeOfDay | null;
   exact_time: string | null; // only if explicitly prescribed
   food_relation: FoodRelation;
 }

 interface MedicationRecord {
   medicine_id: string;
   medicine_name: string;
   strength: string | null;
   dose_units: number | null; // positive integer only for supported MVP
   dose_unit: "tablet" | "capsule" | null;
   route: string | null;
   schedule: MedicationScheduleEntry[];
   duration_days: number | null;
   special_instructions: string | null;
   confidence: Record<string, number | null>;
   warnings: string[];
   review_required: boolean;
 }

 interface PrescriptionRecord {
   id: string;
   status: PrescriptionStatus;
   extraction_mode: "gemini" | "demo" | null;
   medicines: MedicationRecord[];
   warnings: string[];
   approved_at: string | null;
 }
```

If the existing repository already defines equivalent types, reuse them and agree any differences with Members 2 and 3 before coding.

## 7. Safety requirements

- Never allow AI extraction to approve itself.
- Require human review and explicit approval.
- Do not permit approval if mandatory data is absent or ambiguous.
- Do not display guessed values as extracted facts.
- Do not use real patient data in the demo.
- Show demo mode honestly; do not represent mock extraction as Gemini output.
- A prescription update must cause any previous plan to be treated as outdated by the backend.

## 8. Acceptance checklist

- [ ] Image/PDF upload works and invalid file types are rejected clearly.
- [ ] Upload and extraction states are visible.
- [ ] Demo mode is clearly identified.
- [ ] Extracted fields can be reviewed and corrected.
- [ ] Missing/uncertain fields are visibly flagged.
- [ ] Approval is unavailable until required review is complete.
- [ ] Approval result comes from the backend, not a local-only toggle.
- [ ] Errors are understandable and recoverable.
- [ ] Approved records can be opened in the visual-plan workflow.
- [ ] The feature works with the shared API contract.

## 9. Demo contribution

During judging, explain how the pharmacist/caregiver uploads, reviews and approves the prescription. Emphasise that the software extracts information but does not prescribe or guess. Then hand off to the visual-plan demonstration.
