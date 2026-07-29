import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../utils/api";
import { useToast } from "../context/ToastContext";

const initialFormData = {
    patientType: "Regular", // Default: Regular (OP) or Emergency

    // Personal details
    firstName: "",
    lastName: "",
    age: "",
    gender: "Male",
    mobile: "",
    alternateMobile: "",
    email: "",
    aadhaar: "",
    maritalStatus: "Single",
    bloodGroup: "O+",
    emergencyContact: "",
    address: "",
    city: "",
    state: "",
    pinCode: "",
    insurance: "",
    allergies: "",
    existingDiseases: "",
    photo: "",

    // OP / Normal specific fields
    department: "Cardiology",
    doctor: "",
    visitReason: "",
    consultationFee: 500,

    // Emergency specific fields
    arrivalMode: "Walk-in",
    triageLevel: "Yellow (Urgent)",
    emergencyCondition: "",
    broughtBy: "",
};

export default function PatientRegistration() {
    const navigate = useNavigate();
    const showToast = useToast();

    const [formData, setFormData] = useState(initialFormData);
    const [doctorsList, setDoctorsList] = useState([]);
    const [patients, setPatients] = useState([]);
    const [loading, setLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [successMessage, setSuccessMessage] = useState("");
    const [lastSavedPatient, setLastSavedPatient] = useState(null);
    const [lastSavedVisit, setLastSavedVisit] = useState(null);

    // Reception Search state
    const [searchQuery, setSearchQuery] = useState("");
    const [existingPatient, setExistingPatient] = useState(null);

    useEffect(() => {
        const loadInitialData = async () => {
            setLoading(true);
            try {
                const [doctorData, patientData] = await Promise.all([
                    api.doctors.list(),
                    api.patients.list(),
                ]);
                setDoctorsList(doctorData || []);
                setPatients(patientData || []);
                if (doctorData && doctorData.length > 0) {
                    const firstDoctor = doctorData.find((d) => d.department === formData.department) || doctorData[0];
                    setFormData((prev) => ({
                        ...prev,
                        doctor: firstDoctor.displayName || firstDoctor.name,
                        consultationFee: firstDoctor.consultation_fee || 500,
                    }));
                }
            } catch (err) {
                console.error("Failed to load reception data", err);
                setErrorMessage("Unable to load doctors and patient records from backend.");
            } finally {
                setLoading(false);
            }
        };

        loadInitialData();
    }, [formData.department]);

    const findPatientByMobile = (mobile) => {
        if (!mobile) return null;
        const cleanMobile = String(mobile).trim();
        return patients.find((p) => String(p.mobile || "").trim() === cleanMobile) || null;
    };

    const searchPatients = (query) => {
        const q = String(query || "").trim().toLowerCase();
        if (!q) return [];
        return patients.filter((patient) => {
            const fullName = `${patient.firstName || ""} ${patient.lastName || ""}`.toLowerCase();
            return (
                String(patient.uhid || "").toLowerCase().includes(q) ||
                String(patient.mobile || "").toLowerCase().includes(q) ||
                fullName.includes(q)
            );
        });
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
        if (errorMessage) setErrorMessage("");

        // If typing mobile, dynamically check if patient already exists!
        if (name === "mobile" && value.trim().length === 10) {
            const found = findPatientByMobile(value.trim());
            if (found) {
                setExistingPatient(found);
                showToast(`Existing patient found with Permanent UHID: ${found.uhid}`, "info");
            } else {
                setExistingPatient(null);
            }
        }
    };

    const handleDoctorChange = (e) => {
        const selectedDoctorName = e.target.value;
        const foundDoctor = doctorsList.find((d) => (d.displayName || d.name) === selectedDoctorName);
        setFormData((prev) => ({
            ...prev,
            doctor: selectedDoctorName,
            consultationFee: foundDoctor ? foundDoctor.consultation_fee : 500,
        }));
    };

    const buildPatientPayload = () => {
        const fullAddress = [
            formData.address,
            formData.city,
            formData.state,
            formData.pinCode ? `PIN: ${formData.pinCode}` : "",
        ]
            .filter(Boolean)
            .join(", ");

        return {
            hospital_id: 1,
            name: formData.firstName.trim(),
            last_name: formData.lastName.trim() || undefined,
            gender: formData.gender || undefined,
            date_of_birth: formData.dateOfBirth || undefined,
            age: formData.age ? Number(formData.age) : undefined,
            blood_group: formData.bloodGroup || undefined,
            mobile: formData.mobile.trim(),
            email: formData.email || undefined,
            address: fullAddress || undefined,
            aadhaar: formData.aadhaar || undefined,
            insurance: formData.insurance || undefined,
            allergies: formData.allergies || undefined,
            existing_diseases: formData.existingDiseases || undefined,
            photo: formData.photo || undefined,
            emergency_contact_name: formData.emergencyContact || undefined,
            emergency_contact_mobile: formData.alternateMobile || undefined,
            department: formData.patientType === "Emergency" ? (formData.department || "Emergency Department") : (formData.department || "General Medicine"),
            assigned_doctor: formData.doctor || undefined,
            status: formData.patientType === "Emergency" ? "Emergency" : "ACTIVE",
            created_by: 1,
            updated_by: 1,
        };
    };

    const createAppointmentPayload = (patient, isEmergency) => {
        const selectedDoctor = doctorsList.find((d) => (d.displayName || d.name) === formData.doctor) || doctorsList[0];
        const appointmentDate = new Date();
        const appointmentDateValue = appointmentDate.toISOString().split("T")[0];
        const appointmentTimeValue = appointmentDate.toTimeString().split(" ")[0].slice(0, 5);

        return {
            hospital_id: 1,
            patient_id: patient.id,
            doctor_id: selectedDoctor?.id || 1,
            appointment_number: `APPT${Date.now()}`,
            appointment_date: appointmentDateValue,
            appointment_time: appointmentTimeValue,
            symptoms: isEmergency ? formData.emergencyCondition : formData.visitReason,
            notes: formData.patientType === "Emergency" ? formData.broughtBy : formData.department,
            appointment_status: "BOOKED",
            status: "ACTIVE",
        };
    };

    const createAppointmentForPatient = async (patient, isEmergency) => {
        if (!patient) return null;
        if (!doctorsList.length) {
            throw new Error("No doctors available. Create doctors in the backend before scheduling appointments.");
        }

        const payload = createAppointmentPayload(patient, isEmergency);
        const appointment = await api.appointments.create(payload);
        return appointment;
    };

    const handlePatientTypeSelect = (type) => {
        setFormData((prev) => ({
            ...prev,
            patientType: type,
        }));
        setErrorMessage("");
        setSuccessMessage("");
    };

    const handlePhotoChange = (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            setFormData((prev) => ({ ...prev, photo: reader.result }));
        };
        reader.readAsDataURL(file);
    };

    const validateForm = () => {
        if (!formData.firstName.trim() || !formData.lastName.trim()) {
            return "Please enter patient's full first and last name.";
        }
        if (!formData.age || Number(formData.age) <= 0) {
            return "Please provide a valid age.";
        }
        if (!formData.mobile.trim() || !/^\d{10}$/.test(formData.mobile.trim())) {
            return "Please enter a valid 10-digit mobile number.";
        }
        if (formData.patientType === "Regular") {
            if (!formData.department) return "Please select a department.";
            if (!formData.doctor) return "Please select an attending doctor.";
            if (!formData.visitReason.trim()) return "Please state the reason for visit.";
        }
        if (formData.patientType === "Emergency") {
            if (!formData.emergencyCondition.trim()) return "Please enter emergency condition description.";
        }
        return "";
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        // If patient already exists, block duplicate registration and redirect to Visit creation
        if (existingPatient) {
            showToast(`Patient already exists! Permanent UHID: ${existingPatient.uhid}. Creating new Visit...`, "warning");
            handleCreateVisitForExisting(existingPatient);
            return;
        }

        const validationError = validateForm();
        if (validationError) {
            setErrorMessage(validationError);
            return;
        }

        try {
            setLoading(true);
            setErrorMessage("");

            const isEmergency = formData.patientType === "Emergency";
            let patientObj = existingPatient;
            let newVisit = null;

            if (existingPatient) {
                patientObj = existingPatient;
            } else {
                const payload = buildPatientPayload();
                patientObj = await api.patients.create(payload);
                setPatients((prev) => [patientObj, ...prev]);
            }

            newVisit = await createAppointmentForPatient(patientObj, isEmergency);
            setLastSavedPatient(patientObj);
            setLastSavedVisit(newVisit);

            const msg = existingPatient
                ? `Existing patient found. Created new appointment ${newVisit?.appointment_number} for UHID ${patientObj.uhid}.`
                : `Registered new patient and created appointment ${newVisit?.appointment_number} for UHID ${patientObj.uhid}.`;
            setSuccessMessage(msg);
            showToast(msg, "success");
        } catch (err) {
            console.error("Registration error", err);
            setErrorMessage(err?.message || "Failed to save patient record. Please check details.");
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = () => {
        const query = searchQuery.trim();
        if (!query) {
            showToast("Enter UHID, mobile number or patient name to search", "info");
            return;
        }
        const matches = searchPatients(query);

        if (matches.length === 0) {
            setExistingPatient(null);
            showToast("No existing patient record found. Proceed to register new patient.", "info");
            return;
        }

        const found = matches[0];
        setExistingPatient(found);
        showToast(`Existing patient found: ${found.firstName} ${found.lastName} (UHID: ${found.uhid})`, "success");
    };

    const handleCreateVisitForExisting = async (patient) => {
        try {
            const isEmergency = formData.patientType === "Emergency";
            const appointment = await createAppointmentForPatient(patient, isEmergency);
            setLastSavedPatient(patient);
            setLastSavedVisit(appointment);
            const msg = `New appointment ${appointment?.appointment_number} created for UHID ${patient.uhid}.`;
            setSuccessMessage(msg);
            showToast(msg, "success");
        } catch (error) {
            console.error("Failed to create appointment for existing patient", error);
            setErrorMessage(error?.message || "Unable to create appointment for existing patient.");
        }
    };

    const handlePrintSlip = () => {
        if (!lastSavedPatient || !lastSavedVisit) return;
        const win = window.open("", "_blank");
        if (!win) return;

        const html = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Registration & OPD Token Slip - ${lastSavedPatient.uhid}</title>
                <style>
                    body { font-family: 'Inter', system-ui, sans-serif; padding: 24px; color: #1e293b; background: #fff; max-width: 520px; margin: 0 auto; }
                    .slip-card { border: 2px solid #e2e8f0; border-radius: 12px; padding: 24px; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
                    .header { text-align: center; border-bottom: 2px dashed #cbd5e1; padding-bottom: 16px; margin-bottom: 16px; }
                    .logo { font-size: 24px; font-weight: 800; color: #176bde; letter-spacing: -0.5px; }
                    .title { font-size: 13px; font-weight: 700; color: #64748b; text-transform: uppercase; margin-top: 4px; }
                    .token-box { background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 12px; text-align: center; margin-bottom: 16px; }
                    .token-num { font-size: 20px; font-weight: 800; color: #1d4ed8; }
                    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; font-size: 13px; margin-bottom: 16px; }
                    .grid-full { grid-column: span 2; }
                    .field-label { color: #64748b; font-size: 11px; text-transform: uppercase; font-weight: 700; display: block; }
                    .field-val { font-weight: 700; color: #0f172a; }
                    .uhid-val { color: #176bde; font-size: 15px; font-weight: 800; }
                    .footer { text-align: center; font-size: 11px; color: #94a3b8; margin-top: 16px; border-top: 1px solid #f1f5f9; padding-top: 12px; }
                </style>
            </head>
            <body>
                <div class="slip-card">
                    <div class="header">
                        <div class="logo">CityCare Hospital</div>
                        <div class="title">Patient Registration & Appointment Slip</div>
                    </div>

                    <div class="token-box">
                        <div style="font-size: 11px; color: #3b82f6; font-weight: 700;">APPOINTMENT TOKEN</div>
                        <div class="token-num">${lastSavedVisit.appointment_number || lastSavedVisit.visitId || `APPT-${Date.now()}`}</div>
                    </div>

                    <div class="grid">
                        <div><span class="field-label">Permanent UHID</span><span class="field-val uhid-val">${lastSavedPatient.uhid}</span></div>
                        <div><span class="field-label">Patient Number</span><span class="field-val">${lastSavedPatient.patient_number || lastSavedPatient.id}</span></div>
                        
                        <div class="grid-full"><span class="field-label">Patient Name</span><span class="field-val" style="font-size: 15px;">${lastSavedPatient.firstName} ${lastSavedPatient.lastName}</span></div>
                        
                        <div><span class="field-label">Age / Gender</span><span class="field-val">${lastSavedPatient.age} Y / ${lastSavedPatient.gender}</span></div>
                        <div><span class="field-label">Mobile</span><span class="field-val">${lastSavedPatient.mobile}</span></div>
                        
                        <div><span class="field-label">Blood Group</span><span class="field-val">${lastSavedPatient.bloodGroup || 'O+'}</span></div>
                        <div><span class="field-label">Visit Type</span><span class="field-val">${formData.patientType}</span></div>
                        
                        <div class="grid-full"><span class="field-label">Attending Doctor & Dept</span><span class="field-val">${formData.doctor || lastSavedVisit.doctor} (${formData.department || 'General Medicine'})</span></div>
                    </div>

                    <div class="footer">
                        Issued on ${new Date().toLocaleString()} • Official CityCare Health Record
                    </div>
                </div>
            </body>
            </html>
        `;
        win.document.write(html);
        win.document.close();
        win.focus();
        win.print();
    };

    return (
        <div className="patient-registration-page">
            <div className="page-heading">
                <div>
                    <span className="page-label">Reception Desk</span>
                    <h2>Patient Registration & Search</h2>
                    <p>Search existing patients first to preserve permanent UHID (HSP000001). Register new patients if not found.</p>
                </div>
                {lastSavedPatient && (
                    <button type="button" className="secondary-button" onClick={handlePrintSlip}>
                        🖨️ Print Visit Slip ({lastSavedVisit?.visitId})
                    </button>
                )}
            </div>

            {/* Reception Step 1: Search Patient */}
            <div className="content-card search-card" style={{ marginBottom: 24, borderLeft: "4px solid #176bde" }}>
                <div style={{ marginBottom: 8 }}>
                    <strong style={{ fontSize: 15, color: "#1e293b" }}>🔍 Reception Search (Search Before Registering)</strong>
                    <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>
                        Enter UHID (e.g. HSP000001), 10-digit Mobile Number, or Patient Name to find existing permanent records.
                    </p>
                </div>
                <div style={{ display: "flex", gap: 12, alignItems: "center", marginTop: 12 }}>
                    <input
                        type="text"
                        placeholder="e.g. HSP000001 or 9898012345 or Robert"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                        className="search-input"
                    />
                    <button type="button" className="primary-button" onClick={handleSearch}>
                        Search Reception
                    </button>
                </div>
            </div>

            {/* If Existing Patient Found - Banner & Actions */}
            {existingPatient && (
                <div className="content-card" style={{ marginBottom: 24, background: "#f0f7ff", border: "2px solid #b3d7ff" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16 }}>
                        <div>
                            <span className="profession-badge" style={{ background: "#176bde", color: "#fff", padding: "4px 10px" }}>
                                PERMANENT UHID FOUND: {existingPatient.uhid}
                            </span>
                            <h3 style={{ margin: "8px 0 4px 0", fontSize: 20 }}>
                                {existingPatient.firstName} {existingPatient.lastName} ({existingPatient.age} yrs · {existingPatient.gender})
                            </h3>
                            <p style={{ margin: 0, fontSize: 14, color: "#475569" }}>
                                📱 Mobile: <strong>{existingPatient.mobile}</strong> · 🩸 Blood: {existingPatient.bloodGroup || "N/A"} · Status: <strong>{existingPatient.status}</strong>
                            </p>
                            <div style={{ marginTop: 10, padding: 10, background: "#fff", borderRadius: 6, fontSize: 13, border: "1px solid #d0e2ff" }}>
                                ℹ️ <strong>Business Rule Enforced:</strong> This patient already exists in the hospital database with permanent UHID <strong>{existingPatient.uhid}</strong>. A new patient record will NOT be created.
                            </div>
                        </div>

                        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                            <button
                                type="button"
                                className="primary-button"
                                style={{ background: "#10b981", borderColor: "#10b981" }}
                                onClick={() => handleCreateVisitForExisting(existingPatient)}
                            >
                                + Create New {formData.patientType} Visit (UHID: {existingPatient.uhid})
                            </button>
                            <button
                                type="button"
                                className="secondary-button"
                                onClick={() => setExistingPatient(null)}
                            >
                                Clear Search & Register Different Person
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {errorMessage && <div className="error-message">{errorMessage}</div>}
            {successMessage && (
                <div className="success-message" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
                    <div>
                        <strong>✅ {successMessage}</strong>
                        <p style={{ margin: "4px 0 0 0", fontSize: 13 }}>
                            Permanent UHID: <strong>{lastSavedPatient?.uhid}</strong> | Visit ID: <strong>{lastSavedVisit?.visitId}</strong>
                        </p>
                    </div>
                    <div style={{ display: "flex", gap: 8 }}>
                        <button type="button" className="secondary-button" onClick={handlePrintSlip}>
                            🖨️ Print Slip
                        </button>
                        <button type="button" className="primary-button" onClick={() => navigate(`/consultation/${lastSavedPatient?.id}`)}>
                            Start Consultation →
                        </button>
                    </div>
                </div>
            )}

            <form className="hospital-form" onSubmit={handleSubmit}>
                {/* Unified Patient Type Switcher */}
                <section className="form-section patient-type-section">
                    <div className="section-heading">
                        <div>
                            <span className="section-label">Step 1</span>
                            <h2>Select Registration / Visit Type</h2>
                        </div>
                    </div>

                    <div className="patient-type-options">
                        <button
                            type="button"
                            className={`patient-type-card ${formData.patientType === "Regular" ? "patient-type-selected" : ""}`}
                            onClick={() => handlePatientTypeSelect("Regular")}
                        >
                            <span className="patient-type-icon">OP</span>
                            <span className="patient-type-content">
                                <strong>Normal / OP Patient</strong>
                                <small>Outpatient consultation, routine checkup, specialty visit</small>
                            </span>
                        </button>

                        <button
                            type="button"
                            className={`patient-type-card emergency-type-card ${formData.patientType === "Emergency" ? "patient-type-selected" : ""}`}
                            onClick={() => handlePatientTypeSelect("Emergency")}
                        >
                            <span className="patient-type-icon">🚨</span>
                            <span className="patient-type-content">
                                <strong>Emergency Patient</strong>
                                <small>Trauma, acute distress, immediate triage & resuscitation</small>
                            </span>
                        </button>
                    </div>
                </section>

                {/* Common Personal Information */}
                <section className="form-section">
                    <div className="section-heading">
                        <div>
                            <span className="section-label">Step 2</span>
                            <h2>Patient Personal Details (Permanent UHID)</h2>
                        </div>
                    </div>

                    <div className="form-grid">
                        <div className="form-group">
                            <label htmlFor="firstName">First Name <span>*</span></label>
                            <input
                                id="firstName"
                                name="firstName"
                                type="text"
                                placeholder="e.g. Ravi"
                                value={formData.firstName}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="lastName">Last Name <span>*</span></label>
                            <input
                                id="lastName"
                                name="lastName"
                                type="text"
                                placeholder="e.g. Kumar"
                                value={formData.lastName}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="age">Age (Years) <span>*</span></label>
                            <input
                                id="age"
                                name="age"
                                type="number"
                                min="0"
                                max="120"
                                placeholder="e.g. 35"
                                value={formData.age}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="gender">Gender <span>*</span></label>
                            <select id="gender" name="gender" value={formData.gender} onChange={handleChange} required>
                                <option value="Male">Male</option>
                                <option value="Female">Female</option>
                                <option value="Other">Other</option>
                            </select>
                        </div>

                        <div className="form-group">
                            <label htmlFor="mobile">Mobile Number (Search Key) <span>*</span></label>
                            <input
                                id="mobile"
                                name="mobile"
                                type="tel"
                                maxLength="10"
                                placeholder="10-digit mobile number"
                                value={formData.mobile}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="bloodGroup">Blood Group</label>
                            <select id="bloodGroup" name="bloodGroup" value={formData.bloodGroup} onChange={handleChange}>
                                <option value="A+">A+</option>
                                <option value="A-">A-</option>
                                <option value="B+">B+</option>
                                <option value="B-">B-</option>
                                <option value="AB+">AB+</option>
                                <option value="AB-">AB-</option>
                                <option value="O+">O+</option>
                                <option value="O-">O-</option>
                            </select>
                        </div>

                        <div className="form-group">
                            <label htmlFor="aadhaar">Aadhaar / National ID</label>
                            <input
                                id="aadhaar"
                                name="aadhaar"
                                type="text"
                                placeholder="Government ID number"
                                value={formData.aadhaar}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="email">Email Address</label>
                            <input
                                id="email"
                                name="email"
                                type="email"
                                placeholder="patient@example.com"
                                value={formData.email}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="emergencyContact">Emergency Contact Number</label>
                            <input
                                id="emergencyContact"
                                name="emergencyContact"
                                type="tel"
                                placeholder="Relative / Emergency contact"
                                value={formData.emergencyContact}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="photo">Patient Photo (Optional)</label>
                            <input id="photo" name="photo" type="file" accept="image/*" onChange={handlePhotoChange} />
                            {formData.photo && (
                                <img src={formData.photo} alt="Preview" style={{ width: 44, height: 44, borderRadius: 8, marginTop: 6, objectFit: "cover" }} />
                            )}
                        </div>

                        {/* Address Fields */}
                        <div className="form-group full-width" style={{ gridColumn: "span 2" }}>
                            <label htmlFor="address">House No. / Street Address / Landmark</label>
                            <input
                                id="address"
                                name="address"
                                type="text"
                                placeholder="Enter house no, street, colony, or landmark"
                                value={formData.address}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="city">City / Town</label>
                            <input
                                id="city"
                                name="city"
                                type="text"
                                placeholder="Enter city"
                                value={formData.city}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="state">State</label>
                            <input
                                id="state"
                                name="state"
                                type="text"
                                placeholder="Enter state"
                                value={formData.state}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="pinCode">PIN Code</label>
                            <input
                                id="pinCode"
                                name="pinCode"
                                type="text"
                                maxLength="6"
                                placeholder="6-digit PIN code"
                                value={formData.pinCode}
                                onChange={handleChange}
                            />
                        </div>
                    </div>
                </section>

                {/* Conditional Section for OP vs Emergency */}
                {formData.patientType === "Regular" ? (
                    <section className="form-section">
                        <div className="section-heading">
                            <div>
                                <span className="section-label">Step 3 - OP Visit Details</span>
                                <h2>Consultation & Department Details</h2>
                            </div>
                        </div>

                        <div className="form-grid">
                            <div className="form-group">
                                <label htmlFor="department">Department <span>*</span></label>
                                <select id="department" name="department" value={formData.department} onChange={handleChange} required>
                                    <option value="Cardiology">Cardiology</option>
                                    <option value="Orthopedics">Orthopedics</option>
                                    <option value="Pediatrics">Pediatrics</option>
                                    <option value="Neurology">Neurology</option>
                                    <option value="Dermatology">Dermatology</option>
                                    <option value="General Medicine">General Medicine</option>
                                </select>
                            </div>

                            <div className="form-group">
                                <label htmlFor="doctor">Attending Doctor <span>*</span></label>
                                <select id="doctor" name="doctor" value={formData.doctor} onChange={handleDoctorChange} required>
                                    {doctorsList.length > 0 ? (
                                        doctorsList.map((doc) => (
                                            <option key={doc.id} value={doc.name}>
                                                {doc.name} ({doc.department})
                                            </option>
                                        ))
                                    ) : (
                                        <option value="Dr. Sarah Jenkins">Dr. Sarah Jenkins</option>
                                    )}
                                </select>
                            </div>

                            <div className="form-group">
                                <label htmlFor="consultationFee">Consultation Fee (₹)</label>
                                <input
                                    id="consultationFee"
                                    name="consultationFee"
                                    type="number"
                                    value={formData.consultationFee}
                                    onChange={handleChange}
                                    readOnly
                                />
                            </div>

                            <div className="form-group full-width" style={{ gridColumn: "span 2" }}>
                                <label htmlFor="visitReason">Reason for Visit / Symptoms <span>*</span></label>
                                <textarea
                                    id="visitReason"
                                    name="visitReason"
                                    rows="3"
                                    placeholder="Describe chief complaint or symptoms..."
                                    value={formData.visitReason}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>
                    </section>
                ) : (
                    <section className="form-section emergency-section" style={{ borderLeft: "4px solid var(--danger)" }}>
                        <div className="section-heading">
                            <div>
                                <span className="section-label" style={{ color: "var(--danger)" }}>Step 3 - Emergency Triage</span>
                                <h2>Emergency & Arrival Details</h2>
                            </div>
                        </div>

                        <div className="form-grid">
                            <div className="form-group">
                                <label htmlFor="triageLevel">Triage Severity Level <span>*</span></label>
                                <select id="triageLevel" name="triageLevel" value={formData.triageLevel} onChange={handleChange} required>
                                    <option value="Red (Immediate)">🔴 Red - Immediate Life Threat</option>
                                    <option value="Yellow (Urgent)">🟡 Yellow - Urgent Care Required</option>
                                    <option value="Green (Non-Urgent)">🟢 Green - Non-urgent Emergency</option>
                                </select>
                            </div>

                            <div className="form-group">
                                <label htmlFor="arrivalMode">Arrival Mode</label>
                                <select id="arrivalMode" name="arrivalMode" value={formData.arrivalMode} onChange={handleChange}>
                                    <option value="Ambulance">Ambulance</option>
                                    <option value="Walk-in">Walk-in</option>
                                    <option value="Referred">Referred from Clinic</option>
                                </select>
                            </div>

                            <div className="form-group">
                                <label htmlFor="broughtBy">Brought By / Attendant Name</label>
                                <input
                                    id="broughtBy"
                                    name="broughtBy"
                                    type="text"
                                    placeholder="e.g. Paramedics / Relative Name"
                                    value={formData.broughtBy}
                                    onChange={handleChange}
                                />
                            </div>

                            <div className="form-group full-width" style={{ gridColumn: "span 2" }}>
                                <label htmlFor="emergencyCondition">Emergency Symptoms & Condition Notes <span>*</span></label>
                                <textarea
                                    id="emergencyCondition"
                                    name="emergencyCondition"
                                    rows="3"
                                    placeholder="Describe emergency symptoms, vitals, or trauma details..."
                                    value={formData.emergencyCondition}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>
                    </section>
                )}

                <div className="form-actions" style={{ display: "flex", justifyContent: "flex-end", gap: 12, marginTop: 20 }}>
                    <button type="button" className="secondary-button" onClick={() => { setFormData(initialFormData); setExistingPatient(null); }}>
                        Reset Form
                    </button>
                    <button type="submit" className="primary-button" disabled={loading}>
                        {loading ? "Processing..." : existingPatient ? `+ Create Visit for Existing UHID ${existingPatient.uhid}` : `Register & Generate Permanent UHID →`}
                    </button>
                </div>
            </form>
        </div>
    );
}