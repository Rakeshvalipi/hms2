# Admission Form - API Documentation & Fix Guide

## Issue Explanation

The error you're seeing: **`422 (Unprocessable Entity)`** from `GET /api/admissions/:1`

### Root Cause
The frontend was making requests with invalid data format or to wrong endpoints. The `:1` suggests it was trying to fetch an admission with ID, but the ID wasn't being properly passed.

## Solution

### 1. **New Endpoint Created**
Added a GET endpoint to fetch static data for the admission form:

```
GET /api/admissions/static-data/form
```

**Response Format:**
```json
{
  "hospitals": [
    {
      "id": 1,
      "name": "Hospital Name",
      "address": "Address",
      "phone": "Phone",
      "email": "Email",
      "status": "Active"
    }
  ],
  "patients": [
    {
      "id": 1,
      "patientNumber": "PAT0001",
      "name": "Full Name",
      "firstName": "First",
      "lastName": "Last",
      "gender": "M/F",
      "dateOfBirth": "1990-01-01",
      "bloodGroup": "O+",
      "mobile": "1234567890",
      "email": "email@example.com",
      "address": "Address",
      "hospitalId": 1,
      "status": "Active"
    }
  ],
  "doctors": [
    {
      "id": 1,
      "name": "Dr. Name",
      "firstName": "First",
      "lastName": "Last",
      "specialization": "Cardiology",
      "qualification": "MBBS",
      "mobile": "1234567890",
      "email": "doctor@example.com",
      "consultationFee": 500,
      "hospitalId": 1,
      "departmentId": 1,
      "status": "Active"
    }
  ],
  "wards": [
    {
      "id": 1,
      "name": "Ward A",
      "wardType": "General",
      "totalRooms": 10,
      "hospitalId": 1,
      "departmentId": 1,
      "status": "Active"
    }
  ],
  "rooms": [
    {
      "id": 1,
      "number": "101",
      "roomType": "Standard",
      "roomCharge": 500,
      "wardId": 1,
      "hospitalId": 1,
      "status": "Available"
    }
  ],
  "admissionTypes": ["Emergency", "Scheduled", "Routine", "Urgent"],
  "admissionStatuses": ["ADMITTED", "DISCHARGED", "PENDING", "CANCELLED"]
}
```

### 2. **New HTML Form Created**
Created `/app/static/admission_form.html` with:
- **Features:**
  - Form with proper validation
  - Fetches all static data on load
  - Proper error handling
  - Success/error messages
  - Professional UI
  - All required and optional fields

### 3. **How to Access the Form**

**Option A: Direct HTML File**
```
http://localhost:8000/admission_form.html
```

**Option B: Create a route to serve it (Optional)**
Add this to your `main.py`:
```python
@app.get("/admission")
async def admission_form():
    with open("hospital_management/app/static/admission_form.html", "r") as f:
        return HTMLResponse(content=f.read())
```

Then access it at:
```
http://localhost:8000/admission
```

## API Endpoints Summary

### Create Admission
```
POST /api/admissions/
Content-Type: application/json

{
  "hospitalId": 1,
  "patientId": 1,
  "doctorId": 1,
  "admissionDate": "2026-07-16",
  "dischargeDate": null,
  "admissionType": "Emergency",
  "wardName": "Ward A",
  "roomNumber": "101",
  "bedNumber": "3-12",
  "diagnosisText": "Fever and cough",
  "admissionStatus": "ADMITTED",
  "remarks": "Initial observation needed",
  "createdBy": 1,
  "updatedBy": 1
}
```

### Get All Admissions
```
GET /api/admissions/
```

### Get Single Admission
```
GET /api/admissions/{id}
```

### Update Admission
```
PUT /api/admissions/{id}
```

## Common 422 Errors - Solutions

| Error | Cause | Solution |
|-------|-------|----------|
| Missing required field | Field value is null/empty | Fill all required fields |
| Invalid data type | Sending string instead of number | Convert IDs to integers |
| Wrong date format | Date format mismatch | Use ISO format: YYYY-MM-DD |
| [object Object] in form | Object not serialized to string | Use proper field names |

## Frontend Request Format

**Required:**
- `hospitalId` (integer)
- `patientId` (integer)
- `doctorId` (integer)
- `admissionDate` (date: YYYY-MM-DD)
- `admissionType` (string)
- `wardName` (string)
- `roomNumber` (string)

**Optional:**
- `dischargeDate` (date)
- `bedNumber` (string)
- `diagnosisText` (string)
- `admissionStatus` (string)
- `remarks` (string)

## Testing the API

### Using cURL:
```bash
curl -X POST "http://localhost:8000/api/admissions/" \
  -H "Content-Type: application/json" \
  -d '{
    "hospitalId": 1,
    "patientId": 1,
    "doctorId": 1,
    "admissionDate": "2026-07-16",
    "admissionType": "Emergency",
    "wardName": "Ward A",
    "roomNumber": "101",
    "bedNumber": "3-12"
  }'
```

### Using Python:
```python
import requests

payload = {
    "hospitalId": 1,
    "patientId": 1,
    "doctorId": 1,
    "admissionDate": "2026-07-16",
    "admissionType": "Emergency",
    "wardName": "Ward A",
    "roomNumber": "101",
    "bedNumber": "3-12"
}

response = requests.post(
    "http://localhost:8000/api/admissions/",
    json=payload
)

print(response.json())
```

## Files Modified

1. **`app/routers/admissions.py`**
   - Added `Hospital`, `Ward`, `Room` imports
   - Added `GET /static-data/form` endpoint

2. **`app/static/admission_form.html`** (NEW)
   - Professional admission form with validation
   - Auto-loads static data
   - Handles form submission

## Next Steps

1. ✅ Backend endpoint created (`/admissions/static-data/form`)
2. ✅ HTML form created and styled
3. Test the form at: `http://localhost:8000/admission_form.html`
4. If using React/custom frontend, ensure it:
   - Fetches from `/api/admissions/static-data/form`
   - Sends data in the correct camelCase format shown above
   - Handles validation errors properly

---

**If you're still getting 422 errors:**
1. Open browser DevTools → Console
2. Check the request payload being sent
3. Compare with the format shown in "API Endpoints Summary"
4. Verify all required fields are present and have valid values
