# PictaDose (VIT-event)

PictaDose is a hackathon prototype that converts clinical prescriptions into clear, **text-free visual medication plans**, **matching package labels**, and a **mobile-friendly patient medicine schedule** with an interactive teach-back comprehension check.

> **Disclaimer:** This is a hackathon prototype. Approvals are simulated and it is **not for clinical use**. Use synthetic prescriptions only.

---

## Key Features

- **No-Login Patient Portal (Starting Screen):** Patients open the app directly and enter their phone number to view pharmacist-approved medicines, tablet/capsule counts, and daily timings (Morning, Midday, Evening, Bedtime, and food relation).
- **Role-Based Staff Access (RBAC):** Pharmacists and caregivers can sign up or log in from the top-right corner:
  - **Caregiver:** Enter a patient's phone number, upload a prescription (PNG, JPG, WEBP, or PDF), run AI/Demo extraction, and save draft corrections.
  - **Pharmacist:** Full access to review, verify, and give final clinical approval. Only pharmacist-approved prescriptions become visible to patients.
- **Safety-Gated Extraction & Review:** Supports Google Gemini extraction (`GEMINI_API_KEY`) or offline Demo Mode. Optimistic locking (`version`) and deterministic safety checks block missing doses, fractional/high doses (`> 6`), non-oral routes, unknown food relations, and uncounselled special instructions.
- **Text-Free Visual Medication Plan & Package Labels:** Assigns each medicine a distinct color, shape, and symbol identity (accessible for color-blind users and black-and-white printouts), with SVG, PNG, and PDF export.
- **Patient Independent-Use Teach-Back:** Interactive comprehension check (which medicine, how much, and when) with server-side grading and optional voice support.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Lucide Icons, jsPDF
- **Backend:** FastAPI, SQLAlchemy, SQLite, Pydantic, Google GenAI SDK (`google-genai`), Pillow

---

## Project Structure

```text
VIT-event/
├── backend/
│   ├── api/                 # Vercel serverless entrypoint
│   ├── app/                 # FastAPI routes, RBAC security, schemas, services
│   ├── tests/               # Pytest workflow and extraction tests
│   └── requirements.txt
└── frontend/
    ├── src/features/
    │   ├── auth/            # Pharmacist & Caregiver sign-up/login & RBAC helpers
    │   ├── patient-portal/  # No-login patient medicine & timing lookup
    │   ├── prescription/    # Staff upload, extraction, review & approval workflow
    │   ├── visual-plan/     # Text-free visual chart, package labels & exports
    │   └── patient-guide/   # Teach-back comprehension check & voice support
    └── package.json
```

---

## Run the Prototype Locally

### 1. Start the Backend

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload
```

### 2. Start the Frontend (in a second terminal)

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser (Vite proxies `/api` to `http://127.0.0.1:8000`). The backend runs in Demo Mode by default without a `GEMINI_API_KEY`; see [backend/README.md](backend/README.md) for API details and environment variables.
