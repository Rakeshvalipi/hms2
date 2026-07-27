# BILLS API - POSTMAN ERROR TROUBLESHOOTING GUIDE

## ❌ 500 Internal Server Error - Cause & Solution

### Root Cause
The error occurs because:
1. **Patient ID doesn't exist** - Bill requires patient_id that exists in database
2. **Hospital ID doesn't exist** - Bill requires hospital_id that exists in database
3. **Date format issue** - Bill_date must be in YYYY-MM-DD format
4. **Database connection issue** - SQLite database file missing

---

## ✅ SOLUTION: Create Prerequisites First

### Step 1: Start the Server
Open a terminal and run:
```bash
cd c:\Users\rakes\OneDrive\Desktop\pythonproject
python main.py
```

Or:
```bash
cd c:\Users\rakes\OneDrive\Desktop\pythonproject\hospital_management
python run.py
```

**Wait for message:** 
```
INFO:     Uvicorn running on http://127.0.0.1:8000
```

---

### Step 2: Create Hospital (REQUIRED FIRST)

**In Postman:**

**Method:** POST  
**URL:** `http://127.0.0.1:8000/hospitals/`

**Headers:**
```
Content-Type: application/json
```

**Body:**
```json
{
  "name": "City Hospital",
  "address": "123 Main St",
  "phone": "1234567890",
  "email": "info@hospital.com",
  "status": "ACTIVE"
}
```

**Expected Response (201 Created):**
```json
{
  "id": 1,
  "name": "City Hospital",
  "address": "123 Main St",
  "phone": "1234567890",
  "email": "info@hospital.com",
  "status": "ACTIVE"
}
```

✅ **Save the hospital_id = 1**

---

### Step 3: Create Patient (REQUIRED SECOND)

**Method:** POST  
**URL:** `http://127.0.0.1:8000/patients/`

**Headers:**
```
Content-Type: application/json
```

**Body:**
```json
{
  "name": "John Doe",
  "date_of_birth": "1990-05-15",
  "contact": "9876543210"
}
```

**Expected Response (201 Created):**
```json
{
  "id": 1,
  "name": "John Doe",
  "date_of_birth": "1990-05-15",
  "contact": "9876543210"
}
```

✅ **Save the patient_id = 1**

---

### Step 4: NOW Create Bill (AFTER Prerequisites)

**Method:** POST  
**URL:** `http://127.0.0.1:8000/bills/`

**Headers:**
```
Content-Type: application/json
```

**Body:**
```json
{
  "hospital_id": 1,
  "patient_id": 1,
  "bill_number": "BILL-2026-001",
  "bill_date": "2026-07-04",
  "consultation_fee": 500.00,
  "room_charges": 2000.00,
  "medicine_charges": 1500.00,
  "other_charges": 300.00,
  "total_amount": 4300.00,
  "payment_status": "PENDING",
  "status": "ACTIVE"
}
```

**Expected Response (201 Created):**
```json
{
  "id": 1,
  "hospital_id": 1,
  "patient_id": 1,
  "bill_number": "BILL-2026-001",
  "bill_date": "2026-07-04",
  "consultation_fee": 500.00,
  "room_charges": 2000.00,
  "medicine_charges": 1500.00,
  "other_charges": 300.00,
  "total_amount": 4300.00,
  "payment_status": "PENDING",
  "status": "ACTIVE"
}
```

✅ **Success! Bill created**

---

## 🚫 Common Errors & Fixes

### Error 1: "Foreign key constraint failed"

**Cause:** Patient or Hospital doesn't exist

**Fix:**
1. Create Hospital first
2. Create Patient second
3. Use the correct IDs returned from those requests

---

### Error 2: "Internal Server Error" (No details)

**Cause:** Could be:
- Missing prerequisites
- Wrong data types
- Database file missing

**Fix:**
1. Check server terminal for actual error
2. Verify hospital and patient exist
3. Use correct field types (dates as YYYY-MM-DD)

---

### Error 3: Invalid date format

**Wrong:**
```json
{
  "bill_date": "07-04-2026"  ❌
}
```

**Correct:**
```json
{
  "bill_date": "2026-07-04"  ✅
}
```

---

## ✅ Complete Testing Sequence

Follow this **exact order** in Postman:

### 1. Create Hospital
```
POST http://127.0.0.1:8000/hospitals/
{
  "name": "City Hospital",
  "address": "123 Main St",
  "phone": "1234567890",
  "email": "info@hospital.com",
  "status": "ACTIVE"
}
```
✅ Save hospital_id

### 2. Create Patient
```
POST http://127.0.0.1:8000/patients/
{
  "name": "John Doe",
  "date_of_birth": "1990-05-15",
  "contact": "9876543210"
}
```
✅ Save patient_id

### 3. Create Bill
```
POST http://127.0.0.1:8000/bills/
{
  "hospital_id": 1,
  "patient_id": 1,
  "bill_number": "BILL-2026-001",
  "bill_date": "2026-07-04",
  "consultation_fee": 500.00,
  "room_charges": 2000.00,
  "medicine_charges": 1500.00,
  "other_charges": 300.00,
  "total_amount": 4300.00,
  "payment_status": "PENDING",
  "status": "ACTIVE"
}
```
✅ Should return 201 Created

### 4. Get All Bills
```
GET http://127.0.0.1:8000/bills/
```
✅ Should show your created bill

### 5. Get Specific Bill
```
GET http://127.0.0.1:8000/bills/1
```
✅ Should show the bill details

---

## Debug Tips

### Tip 1: Check Server Terminal
Look for error messages in the terminal running the server

### Tip 2: Verify Prerequisites Exist
```
GET http://127.0.0.1:8000/hospitals/
GET http://127.0.0.1:8000/patients/
```

Both should return arrays with your created records

### Tip 3: Use Correct IDs
Match the IDs returned from hospital and patient creation

### Tip 4: Check Data Types
- hospital_id: integer
- patient_id: string
- bill_number: string
- bill_date: string (YYYY-MM-DD)
- consultation_fee: number
- room_charges: number
- medicine_charges: number
- other_charges: number
- total_amount: number
- payment_status: string (optional)
- status: string (optional)

---

## Bill Fields Summary

| Field | Type | Required | Format | Example |
|-------|------|----------|--------|---------|
| hospital_id | integer | ✅ Yes | Must exist | 1 |
| patient_id | integer | ✅ Yes | Must exist | 1 |
| bill_number | string | ✅ Yes | Any unique string | BILL-2026-001 |
| bill_date | string | ✅ Yes | YYYY-MM-DD | 2026-07-04 |
| consultation_fee | number | ❌ Optional | Decimal | 500.00 |
| room_charges | number | ❌ Optional | Decimal | 2000.00 |
| medicine_charges | number | ❌ Optional | Decimal | 1500.00 |
| other_charges | number | ❌ Optional | Decimal | 300.00 |
| total_amount | number | ✅ Yes | Decimal | 4300.00 |
| payment_status | string | ❌ Optional | PENDING/PAID/PARTIAL | PENDING |
| status | string | ❌ Optional | ACTIVE/CANCELLED/DRAFT | ACTIVE |

---

## Postman Environment Variables (Optional)

Create these in Postman for easier testing:

```
base_url = http://127.0.0.1:8000
hospital_id = 1
patient_id = 1
bill_id = 1
```

Then use in requests:
```
{{base_url}}/bills/
```

---

**Try the exact sequence above and let me know if you still get errors!** 🚀

