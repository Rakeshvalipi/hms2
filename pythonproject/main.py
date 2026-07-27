import sys
from pathlib import Path

project_root = Path(__file__).resolve().parent
hospital_management_root = project_root / "hospital_management"

sys.path.insert(0, str(project_root))
sys.path.insert(0, str(hospital_management_root))

from hospital_management.app.main import app

@app.get("/")
def root():
    return {"message": "Hospital Management System Backend is Running"}

if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)