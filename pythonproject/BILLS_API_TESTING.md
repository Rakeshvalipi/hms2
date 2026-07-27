# Bills API - Complete Testing Guide for Postman

## Base URL
```
http://127.0.0.1:8000
```

---

## Prerequisites (Create Before Testing Bills)

Before testing bills, make sure you have:

### 1. Hospital Created
```
POST http://127.0.0.1:8000/hospitals/
```

**Body:**
```json
{
  "name": "City Hospital",
  "address": "123 Main St",
  "phone": "1234567890",
  "email": "info@cityhospital.com",
  "status": "ACTIVE"
}
```

**Response:**
- Note the `id` (hospital_id = 1)

---

### 2. Patient Created
```
POST http://127.0.0.1:8000/patients/
```

**Body:**
```json
{
  "name": "John Doe",
  "date_of_birth": "1990-05-15",
  "contact": "9876543210"
}
```

**Response:**
- Note the `id` (patient_id = 1)

---

## Bills API Endpoints

### 1. GET All Bills
**Endpoint:** `GET /bills/`

**URL:**
```
http://127.0.0.1:8000/bills/
```

**Headers:**
```
Content-Type: application/json
```

**Response (200 OK):**
```json
[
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
    "status": "ACTIVE",
    "id": 1
  }
]
```

---

### 2. GET Specific Bill
**Endpoint:** `GET /bills/{bill_id}`

**URL:**
```
http://127.0.0.1:8000/bills/1
```

**Headers:**
```
Content-Type: application/json
```

**Response (200 OK):**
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
  "status": "ACTIVE",
  "id": 1
}
```

---

### 3. CREATE Bill ✅ FIXED
**Endpoint:** `POST /bills/`

**URL:**
```
http://127.0.0.1:8000/bills/
```

**Headers:**
```
Content-Type: application/json
```

**Request Body:**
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

**Field Descriptions:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| hospital_id | integer | ✅ Yes | ID of the hospital |
| patient_id | integer | ✅ Yes | ID of the patient |
| bill_number | string | ✅ Yes | Unique bill identifier (e.g., BILL-2026-001) |
| bill_date | date | ✅ Yes | Date of the bill (YYYY-MM-DD format) |
| consultation_fee | float | ❌ Optional | Doctor consultation charges |
| room_charges | float | ❌ Optional | Hospital room/bed charges |
| medicine_charges | float | ❌ Optional | Medicine/pharmacy charges |
| other_charges | float | ❌ Optional | Miscellaneous charges |
| total_amount | float | ✅ Yes | Total bill amount |
| payment_status | string | ❌ Optional | Status of payment (PENDING, PAID, PARTIAL) |
| status | string | ❌ Optional | Bill status (ACTIVE, CANCELLED, DRAFT) |

**Response (201 Created):**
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
  "status": "ACTIVE",
  "id": 1
}
```

---

## Bill Calculation Example

### Simple Bill
```json
{
  "hospital_id": 1,
  "patient_id": 1,
  "bill_number": "BILL-2026-002",
  "bill_date": "2026-07-05",
  "consultation_fee": 500.00,
  "total_amount": 500.00,
  "payment_status": "PENDING",
  "status": "ACTIVE"
}
```

### Complex Bill (Full Breakdown)
```json
{
  "hospital_id": 1,
  "patient_id": 1,
  "bill_number": "BILL-2026-003",
  "bill_date": "2026-07-06",
  "consultation_fee": 500.00,
  "room_charges": 5000.00,
  "medicine_charges": 2500.00,
  "other_charges": 500.00,
  "total_amount": 8500.00,
  "payment_status": "PAID",
  "status": "ACTIVE"
}
```

**Calculation:**
```
total_amount = consultation_fee + room_charges + medicine_charges + other_charges
             = 500 + 5000 + 2500 + 500
             = 8500.00
```

---

## Error Scenarios

### 1. Bill Not Found
**Request:**
```
GET http://127.0.0.1:8000/bills/999
```

**Response (404 Not Found):**
```json
{
  "detail": "Bill not found"
}
```

---

### 2. Missing Required Fields
**Request Body (Missing bill_number):**
```json
{
  "hospital_id": 1,
  "patient_id": 1,
  "bill_date": "2026-07-04",
  "total_amount": 5000.00
}
```

**Response (422 Unprocessable Entity):**
```json
{
  "detail": [
    {
      "loc": ["body", "bill_number"],
      "msg": "field required",
      "type": "value_error.missing"
    }
  ]
}
```

---

### 3. Invalid Patient ID
**Request Body:**
```json
{
  "hospital_id": 1,
  "patient_id": 999,
  "bill_number": "BILL-2026-004",
  "bill_date": "2026-07-04",
  "total_amount": 5000.00
}
```

**Response (500 Internal Server Error):**
```json
{
  "detail": "Foreign key constraint failed"
}
```

**Solution:** Create the patient first

---

## Postman Test Sequence

### Phase 1: Setup
1. **POST** `/hospitals/` - Create hospital (get hospital_id = 1)
2. **POST** `/patients/` - Create patient (get patient_id = 1)

### Phase 2: Create Bills
3. **POST** `/bills/` - Create simple bill
4. **POST** `/bills/` - Create complex bill
5. **POST** `/bills/` - Create another bill with different patient

### Phase 3: Read Bills
6. **GET** `/bills/` - Get all bills
7. **GET** `/bills/1` - Get first bill
8. **GET** `/bills/2` - Get second bill
9. **GET** `/bills/3` - Get third bill

### Phase 4: Error Testing
10. **GET** `/bills/999` - Test not found error
11. **POST** `/bills/` - Test missing required fields
12. **POST** `/bills/` - Test invalid patient_id

---

## Postman Collection Setup

### Environment Variables (Optional)
Create these variables in Postman for easier testing:

```
hospital_id = 1
patient_id = 1
bill_id = 1
base_url = http://127.0.0.1:8000
```

### Use in Requests
```
GET {{base_url}}/bills/{{bill_id}}
```

---

## Common Issues & Solutions

| Issue | Cause | Solution |
|-------|-------|----------|
| 404 Bill not found | Wrong bill_id | Verify bill exists with GET /bills/ |
| 422 Invalid data | Wrong field types | Check field types match schema |
| 500 Server error | Invalid patient_id | Create patient first, use correct ID |
| Missing response | Server not running | Start server: python run.py |
| CORS error | Frontend request | Add CORS headers in main.py |

---

## Bill Status Values

| Status | Meaning |
|--------|---------|
| ACTIVE | Bill is active and valid |
| CANCELLED | Bill has been cancelled |
| DRAFT | Bill is draft, not finalized |

## Payment Status Values

| Status | Meaning |
|--------|---------|
| PENDING | Payment not yet made |
| PAID | Full payment received |
| PARTIAL | Partial payment received |

---

## Related APIs

After creating a bill, you might want to:

1. **Create Payment** - Record payment for the bill
   ```
   POST /payments/
   ```

2. **View Patient** - Check patient details
   ```
   GET /patients/{patient_id}
   ```

3. **View Hospital** - Check hospital details
   ```
   GET /hospitals/{hospital_id}
   ```

---

## Summary

✅ **Bills API is now correctly implemented**

**Changes made:**
- Fixed router to match schema fields
- Now accepts all detailed fields (consultation_fee, room_charges, etc.)
- Supports flexible billing with optional breakdown

**Ready for Postman testing!**

