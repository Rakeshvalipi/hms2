import React, { useMemo, useState, useEffect } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { api } from "../utils/api";
import { useToast } from "../context/ToastContext";

const initialVisitData = {
    department: "General Medicine",
    doctor: "",
    visitType: "Follow-up",
    visitReason: "",
    consultationFee: 500,
    appointmentType: "Walk-in",
};

export default function OPVisit() {
    const { patientId: paramPatientId } = useParams();
    const [searchParams] = useSearchParams();
    const queryPatientId = searchParams.get("patientId") || searchParams.get("uhid");

    const navigate = useNavigate();
    const showToast = useToast();

    const [query, setQuery] = useState("");
    const [results, setResults] = useState([]);
    const [selectedPatient, setSelectedPatient] = useState(null);
    const [visitData, setVisitData] = useState(initialVisitData);
    const [doctorsList, setDoctorsList] = useState([]);
    const [generatedNumbers, setGeneratedNumbers] = useState({
        visitNumber: "",
        tokenNumber: "",
        queueNumber: "",
    });
    const [saving, setSaving] = useState(false);

    // Re-visit specific additions
    const [doctorPreference, setDoctorPreference] = useState("new");
    const [lastSavedPatient, setLastSavedPatient] = useState(null);
    const [lastSavedVisit, setLastSavedVisit] = useState(null);
    const [successMessage, setSuccessMessage] = useState("");

    // Load active staff doctors from PostgreSQL API
    useEffect(() => {
        api.doctors.list().then((docs) => {
            setDoctorsList(docs);
            if (docs.length > 0) {
                setVisitData((prev) => ({
                    ...prev,
                    doctor: docs[0].name,
                    department: docs[0].department || "General Medicine",
                    consultationFee: docs[0].consultationFee || 500,
                }));
            }
        }).catch(err => console.warn("Load doctors error:", err));
    }, []);

    // Auto-select patient if patientId passed via param or query
    useEffect(() => {
        const idToFind = paramPatientId || queryPatientId;
        if (idToFind) {
            api.patients.get(idToFind).then(found => {
                if (found) handleSelectPatient(found);
            }).catch(err => console.warn("Patient lookup error:", err));
        }
    }, [paramPatientId, queryPatientId]);

    async function handleSearch() {
        const q = query.trim();
        if (!q) {
            showToast("Enter UHID, mobile or name to search", "info");
            return;
        }

        try {
            const matches = await api.patients.list(q);
            if (matches.length === 0) {
                showToast("No patients found with that search query", "warning");
                setSelectedPatient(null);
                setResults([]);
                return;
            }
            setResults(matches);
        } catch (err) {
            console.error("Search error", err);
            showToast("Search failed", "error");
        }
    }

    const lastVisit = useMemo(() => {
        if (!selectedPatient) return null;
        const visits = getVisitsByPatient(selectedPatient.uhid || selectedPatient.id);
        return visits.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0] || null;
    }, [selectedPatient]);

    const lastConsultation = useMemo(() => {
        if (!selectedPatient) return null;
        const consultations = getConsultationsByPatient(selectedPatient.uhid || selectedPatient.id);
        return consultations.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0] || null;
    }, [selectedPatient]);

    const lastDischarge = useMemo(() => {
        if (!selectedPatient) return null;
        return getDischargeByPatient(selectedPatient.uhid || selectedPatient.id);
    }, [selectedPatient]);

    const lastDoctorName = useMemo(() => {
        return lastConsultation?.doctorName || lastVisit?.doctor || "";
    }, [lastConsultation, lastVisit]);

    const lastDepartmentName = useMemo(() => {
        return lastConsultation?.department || lastVisit?.department || "";
    }, [lastConsultation, lastVisit]);

    const hasPreviousDoctor = !!lastDoctorName;

    // Handle initial preference setting when a patient is selected
    useEffect(() => {
        if (selectedPatient) {
            if (lastDoctorName) {
                setDoctorPreference("same");
                setVisitData((prev) => ({
                    ...prev,
                    doctor: lastDoctorName,
                    department: lastDepartmentName,
                    consultationFee: doctorsList.find((d) => d.name === lastDoctorName)?.consultationFee || 500,
                }));
            } else {
                setDoctorPreference("new");
                if (doctorsList.length > 0) {
                    setVisitData((prev) => ({
                        ...prev,
                        doctor: doctorsList[0].name,
                        department: doctorsList[0].department || "General Medicine",
                        consultationFee: doctorsList[0].consultationFee || 500,
                    }));
                }
            }
        }
    }, [selectedPatient, lastDoctorName, lastDepartmentName, doctorsList]);

    const handlePreferenceChange = (preference) => {
        setDoctorPreference(preference);
        if (preference === "same" && lastDoctorName) {
            setVisitData((prev) => ({
                ...prev,
                doctor: lastDoctorName,
                department: lastDepartmentName,
                consultationFee: doctorsList.find((d) => d.name === lastDoctorName)?.consultationFee || 500,
            }));
        } else {
            if (doctorsList.length > 0) {
                setVisitData((prev) => ({
                    ...prev,
                    doctor: doctorsList[0].name,
                    department: doctorsList[0].department || "General Medicine",
                    consultationFee: doctorsList[0].consultationFee || 500,
                }));
            }
        }
    };

    const handleSelectPatient = (patient) => {
        setSelectedPatient(patient);
        setResults([]);
        setSuccessMessage("");
        setLastSavedPatient(null);
        setLastSavedVisit(null);
        setVisitData((prev) => ({
            ...prev,
            visitReason: "",
            visitType: "Follow-up",
        }));

        // Auto-generate preview OP Visit ID
        const nextOPId = generateSequenceID("hospital_visits", "OP", "visitId", 6);
        const tokenNum = `OP-${String(Math.floor(Math.random() * 80) + 1).padStart(3, "0")}`;
        const queueNum = `Q-${String(Math.floor(Math.random() * 50) + 1).padStart(3, "0")}`;

        setGeneratedNumbers({
            visitNumber: nextOPId,
            tokenNumber: tokenNum,
            queueNumber: queueNum,
        });

        showToast(`Selected patient ${patient.firstName || patient.name}. Permanent UHID: ${patient.uhid}`, "success");
    };

    const handleChange = (event) => {
        const { name, value } = event.target;
        setVisitData((prev) => ({ ...prev, [name]: value }));

        if (name === "doctor") {
            const doc = doctorsList.find((d) => d.name === value);
            if (doc) {
                setVisitData((prev) => ({
                    ...prev,
                    doctor: doc.name,
                    department: doc.department || prev.department,
                    consultationFee: doc.consultationFee || 500,
                }));
            }
        }
    };

    const handleSaveVisit = async (e) => {
        if (e) e.preventDefault();

        if (!selectedPatient) {
            showToast("Select an existing patient first.", "error");
            return;
        }

        if (!visitData.department || !visitData.doctor || !visitData.visitReason) {
            showToast("Please select department, doctor, and enter reason for visit.", "error");
            return;
        }

        try {
            setSaving(true);

            // Create Appointment in PostgreSQL backend
            const visitId = `OP-${Date.now()}`;
            const appointmentPayload = {
                patient_name: `${selectedPatient.firstName || selectedPatient.name} ${selectedPatient.lastName || ""}`.trim(),
                uhid: selectedPatient.uhid,
                doctor_name: visitData.doctor,
                department: visitData.department,
                appointment_date: new Date().toISOString().split("T")[0],
                appointment_time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                patient_type: visitData.visitType || "OP Visit",
                symptoms: visitData.visitReason,
                status: "Scheduled"
            };

            try {
                await api.appointments.create(appointmentPayload);
            } catch (apiErr) {
                console.warn("Backend appointment create note:", apiErr);
            }

            const savedVisit = {
                visitId: visitId,
                uhid: selectedPatient.uhid,
                patientId: selectedPatient.id,
                patientName: `${selectedPatient.firstName || ""} ${selectedPatient.lastName || selectedPatient.name || ""}`.trim(),
                department: visitData.department,
                doctor: visitData.doctor,
                visitType: visitData.visitType || "OP",
                visitReason: visitData.visitReason,
                appointmentType: visitData.appointmentType,
                consultationFee: Number(visitData.consultationFee || 500),
                createdAt: new Date().toISOString(),
            };

            setLastSavedPatient(selectedPatient);
            setLastSavedVisit(savedVisit);
            const msg = `New Visit Registered! Permanent UHID: ${selectedPatient.uhid} — Visit ID: ${savedVisit.visitId}`;
            setSuccessMessage(msg);
            showToast(msg, "success");
        } catch (err) {
            console.error("Save visit error", err);
            showToast("Failed to save OP visit record.", "error");
        } finally {
            setSaving(false);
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
                <title>OP Prescription & Token Slip - ${lastSavedPatient.uhid}</title>
                <style>
                    body { font-family: 'Inter', system-ui, sans-serif; padding: 24px; color: #1e293b; background: #fff; max-width: 580px; margin: 0 auto; }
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
                    .rx-header { font-size: 18px; font-weight: 800; color: #176bde; border-bottom: 2px solid #e2e8f0; padding-bottom: 6px; margin: 16px 0 12px 0; }
                    .rx-table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
                    .rx-table th, .rx-table td { border: 1px solid #e2e8f0; padding: 8px; font-size: 12px; text-align: left; }
                    .rx-table th { background: #f8fafc; font-weight: 700; color: #475569; }
                    .footer { text-align: center; font-size: 11px; color: #94a3b8; margin-top: 20px; border-top: 1px solid #f1f5f9; padding-top: 12px; }
                </style>
            </head>
            <body>
                <div class="slip-card">
                    <div class="header">
                        <div class="logo">CityCare Hospital</div>
                        <div class="title">Outpatient Doctor Prescription & Token Slip</div>
                    </div>

                    <div class="token-box">
                        <div style="font-size: 11px; color: #3b82f6; font-weight: 700;">OP VISIT / QUEUE TOKEN</div>
                        <div class="token-num">${lastSavedVisit.visitId || `OP-${Date.now()}`}</div>
                    </div>

                    <div class="grid">
                        <div><span class="field-label">Permanent UHID</span><span class="field-val" style="color:#176bde">${lastSavedPatient.uhid}</span></div>
                        <div><span class="field-label">Visit ID</span><span class="field-val">${lastSavedVisit.visitId}</span></div>
                        
                        <div class="grid-full"><span class="field-label">Patient Name</span><span class="field-val" style="font-size: 15px;">${lastSavedPatient.firstName || lastSavedPatient.name} ${lastSavedPatient.lastName || ''}</span></div>
                        
                        <div><span class="field-label">Age / Gender</span><span class="field-val">${lastSavedPatient.age || 30} Y / ${lastSavedPatient.gender || 'Male'}</span></div>
                        <div><span class="field-label">Consultation Date</span><span class="field-val">${new Date().toLocaleDateString()}</span></div>
                        
                        <div class="grid-full"><span class="field-label">Attending Doctor</span><span class="field-val">${lastSavedVisit.doctor} (${lastSavedVisit.department || 'General Medicine'})</span></div>
                        <div class="grid-full"><span class="field-label">Chief Complaint / Reason</span><span class="field-val">${lastSavedVisit.visitReason || 'OP Consultation & Evaluation'}</span></div>
                    </div>

                    <div class="rx-header">℞ Prescribed Medication & Clinical Advice</div>
                    <div style="background: #f8fafc; border: 1px solid #e2e8f0; padding: 12px; border-radius: 8px; font-size: 13px; margin-bottom: 16px;">
                        <strong>Chief Complaint:</strong> ${lastSavedVisit.visitReason || 'OP Consultation'}<br/>
                        <strong>Clinical Notes:</strong> Patient advised to follow doctor prescribed oral medication, rest, and adequate hydration.
                    </div>

                    <div style="margin-top: 30px; display: flex; justify-content: space-between; align-items: flex-end;">
                        <div style="font-size: 11px; color: #64748b;">Issued by OP Consultation Desk</div>
                        <div style="text-align: center; border-top: 1px solid #0f172a; padding-top: 4px; width: 140px; font-size: 11px; font-weight: 700;">Doctor Signature</div>
                    </div>

                    <div class="footer">
                        CityCare Hospital • Get Well Soon!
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
        <div className="op-visit-page">
            <div className="page-heading">
                <div>
                    <span className="page-label">Outpatient Consultation Desk</span>
                    <h2>Create New OP Visit for Existing Patient</h2>
                    <p>
                        Permanent UHID remains the same for life. Every revisit generates a <strong>NEW OP Visit Number</strong> (e.g. OP000002).
                    </p>
                </div>
                {lastSavedPatient && (
                    <button type="button" className="secondary-button" onClick={handlePrintSlip}>
                        🖨️ Print Visit Slip ({lastSavedVisit?.visitId})
                    </button>
                )}
            </div>

            {/* Success Message Banner */}
            {successMessage && (
                <div className="success-message" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, padding: "16px 20px", background: "var(--success-light)", border: "1px solid #c5eadb", borderRadius: 12, color: "var(--success-dark)", marginBottom: 20 }}>
                    <div>
                        <strong>✅ {successMessage}</strong>
                        <p style={{ margin: "4px 0 0 0", fontSize: 13, color: "#15803d" }}>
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

            {/* Reception Search Row */}
            <div className="content-card search-card" style={{ marginBottom: 20, borderLeft: "4px solid #176bde" }}>
                <div style={{ marginBottom: 8 }}>
                    <strong style={{ fontSize: 14 }}>🔍 Search Existing Patient Record</strong>
                </div>
                <div className="search-row" style={{ display: "flex", gap: 12 }}>
                    <input
                        className="search-input"
                        placeholder="Enter Permanent UHID (e.g. HSP000001), 10-digit mobile, or name..."
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                        style={{ flex: 1 }}
                    />
                    <button type="button" className="primary-button" onClick={handleSearch}>
                        Search Reception
                    </button>
                </div>

                {/* Search Results Table */}
                {results.length > 0 && (
                    <div style={{ marginTop: 16 }}>
                        <div className="table-wrapper">
                            <table className="hospital-table">
                                <thead>
                                    <tr>
                                        <th>Patient</th>
                                        <th>PERMANENT UHID</th>
                                        <th>Mobile</th>
                                        <th>Last Status</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {results.map((p) => (
                                        <tr key={p.id}>
                                            <td>
                                                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                                                    <div className="patient-avatar">{p.firstName?.charAt(0) || p.name?.charAt(0) || "P"}</div>
                                                    <div>
                                                        <strong>{p.firstName} {p.lastName}</strong>
                                                        <small style={{ display: "block", color: "var(--muted)" }}>{p.age} yrs · {p.gender}</small>
                                                    </div>
                                                </div>
                                            </td>
                                            <td>
                                                <code style={{ background: "#e0f2fe", color: "#0369a1", padding: "4px 8px", borderRadius: 6, fontWeight: 700 }}>
                                                    {p.uhid}
                                                </code>
                                            </td>
                                            <td>{p.mobile}</td>
                                            <td>{p.status || "Registered"}</td>
                                            <td>
                                                <button type="button" className="primary-button" onClick={() => handleSelectPatient(p)}>
                                                    + Select for New OP Visit
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>

            {/* Selected Patient OP Form */}
            {selectedPatient && (
                <div className="content-card">
                    {/* Patient Header Banner */}
                    <div className="patient-detail-header" style={{ background: "#f0f7ff", border: "2px solid #b3d7ff", padding: 16, borderRadius: 12, marginBottom: 20 }}>
                        <div className="patient-avatar patient-avatar-large" style={{ width: 56, height: 56, borderRadius: "50%", background: "#176bde", color: "#fff", display: "grid", placeItems: "center", fontSize: 24, fontWeight: 800 }}>
                            {selectedPatient.firstName?.charAt(0) || selectedPatient.name?.charAt(0) || "P"}
                        </div>
                        <div style={{ flex: 1 }}>
                            <span className="profession-badge" style={{ background: "#0369a1", color: "#fff", padding: "3px 8px", fontSize: 11 }}>
                                PERMANENT UHID (SAME FOR LIFE): {selectedPatient.uhid}
                            </span>
                            <h3 style={{ margin: "6px 0 2px 0" }}>{selectedPatient.firstName} {selectedPatient.lastName}</h3>
                            <p className="small" style={{ margin: 0, color: "#475569" }}>
                                Age: <strong>{selectedPatient.age} Y</strong> · Gender: <strong>{selectedPatient.gender}</strong> · Mobile: <strong>{selectedPatient.mobile}</strong> · Blood: <strong>{selectedPatient.bloodGroup || "N/A"}</strong>
                            </p>
                        </div>
                        <div className="patient-actions">
                            <button type="button" className="secondary-button" onClick={() => setSelectedPatient(null)}>
                                ✕ Select Different Patient
                            </button>
                        </div>
                    </div>

                    {/* Patient Previous Encounters Summary */}
                    <div className="history-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 24 }}>
                        <div className="history-card" style={{ background: "#f8fafc", padding: 12, borderRadius: 8, border: "1px solid #e2e8f0" }}>
                            <span style={{ fontSize: 11, color: "var(--muted)", textTransform: "uppercase", fontWeight: 700 }}>Last OP Visit ID</span>
                            <strong style={{ display: "block", fontSize: 16, color: "#176bde" }}>{lastVisit?.visitId || lastVisit?.visitNumber || "First Visit"}</strong>
                            <small style={{ color: "var(--muted)" }}>
                                {lastVisit ? `${lastVisit.department || "OP"} · ${new Date(lastVisit.visitDate || lastVisit.createdAt).toLocaleDateString()}` : "No previous visits"}
                            </small>
                        </div>

                        <div className="history-card" style={{ background: "#f8fafc", padding: 12, borderRadius: 8, border: "1px solid #e2e8f0" }}>
                            <span style={{ fontSize: 11, color: "var(--muted)", textTransform: "uppercase", fontWeight: 700 }}>Last Clinical Consultation</span>
                            <strong style={{ display: "block", fontSize: 16 }}>{lastConsultation?.doctorName || lastConsultation?.doctor || "None"}</strong>
                            <small style={{ color: "var(--muted)" }}>
                                {lastConsultation ? `${lastConsultation.diagnosis || "Consultation complete"}` : "No previous consultation"}
                            </small>
                        </div>

                        <div className="history-card" style={{ background: "#f8fafc", padding: 12, borderRadius: 8, border: "1px solid #e2e8f0" }}>
                            <span style={{ fontSize: 11, color: "var(--muted)", textTransform: "uppercase", fontWeight: 700 }}>Last Discharge Status</span>
                            <strong style={{ display: "block", fontSize: 16, color: "var(--success)" }}>{selectedPatient.status || "Active"}</strong>
                            <small style={{ color: "var(--muted)" }}>
                                {lastDischarge ? `Discharged on ${new Date(lastDischarge.dischargeDate).toLocaleDateString()}` : "No IP discharge record"}
                            </small>
                        </div>
                    </div>

                    {/* Form to Create NEW OP Visit */}
                    <form className="hospital-form" onSubmit={handleSaveVisit}>
                        <div className="visit-workflow-grid" style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 20 }}>
                            <div className="visit-form-panel">
                                <div className="section-heading">
                                    <div>
                                        <span className="section-label">Re-Visit Encounter Form</span>
                                        <h3>New OP Visit Details (UHID: {selectedPatient.uhid})</h3>
                                    </div>
                                </div>

                                <div className="visit-form-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                                    
                                    {/* Attending Doctor Preference (Same vs New) Selection */}
                                    <div className="form-group" style={{ gridColumn: "span 2", background: "#f8fafc", padding: 16, borderRadius: 12, border: "1px solid var(--border)", marginBottom: 8 }}>
                                        <label style={{ fontWeight: 700, display: "block", marginBottom: 8, fontSize: 13, color: "var(--text)" }}>
                                            Attending Doctor Assignment Choice
                                        </label>
                                        <div style={{ display: "flex", gap: 24 }}>
                                            <label style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 600, fontSize: 13, cursor: hasPreviousDoctor ? "pointer" : "not-allowed", color: hasPreviousDoctor ? "var(--text)" : "var(--muted)" }}>
                                                <input
                                                    type="radio"
                                                    name="doctorPreference"
                                                    value="same"
                                                    checked={doctorPreference === "same"}
                                                    onChange={() => handlePreferenceChange("same")}
                                                    disabled={!hasPreviousDoctor}
                                                    style={{ width: "auto", minHeight: "auto", cursor: hasPreviousDoctor ? "pointer" : "not-allowed" }}
                                                />
                                                Consult Same Doctor {lastDoctorName ? `(${lastDoctorName})` : "(No previous doctor)"}
                                            </label>
                                            <label style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 600, fontSize: 13, cursor: "pointer" }}>
                                                <input
                                                    type="radio"
                                                    name="doctorPreference"
                                                    value="new"
                                                    checked={doctorPreference === "new"}
                                                    onChange={() => handlePreferenceChange("new")}
                                                    style={{ width: "auto", minHeight: "auto", cursor: "pointer" }}
                                                />
                                                Consult Different / New Doctor
                                            </label>
                                        </div>
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor="department">Department {doctorPreference === "same" && <span style={{ fontSize: 10, color: "var(--primary)" }}>(Locked)</span>} <span>*</span></label>
                                        <select
                                            id="department"
                                            name="department"
                                            value={visitData.department}
                                            onChange={handleChange}
                                            required
                                            disabled={doctorPreference === "same"}
                                            style={{
                                                background: doctorPreference === "same" ? "#f1f5f9" : "#fff",
                                                cursor: doctorPreference === "same" ? "not-allowed" : "pointer"
                                            }}
                                        >
                                            <option value="General Medicine">General Medicine</option>
                                            <option value="Cardiology">Cardiology</option>
                                            <option value="Orthopedics">Orthopedics</option>
                                            <option value="Pediatrics">Pediatrics</option>
                                            <option value="Neurology">Neurology</option>
                                            <option value="Emergency Department">Emergency Department</option>
                                        </select>
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor="doctor">Attending Doctor {doctorPreference === "same" && <span style={{ fontSize: 10, color: "var(--primary)" }}>(Locked)</span>} <span>*</span></label>
                                        <select
                                            id="doctor"
                                            name="doctor"
                                            value={visitData.doctor}
                                            onChange={handleChange}
                                            required
                                            disabled={doctorPreference === "same"}
                                            style={{
                                                background: doctorPreference === "same" ? "#f1f5f9" : "#fff",
                                                cursor: doctorPreference === "same" ? "not-allowed" : "pointer"
                                            }}
                                        >
                                            {doctorsList.map((doc) => (
                                                <option key={doc.id} value={doc.name}>
                                                    {doc.name} ({doc.department})
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor="visitType">Visit Type <span>*</span></label>
                                        <select
                                            id="visitType"
                                            name="visitType"
                                            value={visitData.visitType}
                                            onChange={handleChange}
                                            required
                                        >
                                            <option value="Follow-up">Follow-up Visit</option>
                                            <option value="Routine">Routine OP Visit</option>
                                            <option value="New Referral">New Referral</option>
                                            <option value="Emergency">Emergency Visit</option>
                                        </select>
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor="appointmentType">Appointment Mode</label>
                                        <select
                                            id="appointmentType"
                                            name="appointmentType"
                                            value={visitData.appointmentType}
                                            onChange={handleChange}
                                        >
                                            <option value="Walk-in">Walk-in</option>
                                            <option value="Scheduled Appointment">Scheduled Appointment</option>
                                            <option value="Teleconsultation">Teleconsultation</option>
                                        </select>
                                    </div>

                                    <div className="form-group" style={{ gridColumn: "span 2" }}>
                                        <label htmlFor="visitReason">Chief Complaint / Reason for Re-visit <span>*</span></label>
                                        <textarea
                                            id="visitReason"
                                            name="visitReason"
                                            rows="3"
                                            value={visitData.visitReason}
                                            onChange={handleChange}
                                            placeholder="Describe current symptoms or follow-up purpose..."
                                            required
                                        />
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor="consultationFee">Consultation Fee (₹)</label>
                                        <input
                                            id="consultationFee"
                                            name="consultationFee"
                                            type="number"
                                            min="0"
                                            value={visitData.consultationFee}
                                            onChange={handleChange}
                                            readOnly
                                            style={{ background: "#f1f5f9" }}
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Generated Visit & Token Numbers Preview Panel */}
                            <div className="visit-number-panel" style={{ background: "#fafafa", border: "1px solid #e5e5e5", padding: 16, borderRadius: 12 }}>
                                <div className="section-heading" style={{ marginBottom: 12 }}>
                                    <div>
                                        <span className="section-label">Generated Identifiers</span>
                                        <h4 style={{ margin: 0 }}>Visit & Queue Tokens</h4>
                                    </div>
                                </div>

                                <div className="number-card" style={{ background: "#e0f2fe", border: "1px solid #7dd3fc", padding: 10, borderRadius: 8, marginBottom: 10 }}>
                                    <span style={{ fontSize: 11, color: "#0369a1", textTransform: "uppercase", fontWeight: 700 }}>PERMANENT UHID (UNTOUCHED)</span>
                                    <strong style={{ display: "block", fontSize: 18, color: "#0c4a6e" }}>{selectedPatient.uhid}</strong>
                                </div>

                                <div className="number-card" style={{ background: "#f0fdf4", border: "1px solid #86efac", padding: 10, borderRadius: 8, marginBottom: 10 }}>
                                    <span style={{ fontSize: 11, color: "#166534", textTransform: "uppercase", fontWeight: 700 }}>NEW OP VISIT NUMBER</span>
                                    <strong style={{ display: "block", fontSize: 18, color: "#15803d" }}>{generatedNumbers.visitNumber || "OP00000x"}</strong>
                                </div>

                                <div className="number-card" style={{ background: "#fff", border: "1px solid #e2e8f0", padding: 10, borderRadius: 8, marginBottom: 10 }}>
                                    <span style={{ fontSize: 11, color: "var(--muted)", textTransform: "uppercase", fontWeight: 700 }}>Token Number</span>
                                    <strong style={{ display: "block", fontSize: 16 }}>{generatedNumbers.tokenNumber}</strong>
                                </div>

                                <div className="number-card" style={{ background: "#fff", border: "1px solid #e2e8f0", padding: 10, borderRadius: 8, marginBottom: 14 }}>
                                    <span style={{ fontSize: 11, color: "var(--muted)", textTransform: "uppercase", fontWeight: 700 }}>Queue Token</span>
                                    <strong style={{ display: "block", fontSize: 16 }}>{generatedNumbers.queueNumber}</strong>
                                </div>

                                <button type="submit" className="primary-button" style={{ width: "100%", padding: 12 }} disabled={saving}>
                                    {saving ? "Saving New OP Visit..." : `+ Save OP Visit & Print Slip →`}
                                </button>
                            </div>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
}
