import sys
from pathlib import Path

project_root = Path(__file__).resolve().parent
hospital_management_root = project_root / "hospital_management"
sys.path.insert(0, str(project_root))
sys.path.insert(0, str(hospital_management_root))

from app.database.session import SessionLocal
from sqlalchemy import text

db = SessionLocal()

print("Seeding PostgreSQL database with UI Doctors and Departments...")

# 1. Hospital
db.execute(text("INSERT INTO hospitals (hospital_id, hospital_name, status) VALUES (1, 'City Multispecialty Hospital', 'ACTIVE') ON CONFLICT (hospital_id) DO NOTHING;"))

# 2. Role
db.execute(text("INSERT INTO roles (role_id, role_name, status) VALUES (1, 'Doctor', 'ACTIVE') ON CONFLICT (role_id) DO NOTHING;"))

# 3. Departments
departments = [
    (1, 'General Medicine', 'General OPD'),
    (2, 'Cardiology', 'Heart Care'),
    (3, 'Orthopedics', 'Bones & Joints'),
    (4, 'Pediatrics', 'Child Care'),
    (5, 'Neurology', 'Brain Care'),
    (6, 'Gynecology', 'Women Care'),
    (7, 'Dermatology', 'Skin Care'),
    (8, 'ENT', 'Ear Nose Throat')
]

for dep_id, dep_name, desc in departments:
    db.execute(text("INSERT INTO departments (department_id, hospital_id, department_name, description, status) VALUES (:id, 1, :name, :desc, 'ACTIVE') ON CONFLICT (department_id) DO NOTHING;"), {"id": dep_id, "name": dep_name, "desc": desc})

# 4. Doctors
doctors = [
    (1, 1, 1, 1, 1, 'Sarah', 'Jenkins', 'Female', '9876543201', 'sarah.jenkins@hospital.com', 'MBBS, MD', 'General Medicine', 10, 500.0, 'DOC001', 'Active'),
    (2, 1, 2, 1, 1, 'Anil', 'Kumar', 'Male', '9876543202', 'anil.kumar@hospital.com', 'MBBS, DM', 'Cardiology', 12, 750.0, 'DOC002', 'Active'),
    (3, 1, 4, 1, 1, 'Priya', 'Sharma', 'Female', '9876543203', 'priya.sharma@hospital.com', 'MBBS, DCH', 'Pediatrics', 8, 600.0, 'DOC003', 'Active'),
    (4, 1, 3, 1, 1, 'Ravi', 'Teja', 'Male', '9876543204', 'ravi.teja@hospital.com', 'MBBS, MS', 'Orthopedics', 15, 700.0, 'DOC004', 'Active'),
    (5, 1, 6, 1, 1, 'Sravani', 'Reddy', 'Female', '9876543205', 'sravani.reddy@hospital.com', 'MBBS, MS', 'Gynecology', 9, 650.0, 'DOC005', 'Active'),
    (6, 1, 5, 1, 1, 'Rajesh', 'Varma', 'Male', '9876543206', 'rajesh.varma@hospital.com', 'MBBS, DM', 'Neurology', 11, 800.0, 'DOC006', 'Active')
]

for doc_id, hosp_id, dep_id, user_id, role_id, fname, lname, gender, mob, email, qual, spec, exp, fee, code, status in doctors:
    sql = text("""
    INSERT INTO doctors (doctor_id, hospital_id, department_id, user_id, role_id, first_name, last_name, gender, mobile, email, qualification, specialization, experience_years, consultation_fee, doctor_code, status)
    VALUES (:doc_id, :hosp_id, :dep_id, :user_id, :role_id, :fname, :lname, :gender, :mob, :email, :qual, :spec, :exp, :fee, :code, :status)
    ON CONFLICT (doctor_id) DO NOTHING;
    """)
    db.execute(sql, {
        "doc_id": doc_id, "hosp_id": hosp_id, "dep_id": dep_id, "user_id": user_id, "role_id": role_id,
        "fname": fname, "lname": lname, "gender": gender, "mob": mob, "email": email,
        "qual": qual, "spec": spec, "exp": exp, "fee": fee, "code": code, "status": status
    })

db.commit()
print("SUCCESS: 6 UI Doctors, 8 Departments, Hospital, and Role inserted into PostgreSQL!")
