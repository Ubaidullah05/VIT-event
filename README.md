# VIT-event (PictaDose Prototype)

## Run the Prototype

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

Open `http://localhost:5173` in your browser (Vite proxies `/api` to `http://127.0.0.1:8000`). Runs in demo mode by default without an API key.
