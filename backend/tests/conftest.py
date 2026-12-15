import os
import sys
import tempfile
from pathlib import Path

# Use a throwaway database and force demo mode BEFORE the app is imported.
tmp = tempfile.mkdtemp()
os.environ["DATABASE_URL"] = f"sqlite:///{tmp}/test.db"
os.environ["UPLOAD_DIR"] = f"{tmp}/uploads"
os.environ["DEMO_MODE"] = "true"
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
