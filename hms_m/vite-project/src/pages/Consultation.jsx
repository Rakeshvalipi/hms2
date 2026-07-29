import React, { useState, useEffect, useContext } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../utils/api";
import { useToast } from "../context/ToastContext";
import { AuthContext } from "../context/AuthContext";
import { canEditAmount } from "../utils/rbac";

const initialConsultation = {
    temperature: "98.6 °F",
    bloodPressure: "120/80",
    pulse: "72 bpm",
    weight: "68 kg",
    symptoms: "",
    diagnosis: "",
    doctorNotes: "",
};

export default function Consultation() {
    const { patientId: paramId } = useParams();
    const navigate = useNavigate();
    const showToast = useToast();
    const { user } = useContext(AuthContext);

    const userCanEditFee = canEditAmount(user?.role);

    const [selectedPatientId, setSelectedPatientId] = useState(paramId || "");
    const [patient, setPatient] = useState(null);
    const [patientsList, setPatientsList] = useState([]);
    const [formData, setFormData] = useState(initialConsultation);
    const [consultationFee, setConsultationFee] = useState(500);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const fetchPatients = async () => {
            try {
                const list = await api.patients.list();
                setPatientsList(list || []);
                if (!selectedPatientId && list.length > 0) {
                    setSelectedPatientId(list[0].id);
                }
            } catch (err) {
                console.error("Error fetching patients list", err);
            }
        };
        fetchPatients();
    }, [selectedPatientId]);

    useEffect(() => {
        if (!selectedPatientId) return;

        const loadPatientDetails = async () => {
            try {
                const found = await api.patients.get(selectedPatientId);
                setPatient(found || null);
                if (found) {
                    const prevConsultations = await api.consultations.getByPatient(found.id);
                    if (prevConsultations && prevConsultations.length > 0) {
                        const prev = prevConsultations[0];
                        setFormData({
                            temperature: prev.temperature || "98.6 °F",
                            bloodPressure: prev.blood_pressure || "120/80",
                            pulse: prev.pulse || "72 bpm",
                            weight: prev.weight || "68 kg",
                            symptoms: prev.symptoms || "",
                            diagnosis: prev.diagnosis || "",
                            doctorNotes: prev.notes || prev.prescription || "",
                        });
                    }
                }
            } catch (err) {
                console.error("Error loading patient consultation history", err);
            }
        };

        loadPatientDetails();
    }, [selectedPatientId]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!patient) return;

        try {
            setLoading(true);
            await api.consultations.create({
                patient_id: patient.id,
                uhid: patient.uhid,
                patient_name: `${patient.firstName} ${patient.lastName}`,
                doctor_name: patient.assignedDoctor || "Dr. Sarah Jenkins",
                department: patient.department || "General Medicine",
                temperature: formData.temperature,
                blood_pressure: formData.bloodPressure,
                pulse: formData.pulse,
                weight: formData.weight,
                symptoms: formData.symptoms,
                diagnosis: formData.diagnosis,
                prescription: formData.doctorNotes,
                notes: formData.doctorNotes,
            });

            await api.patients.update(patient.id, {
                status: "Consultation Completed",
            });

            showToast("Consultation assessment saved to backend!", "success");
            navigate(`/services/${patient.id}`);
        } catch (err) {
            console.error("Failed to save consultation", err);
            showToast(err?.message || "Failed to save consultation", "error");
        } finally {
            setLoading(false);
        }
    };

    if (patientsList.length === 0 && !loading) {
        return (
            <div className="empty-state" style={{ textAlign: "center", padding: "48px 0" }}>
                <h2>No Patients Registered</h2>
                <p>Register a patient first to start consultation.</p>
                <button type="button" className="primary-button" onClick={() => navigate("/patient-registration")}>
                    + Register Patient
                </button>
            </div>
        );
    }

    return (
        <div className="consultation-page">
            <div className="page-heading">
                <div>
                    <span className="page-label">Clinical Assessment</span>
                    <h2>Doctor Consultation</h2>
                    <p>Log patient vitals, clinical complaints, diagnosis, and prescription notes.</p>
                </div>

                {/* Patient selector */}
                <div style={{ minWidth: 260 }}>
                    <label style={{ fontSize: 12, fontWeight: 700, display: "block", marginBottom: 4 }}>Select Patient</label>
                    <select
                        value={selectedPatientId}
                        onChange={(e) => setSelectedPatientId(e.target.value)}
                        style={{ background: "#fff", fontWeight: 600 }}
                    >
                        {patientsList.map((p) => (
                            <option key={p.id} value={p.id}>
                                {p.firstName} {p.lastName} ({p.uhid}) - Token: {p.tokenNumber || p.patientNumber}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {patient && (
                <>
                    <div className="patient-summary-card" style={{ display: "flex", alignItems: "center", gap: 16, padding: 20, background: "var(--surface)", borderRadius: 16, border: "1px solid var(--border)", marginBottom: 24 }}>
                        <div className="patient-avatar patient-avatar-large" style={{ width: 52, height: 52, borderRadius: "50%", background: "var(--primary-light)", color: "var(--primary)", display: "grid", placeItems: "center", fontSize: 22, fontWeight: 800 }}>
                            {patient.firstName?.charAt(0)}
                        </div>

                        <div style={{ flex: 1 }}>
                            <h3 style={{ margin: "0 0 4px" }}>{patient.firstName} {patient.lastName}</h3>
                            <p style={{ margin: 0, color: "var(--muted)", fontSize: 13 }}>
                                <code>{patient.uhid}</code> • {patient.age} Y / {patient.gender} • 📍 {patient.address || "No address specified"} • Status: <strong>{patient.status}</strong>
                            </p>
                        </div>

                        <div className="summary-detail" style={{ textAlign: "right" }}>
                            <span style={{ fontSize: 11, color: "var(--muted)", display: "block" }}>Department / Doctor</span>
                            <strong>{patient.department} ({patient.assignedDoctor})</strong>
                        </div>
                    </div>

                    <form className="hospital-form" onSubmit={handleSubmit}>
                        <div className="form-section">
                            <div className="section-heading">
                                <div>
                                    <span className="section-label">Clinical Vitals</span>
                                    <h2>Vitals & Physical Exam</h2>
                                </div>
                            </div>

                            <div className="form-grid four-column-grid" style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16 }}>
                                <div className="form-group">
                                    <label htmlFor="temperature">Body Temp (°F)</label>
                                    <input id="temperature" name="temperature" type="text" value={formData.temperature} onChange={handleChange} placeholder="e.g. 98.6 °F" />
                                </div>

                                <div className="form-group">
                                    <label htmlFor="bloodPressure">Blood Pressure</label>
                                    <input id="bloodPressure" name="bloodPressure" type="text" value={formData.bloodPressure} onChange={handleChange} placeholder="e.g. 120/80 mmHg" />
                                </div>

                                <div className="form-group">
                                    <label htmlFor="pulse">Pulse Rate (bpm)</label>
                                    <input id="pulse" name="pulse" type="text" value={formData.pulse} onChange={handleChange} placeholder="e.g. 72 bpm" />
                                </div>

                                <div className="form-group">
                                    <label htmlFor="weight">Body Weight (kg)</label>
                                    <input id="weight" name="weight" type="text" value={formData.weight} onChange={handleChange} placeholder="e.g. 65 kg" />
                                </div>
                            </div>
                        </div>

                        <div className="form-section">
                            <div className="section-heading">
                                <div>
                                    <span className="section-label">Medical Details</span>
                                    <h2>Diagnosis & Prescription Notes</h2>
                                </div>
                            </div>

                            <div className="form-grid" style={{ display: "grid", gridTemplateColumns: "1fr", gap: 16 }}>
                                <div className="form-group">
                                    <label htmlFor="symptoms">Symptoms & Chief Complaints <span>*</span></label>
                                    <textarea id="symptoms" name="symptoms" rows="3" value={formData.symptoms} onChange={handleChange} placeholder="Describe patient complaints..." required />
                                </div>

                                <div className="form-group">
                                    <label htmlFor="diagnosis">Doctor's Clinical Diagnosis <span>*</span></label>
                                    <textarea id="diagnosis" name="diagnosis" rows="3" value={formData.diagnosis} onChange={handleChange} placeholder="Enter diagnosis details..." required />
                                </div>

                                <div className="form-group">
                                    <label htmlFor="doctorNotes">Prescription / Treatment Instructions</label>
                                    <textarea id="doctorNotes" name="doctorNotes" rows="3" value={formData.doctorNotes} onChange={handleChange} placeholder="Medicines, dosage, follow-up advice..." />
                                </div>
                            </div>
                        </div>

                        {/* Consultation Fee Section - Restricted Fee Edit */}
                        <div className="form-section" style={{ background: userCanEditFee ? "#f0f9ff" : "#fafbfc", border: `1px solid ${userCanEditFee ? "#bae6fd" : "#e2e8f0"}`, borderRadius: 12, padding: 16 }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                <div>
                                    <strong style={{ fontSize: 15, color: "#1e293b" }}>OP Consultation Fee Rate</strong>
                                    <small style={{ display: "block", color: "var(--muted)", fontSize: 12 }}>
                                        {userCanEditFee
                                            ? "👑 Administrator Privilege: You can edit the consultation fee rate for this visit."
                                            : "🔒 Read-Only: Only Administrator role can modify consultation fees."}
                                    </small>
                                </div>

                                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                    {userCanEditFee ? (
                                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                            <span style={{ fontWeight: 700, fontSize: 16 }}>₹</span>
                                            <input
                                                type="number"
                                                value={consultationFee}
                                                onChange={(e) => setConsultationFee(Number(e.target.value))}
                                                style={{ width: 120, padding: "6px 10px", fontSize: 16, fontWeight: 700 }}
                                            />
                                            <button
                                                type="button"
                                                className="secondary-button"
                                                style={{ padding: "6px 12px", background: "#fef3c7", color: "#92400e", borderColor: "#fde68a" }}
                                                onClick={async () => {
                                                    try {
                                                        await api.patients.update(patient.id, { consultationFee });
                                                        showToast(`Consultation fee updated to ₹${consultationFee} by Administrator!`, "success");
                                                    } catch (err) {
                                                        showToast("Failed to update fee.", "error");
                                                    }
                                                }}
                                            >
                                                ✏️ Save Fee
                                            </button>
                                        </div>
                                    ) : (
                                        <strong style={{ fontSize: 18, color: "#0f172a" }}>₹{consultationFee}</strong>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="form-actions" style={{ display: "flex", justifyContent: "flex-end", gap: 12, marginTop: 20 }}>
                            <button type="submit" className="primary-button" disabled={loading}>
                                {loading ? "Saving to Backend..." : "Save Consultation & Proceed to Services →"}
                            </button>
                        </div>
                    </form>
                </>
            )}
        </div>
    );
}