# Hospital Management API - Complete Reference

## Base URL
```
http://127.0.0.1:8000
```

---

## Table of Contents
1. [Authentication](#authentication)
2. [Users](#users)
3. [Roles](#roles)
4. [Hospitals](#hospitals)
5. [Departments](#departments)
6. [Doctors](#doctors)
7. [Patients](#patients)
8. [Appointments](#appointments)
9. [Wards](#wards)
10. [Rooms](#rooms)
11. [Medicines](#medicines)
12. [Prescriptions](#prescriptions)
13. [Bills](#bills)
14. [Payments](#payments)
15. [Settings](#settings)
16. [Testing Sequence](#testing-sequence)

---

## Authentication

### 1. Register Admin User
**POST** `/auth/register-admin`

**Headers:**
```
Content-Type: application/json
```

**Request Body:**
```json
{
  "username": "admin_user",
  "email": "admin@hospital.com",
  "password": "admin@123",
  "hospital_id": 1,
  "mobile": "9876543210",
  "status": "ACTIVE"
}
```

**Response (201 Created):**
```json
{
  "username": "admin_user",
  "email": "admin@hospital.com",
  "hospital_id": 1,
  "mobile": "9876543210",
  "status": "ACTIVE",
  "user_id": 1,
  "role_id": 1
}
```

---

### 2. Login User
**POST** `/auth/login`

**Headers:**
```
Content-Type: application/json
```

**Request Body:**
```json
{
  "email": "admin@hospital.com",
  "password": "admin@123"
}
```

**Response (200 OK):**
```json
{
  "username": "admin_user",
  "email": "admin@hospital.com",
  "hospital_id": 1,
  "mobile": "9876543210",
  "status": "ACTIVE",
  "user_id": 1,
  "role_id": 1
}
```

---

## Users

### 1. Get All Users
**GET** `/users/`

**Response (200 OK):**
```json
[
  {
    "username": "admin_user",
    "email": "admin@hospital.com",
    "hospital_id": 1,
    "mobile": "9876543210",
    "status": "ACTIVE",
    "user_id": 1,
    "role_id": 1
  }
]
```

---

### 2. Get Specific User
**GET** `/users/{user_id}`

Example: `GET /users/1`

**Response (200 OK):**
```json
{
  "username": "admin_user",
  "email": "admin@hospital.com",
  "hospital_id": 1,
  "mobile": "9876543210",
  "status": "ACTIVE",
  "user_id": 1,
  "role_id": 1
}
```

---

### 3. Create New User
**POST** `/users/`

**Headers:**
```
Content-Type: application/json
```

**Request Body:**
```json
{
  "username": "doctor_user",
  "email": "doctor@hospital.com",
  "password": "doctor@123",
  "hospital_id": 1,
  "mobile": "8765432109",
  "status": "ACTIVE"
}
```

**Response (201 Created):**
```json
{
  "username": "doctor_user",
  "email": "doctor@hospital.com",
  "hospital_id": 1,
  "mobile": "8765432109",
  "status": "ACTIVE",
  "user_id": 2,
  "role_id": 2
}
```

---

## Roles

### 1. Get All Roles
**GET** `/roles/`

**Response (200 OK):**
```json
[
  {
    "id": 1,
    "role_name": "admin"
  }
]
```

---

### 2. Create New Role
**POST** `/roles/`

**Headers:**
```
Content-Type: application/json
```

**Request Body:**
```json
{
  "role_name": "doctor"
}
```

**Response (201 Created):**
```json
{
  "id": 2,
  "role_name": "doctor"
}
```

---

## Hospitals

### 1. Get All Hospitals
**GET** `/hospitals/`

**Response (200 OK):**
```json
[
  {
    "id": 1,
    "name": "City Hospital",
    "address": "123 Main St",
    "phone": "1234567890",
    "email": "info@cityhospital.com",
    "status": "ACTIVE"
  }
]
```

---

### 2. Get Specific Hospital
**GET** `/hospitals/{hospital_id}`

Example: `GET /hospitals/1`

**Response (200 OK):**
```json
{
  "id": 1,
  "name": "City Hospital",
  "address": "123 Main St",
  "phone": "1234567890",
  "email": "info@cityhospital.com",
  "status": "ACTIVE"
}
```

---

### 3. Create New Hospital
**POST** `/hospitals/`

**Headers:**
```
Content-Type: application/json
```

**Request Body:**
```json
{
  "name": "City Hospital",
  "address": "123 Main St",
  "phone": "1234567890",
  "email": "info@cityhospital.com",
  "status": "ACTIVE"
}
```

**Response (201 Created):**
```json
{
  "id": 1,
  "name": "City Hospital",
  "address": "123 Main St",
  "phone": "1234567890",
  "email": "info@cityhospital.com",
  "status": "ACTIVE"
}
```

---

## Departments

### 1. Get All Departments
**GET** `/departments/`

**Response (200 OK):**
```json
[
  {
    "id": 1,
    "name": "Cardiology",
    "hospital_id": 1
  }
]
```

---

### 2. Get Specific Department
**GET** `/departments/{department_id}`

Example: `GET /departments/1`

**Response (200 OK):**
```json
{
  "id": 1,
  "name": "Cardiology",
  "hospital_id": 1
}
```

---

### 3. Create New Department
**POST** `/departments/`

**Headers:**
```
Content-Type: application/json
```

**Request Body:**
```json
{
  "name": "Cardiology",
  "hospital_id": 1
}
```

**Response (201 Created):**
```json
{
  "id": 1,
  "name": "Cardiology",
  "hospital_id": 1
}
```

---

## Doctors

### 1. Get All Doctors
**GET** `/doctors/`

**Response (200 OK):**
```json
[
  {
    "id": 1,
    "name": "Dr. John Smith",
    "department_id": 1
  }
]
```

---

### 2. Get Specific Doctor
**GET** `/doctors/{doctor_id}`

Example: `GET /doctors/1`

**Response (200 OK):**
```json
{
  "id": 1,
  "name": "Dr. John Smith",
  "department_id": 1
}
```

---

### 3. Create New Doctor
**POST** `/doctors/`

**Headers:**
```
Content-Type: application/json
```

**Request Body:**
```json
{
  "name": "Dr. John Smith",
  "department_id": 1
}
```

**Response (201 Created):**
```json
{
  "id": 1,
  "name": "Dr. John Smith",
  "department_id": 1
}
```

---

## Patients

### 1. Get All Patients
**GET** `/patients/`

**Response (200 OK):**
```json
[
  {
    "id": 1,
    "name": "John Doe",
    "date_of_birth": "1990-05-15",
    "contact": "9876543210"
  }
]
```

---

### 2. Get Specific Patient
**GET** `/patients/{patient_id}`

Example: `GET /patients/1`

**Response (200 OK):**
```json
{
  "id": 1,
  "name": "John Doe",
  "date_of_birth": "1990-05-15",
  "contact": "9876543210"
}
```

---

### 3. Create New Patient
**POST** `/patients/`

**Headers:**
```
Content-Type: application/json
```

**Request Body:**
```json
{
  "name": "John Doe",
  "date_of_birth": "1990-05-15",
  "contact": "9876543210"
}
```

**Response (201 Created):**
```json
{
  "id": 1,
  "name": "John Doe",
  "date_of_birth": "1990-05-15",
  "contact": "9876543210"
}
```

---

## Appointments

### 1. Get All Appointments
**GET** `/appointments/`

**Response (200 OK):**
```json
[
  {
    "id": 1,
    "patient_id": 1,
    "doctor_id": 1,
    "scheduled_at": "2026-07-10T10:00:00"
  }
]
```

---

### 2. Get Specific Appointment
**GET** `/appointments/{appointment_id}`

Example: `GET /appointments/1`

**Response (200 OK):**
```json
{
  "id": 1,
  "patient_id": 1,
  "doctor_id": 1,
  "scheduled_at": "2026-07-10T10:00:00"
}
```

---

### 3. Create New Appointment
**POST** `/appointments/`

**Headers:**
```
Content-Type: application/json
```

**Request Body:**
```json
{
  "patient_id": 1,
  "doctor_id": 1,
  "scheduled_at": "2026-07-10T10:00:00"
}
```

**Response (201 Created):**
```json
{
  "id": 1,
  "patient_id": 1,
  "doctor_id": 1,
  "scheduled_at": "2026-07-10T10:00:00"
}
```

---

## Wards

### 1. Get All Wards
**GET** `/wards/`

**Response (200 OK):**
```json
[
  {
    "id": 1,
    "name": "Ward A",
    "department_id": 1
  }
]
```

---

### 2. Get Specific Ward
**GET** `/wards/{ward_id}`

Example: `GET /wards/1`

**Response (200 OK):**
```json
{
  "id": 1,
  "name": "Ward A",
  "department_id": 1
}
```

---

### 3. Create New Ward
**POST** `/wards/`

**Headers:**
```
Content-Type: application/json
```

**Request Body:**
```json
{
  "name": "Ward A",
  "department_id": 1
}
```

**Response (201 Created):**
```json
{
  "id": 1,
  "name": "Ward A",
  "department_id": 1
}
```

---

## Rooms

### 1. Get All Rooms
**GET** `/rooms/`

**Response (200 OK):**
```json
[
  {
    "id": 1,
    "number": "101",
    "ward_id": 1
  }
]
```

---

### 2. Get Specific Room
**GET** `/rooms/{room_id}`

Example: `GET /rooms/1`

**Response (200 OK):**
```json
{
  "id": 1,
  "number": "101",
  "ward_id": 1
}
```

---

### 3. Create New Room
**POST** `/rooms/`

**Headers:**
```
Content-Type: application/json
```

**Request Body:**
```json
{
  "number": "101",
  "ward_id": 1
}
```

**Response (201 Created):**
```json
{
  "id": 1,
  "number": "101",
  "ward_id": 1
}
```

---

## Medicines

### 1. Get All Medicines
**GET** `/medicines/`

**Response (200 OK):**
```json
[
  {
    "id": 1,
    "name": "Aspirin",
    "price": 50.00
  }
]
```

---

### 2. Get Specific Medicine
**GET** `/medicines/{medicine_id}`

Example: `GET /medicines/1`

**Response (200 OK):**
```json
{
  "id": 1,
  "name": "Aspirin",
  "price": 50.00
}
```

---

### 3. Create New Medicine
**POST** `/medicines/`

**Headers:**
```
Content-Type: application/json
```

**Request Body:**
```json
{
  "name": "Aspirin",
  "price": 50.00
}
```

**Response (201 Created):**
```json
{
  "id": 1,
  "name": "Aspirin",
  "price": 50.00
}
```

---

## Prescriptions

### 1. Get All Prescriptions
**GET** `/prescriptions/`

**Response (200 OK):**
```json
[
  {
    "id": 1,
    "patient_id": 1,
    "medicine_id": 1,
    "dosage": "500mg"
  }
]
```

---

### 2. Get Specific Prescription
**GET** `/prescriptions/{prescription_id}`

Example: `GET /prescriptions/1`

**Response (200 OK):**
```json
{
  "id": 1,
  "patient_id": 1,
  "medicine_id": 1,
  "dosage": "500mg"
}
```

---

### 3. Create New Prescription
**POST** `/prescriptions/`

**Headers:**
```
Content-Type: application/json
```

**Request Body:**
```json
{
  "patient_id": 1,
  "medicine_id": 1,
  "dosage": "500mg"
}
```

**Response (201 Created):**
```json
{
  "id": 1,
  "patient_id": 1,
  "medicine_id": 1,
  "dosage": "500mg"
}
```

---

## Bills

### 1. Get All Bills
**GET** `/bills/`

**Response (200 OK):**
```json
[
  {
    "id": 1,
    "patient_id": 1,
    "amount": 5000.00,
    "created_at": "2026-07-04T10:00:00"
  }
]
```

---

### 2. Get Specific Bill
**GET** `/bills/{bill_id}`

Example: `GET /bills/1`

**Response (200 OK):**
```json
{
  "id": 1,
  "patient_id": 1,
  "amount": 5000.00,
  "created_at": "2026-07-04T10:00:00"
}
```

---

### 3. Create New Bill
**POST** `/bills/`

**Headers:**
```
Content-Type: application/json
```

**Request Body:**
```json
{
  "patient_id": 1,
  "amount": 5000.00,
  "created_at": "2026-07-04T10:00:00"
}
```

**Response (201 Created):**
```json
{
  "id": 1,
  "patient_id": 1,
  "amount": 5000.00,
  "created_at": "2026-07-04T10:00:00"
}
```

---

## Payments

### 1. Get All Payments
**GET** `/payments/`

**Response (200 OK):**
```json
[
  {
    "id": 1,
    "bill_id": 1,
    "amount": 5000.00,
    "paid_at": "2026-07-04T10:00:00"
  }
]
```

---

### 2. Get Specific Payment
**GET** `/payments/{payment_id}`

Example: `GET /payments/1`

**Response (200 OK):**
```json
{
  "id": 1,
  "bill_id": 1,
  "amount": 5000.00,
  "paid_at": "2026-07-04T10:00:00"
}
```

---

### 3. Create New Payment
**POST** `/payments/`

**Headers:**
```
Content-Type: application/json
```

**Request Body:**
```json
{
  "bill_id": 1,
  "amount": 5000.00,
  "paid_at": "2026-07-04T10:00:00"
}
```

**Response (201 Created):**
```json
{
  "id": 1,
  "bill_id": 1,
  "amount": 5000.00,
  "paid_at": "2026-07-04T10:00:00"
}
```

---

## Settings

### 1. Get All Settings
**GET** `/settings/`

**Response (200 OK):**
```json
[
  {
    "id": 1,
    "key": "hospital_name",
    "value": "City Hospital"
  }
]
```

---

### 2. Get Specific Setting
**GET** `/settings/{setting_id}`

Example: `GET /settings/1`

**Response (200 OK):**
```json
{
  "id": 1,
  "key": "hospital_name",
  "value": "City Hospital"
}
```

---

### 3. Create New Setting
**POST** `/settings/`

**Headers:**
```
Content-Type: application/json
```

**Request Body:**
```json
{
  "key": "hospital_name",
  "value": "City Hospital"
}
```

**Response (201 Created):**
```json
{
  "id": 1,
  "key": "hospital_name",
  "value": "City Hospital"
}
```

---

## Testing Sequence

Follow this order in Postman for smooth testing:

### Phase 1: Setup
1. **POST** `/auth/register-admin` - Create admin account
2. **POST** `/hospitals/` - Create hospital
3. **POST** `/roles/` - Create role

### Phase 2: Authentication & Verification
4. **POST** `/auth/login` - Login with admin credentials
5. **GET** `/users/` - View all users
6. **GET** `/roles/` - View all roles
7. **GET** `/hospitals/` - View all hospitals

### Phase 3: Create Medical Structure
8. **POST** `/departments/` - Create department
9. **POST** `/wards/` - Create ward
10. **POST** `/rooms/` - Create room

### Phase 4: Create People
11. **POST** `/doctors/` - Create doctor
12. **POST** `/patients/` - Create patient
13. **POST** `/users/` - Create regular user

### Phase 5: Medical Operations
14. **POST** `/appointments/` - Create appointment
15. **POST** `/medicines/` - Create medicine
16. **POST** `/prescriptions/` - Create prescription

### Phase 6: Financial Management
17. **POST** `/bills/` - Create bill
18. **POST** `/payments/` - Create payment

### Phase 7: Configuration
19. **POST** `/settings/` - Create setting
20. **GET** `/settings/` - View all settings

### Verification Phase
21. **GET** `/appointments/` - Verify appointments
22. **GET** `/prescriptions/` - Verify prescriptions
23. **GET** `/bills/` - Verify bills
24. **GET** `/payments/` - Verify payments

---

## HTTP Status Codes

| Code | Meaning |
|------|---------|
| 200 | OK - Request successful (GET) |
| 201 | Created - Resource created successfully (POST) |
| 400 | Bad Request - Invalid input |
| 401 | Unauthorized - Invalid credentials |
| 404 | Not Found - Resource doesn't exist |
| 500 | Internal Server Error - Server error |

---

## Notes

- All POST requests require `Content-Type: application/json` header
- Hospital IDs, Department IDs, Doctor IDs, Patient IDs must exist before creating related resources
- Dates should be in ISO format: `YYYY-MM-DDTHH:MM:SS`
- Replace `{id}` placeholders with actual IDs from created resources
- All passwords are hashed and stored securely
- Keep track of IDs returned from POST requests for use in subsequent requests

