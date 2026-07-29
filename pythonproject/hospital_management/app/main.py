from pathlib import Path

from fastapi import FastAPI, HTTPException, Depends, Body, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
import logging
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.routers.admissions import create_admission as create_admission_route
from app.schemas.admission import AdmissionResponse


def _serialize_for_json(obj):
    if isinstance(obj, dict):
        return {k: _serialize_for_json(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [_serialize_for_json(i) for i in obj]
    if isinstance(obj, tuple):
        return tuple(_serialize_for_json(i) for i in obj)
    if isinstance(obj, Exception):
        return str(obj)
    try:
        # primitives and JSON-serializable types
        import json

        json.dumps(obj)
        return obj
    except Exception:
        return str(obj)
from sqlalchemy import text
from app.routers import auth, roles, users, hospitals, departments, doctors, patients, appointments, wards, rooms, medicines, prescriptions, bills, payments, settings, db_test, admissions, static_data, consultations, discharges, staff, radiology
from app.database.base import Base
from app.core.database import engine

app = FastAPI(title="Hospital Management")

origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/static", StaticFiles(directory=Path(__file__).resolve().parent / "static"), name="static")

app.include_router(auth.router, prefix="/api")
app.include_router(roles.router, prefix="/api")
app.include_router(users.router, prefix="/api")
app.include_router(hospitals.router, prefix="/api")
app.include_router(departments.router, prefix="/api")
app.include_router(doctors.router, prefix="/api")
app.include_router(patients.router, prefix="/api")
app.include_router(appointments.router, prefix="/api")
app.include_router(consultations.router, prefix="/api")
app.include_router(admissions.router, prefix="/api")
app.include_router(radiology.router, prefix="/api")
app.include_router(bills.router, prefix="/api")
app.include_router(discharges.router, prefix="/api")
app.include_router(staff.router, prefix="/api")
app.include_router(wards.router, prefix="/api")
app.include_router(rooms.router, prefix="/api")
app.include_router(medicines.router, prefix="/api")
app.include_router(prescriptions.router, prefix="/api")
app.include_router(payments.router, prefix="/api")
app.include_router(settings.router, prefix="/api")
app.include_router(db_test.router, prefix="/api")
app.include_router(static_data.router, prefix="/api")



@app.get("/", response_class=HTMLResponse)
def user_login_page():
    static_dir = Path(__file__).resolve().parent / "static"
    html_file = static_dir / "user_login.html"
    return HTMLResponse(html_file.read_text())


@app.get("/admin-login", response_class=HTMLResponse)
def admin_login_page():
    static_dir = Path(__file__).resolve().parent / "static"
    html_file = static_dir / "admin_login.html"
    return HTMLResponse(html_file.read_text())


@app.get("/admission", response_class=HTMLResponse)
def admission_form_page():
    """Serve the admission form HTML"""
    static_dir = Path(__file__).resolve().parent / "static"
    html_file = static_dir / "admission_form.html"
    if not html_file.exists():
        return HTMLResponse(content="<h1>Admission form not found</h1>", status_code=404)
    return HTMLResponse(html_file.read_text())


@app.on_event("startup")
def on_startup():
    Base.metadata.create_all(bind=engine)
    with engine.begin() as connection:
        try:
            connection.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS name VARCHAR"))
            connection.execute(text("ALTER TABLE appointments ADD COLUMN IF NOT EXISTS patient_name VARCHAR"))
            connection.execute(text("ALTER TABLE appointments ADD COLUMN IF NOT EXISTS mobile VARCHAR"))
            connection.execute(text("ALTER TABLE appointments ADD COLUMN IF NOT EXISTS address VARCHAR"))
        except Exception:
            pass


# Debugging helpers: log validation and HTTP errors with request bodies
logger = logging.getLogger("uvicorn.error")


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request, exc):
    body = None
    try:
        if request.method in ("POST", "PUT", "PATCH"):
            body = await request.json()
    except Exception:
        body = "<unreadable>"
    serializable_errors = _serialize_for_json(exc.errors())
    logger.error("Validation error %s %s body=%s errors=%s", request.method, request.url.path, body, serializable_errors)
    return JSONResponse(status_code=422, content={"detail": serializable_errors})


@app.exception_handler(HTTPException)
async def http_exception_handler(request, exc):
    body = None
    try:
        if request.method in ("POST", "PUT", "PATCH"):
            body = await request.json()
    except Exception:
        body = "<unreadable>"
    serializable_detail = _serialize_for_json(exc.detail)
    logger.error("HTTP error %s %s status=%s body=%s detail=%s", request.method, request.url.path, exc.status_code, body, serializable_detail)
    return JSONResponse(status_code=exc.status_code, content={"detail": serializable_detail})
