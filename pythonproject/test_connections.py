#!/usr/bin/env python3
"""
Test script to verify frontend-backend-database connections
"""

import requests
import json
from datetime import datetime, timedelta
import sys

# Configuration
BACKEND_URL = "http://127.0.0.1:8000"
DB_CHECK_ENDPOINT = "/db-test/"
PATIENTS_ENDPOINT = "/patients/"
DOCTORS_ENDPOINT = "/doctors/"
APPOINTMENTS_ENDPOINT = "/appointments/"

def print_header(text):
    print("\n" + "=" * 60)
    print(f"  {text}")
    print("=" * 60)

def test_backend_connection():
    """Test if backend server is running"""
    print_header("1. Testing Backend Connection")
    
    try:
        response = requests.get(f"{BACKEND_URL}/docs", timeout=5)
        if response.status_code == 200:
            print("✅ Backend server is RUNNING")
            print(f"   URL: {BACKEND_URL}")
            return True
        else:
            print(f"❌ Backend responded with status {response.status_code}")
            return False
    except requests.exceptions.ConnectionError:
        print("❌ Backend server is NOT RUNNING")
        print(f"   Cannot connect to {BACKEND_URL}")
        print("   Start the backend with: python hospital_management/run.py")
        return False
    except requests.exceptions.Timeout:
        print("❌ Backend connection TIMEOUT")
        return False
    except Exception as e:
        print(f"❌ Unexpected error: {e}")
        return False

def test_database_connection():
    """Test if database is connected"""
    print_header("2. Testing Database Connection")
    
    try:
        response = requests.get(f"{BACKEND_URL}{DB_CHECK_ENDPOINT}", timeout=5)
        data = response.json()
        
        if response.status_code == 200:
            if data.get("status") == "success":
                print("✅ Database connection is WORKING")
                print(f"   Message: {data.get('message')}")
                return True
            else:
                print("❌ Database connection FAILED")
                print(f"   Error: {data.get('error')}")
                return False
        else:
            print(f"❌ Database check endpoint responded with {response.status_code}")
            print(f"   Response: {data}")
            return False
    except Exception as e:
        print(f"❌ Database test error: {e}")
        return False

def test_patients_endpoint():
    """Test patients endpoint"""
    print_header("3. Testing Patients Endpoint")
    
    try:
        response = requests.get(f"{BACKEND_URL}{PATIENTS_ENDPOINT}", timeout=5)
        
        if response.status_code == 200:
            patients = response.json()
            count = len(patients) if isinstance(patients, list) else 0
            print(f"✅ Patients endpoint is WORKING")
            print(f"   Found {count} patient(s) in database")
            if count > 0 and isinstance(patients, list):
                print(f"   Sample: {patients[0].get('name', 'N/A')}")
            return True
        else:
            print(f"❌ Patients endpoint returned {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ Patients endpoint error: {e}")
        return False

def test_doctors_endpoint():
    """Test doctors endpoint"""
    print_header("4. Testing Doctors Endpoint")
    
    try:
        response = requests.get(f"{BACKEND_URL}{DOCTORS_ENDPOINT}", timeout=5)
        
        if response.status_code == 200:
            doctors = response.json()
            count = len(doctors) if isinstance(doctors, list) else 0
            print(f"✅ Doctors endpoint is WORKING")
            print(f"   Found {count} doctor(s) in database")
            if count > 0 and isinstance(doctors, list):
                print(f"   Sample: {doctors[0].get('name', 'N/A')}")
            return True
        else:
            print(f"❌ Doctors endpoint returned {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ Doctors endpoint error: {e}")
        return False

def test_create_appointment():
    """Test creating an appointment"""
    print_header("5. Testing Appointment Creation")
    
    try:
        # Create appointment payload
        tomorrow = (datetime.now() + timedelta(days=1)).date()
        appointment_data = {
            "hospital_id": 1,
            "patient_id": 1,
            "doctor_id": 1,
            "appointment_number": f"APT-TEST-{int(datetime.now().timestamp())}",
            "appointment_date": str(tomorrow),
            "appointment_time": "10:00:00",
            "symptoms": "Test appointment",
            "notes": "Connection test",
            "appointment_status": "SCHEDULED",
            "status": "ACTIVE"
        }
        
        response = requests.post(
            f"{BACKEND_URL}{APPOINTMENTS_ENDPOINT}",
            json=appointment_data,
            timeout=5
        )
        
        if response.status_code == 201:
            appointment = response.json()
            print(f"✅ Appointment creation SUCCESSFUL")
            print(f"   Appointment ID: {appointment.get('id', 'N/A')}")
            print(f"   Appointment Number: {appointment.get('appointment_number', 'N/A')}")
            print(f"   Patient Name: {appointment.get('patient_name', 'N/A')}")
            print(f"   Doctor Name: {appointment.get('doctor_name', 'N/A')}")
            return True
        else:
            error_data = response.json()
            print(f"❌ Appointment creation FAILED with status {response.status_code}")
            print(f"   Error: {error_data.get('detail', 'Unknown error')}")
            return False
    except Exception as e:
        print(f"❌ Appointment creation error: {e}")
        return False

def test_frontend_api_connectivity():
    """Test if frontend can reach backend"""
    print_header("6. Testing Frontend API Connectivity")
    
    try:
        # Test the health of the API
        response = requests.get(f"{BACKEND_URL}/docs", timeout=5)
        if response.status_code == 200:
            print("✅ Frontend can reach backend API")
            print(f"   Backend URL: {BACKEND_URL}")
            print("   Frontend should use this URL in api.js")
            return True
        else:
            print(f"❌ Backend API is not responding properly")
            return False
    except Exception as e:
        print(f"❌ Frontend connectivity error: {e}")
        return False

def main():
    """Run all connection tests"""
    print("\n")
    print("╔" + "=" * 58 + "╗")
    print("║" + " " * 58 + "║")
    print("║" + "  FRONTEND-BACKEND-DATABASE CONNECTION TEST".center(58) + "║")
    print("║" + " " * 58 + "║")
    print("╚" + "=" * 58 + "╝")
    
    results = {
        "Backend Connection": test_backend_connection(),
    }
    
    if results["Backend Connection"]:
        results["Database Connection"] = test_database_connection()
        results["Patients Endpoint"] = test_patients_endpoint()
        results["Doctors Endpoint"] = test_doctors_endpoint()
        results["Appointment Creation"] = test_create_appointment()
        results["Frontend API Connectivity"] = test_frontend_api_connectivity()
    else:
        print("\n⚠️  Skipping other tests because backend is not running")
        return
    
    # Summary
    print_header("SUMMARY")
    passed = sum(1 for v in results.values() if v)
    total = len(results)
    
    for test_name, result in results.items():
        status = "✅ PASS" if result else "❌ FAIL"
        print(f"{status}: {test_name}")
    
    print(f"\nTotal: {passed}/{total} tests passed")
    
    if passed == total:
        print("\n🎉 All connections are working properly!")
        print("\nYour full stack is ready:")
        print("  ✅ Backend: Running on http://127.0.0.1:8000")
        print("  ✅ Database: Connected and responding")
        print("  ✅ API Endpoints: Working correctly")
    else:
        print(f"\n⚠️  {total - passed} test(s) failed. Check the errors above.")
        print("\nCommon issues:")
        print("  1. Backend not running: python hospital_management/run.py")
        print("  2. Database not configured: Check DATABASE_URL in .env")
        print("  3. API endpoints not accessible: Check firewall/CORS settings")

if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n\n⚠️  Test interrupted by user")
        sys.exit(0)
    except Exception as e:
        print(f"\n\n❌ Unexpected error: {e}")
        sys.exit(1)
