import requests
import json

# Get doctors
print("Available Doctors:")
response = requests.get('http://127.0.0.1:8000/doctors/')
doctors = response.json()
for doc in doctors:
    print(f"  ID: {doc.get('id', 'N/A')}, Name: {doc.get('name', 'N/A')}")

print("\nAvailable Patients:")
response = requests.get('http://127.0.0.1:8000/patients/')
patients = response.json()
for pat in patients:
    print(f"  ID: {pat.get('id', 'N/A')}, Name: {pat.get('name', 'N/A')}")

print("\n" + "="*60)
print("Testing Appointment Creation with Valid IDs")
print("="*60)

if doctors and patients:
    from datetime import datetime, timedelta
    tomorrow = (datetime.now() + timedelta(days=1)).date()
    
    appointment_data = {
        "hospital_id": 1,
        "patient_id": patients[0].get('id'),
        "doctor_id": doctors[0].get('id'),
        "appointment_number": f"APT-TEST-{int(datetime.now().timestamp())}",
        "appointment_date": str(tomorrow),
        "appointment_time": "10:00:00",
        "symptoms": "Test appointment",
        "notes": "Connection test",
        "appointment_status": "SCHEDULED",
        "status": "ACTIVE"
    }
    
    print(f"\nPayload: {json.dumps(appointment_data, indent=2)}")
    
    response = requests.post('http://127.0.0.1:8000/appointments/', json=appointment_data)
    print(f"\nStatus: {response.status_code}")
    print(f"Response: {json.dumps(response.json(), indent=2)}")
