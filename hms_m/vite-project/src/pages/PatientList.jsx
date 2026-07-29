import React, { useMemo, useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import StatusBadge from "../components/StatusBadge";
import { api } from "../utils/api";
import { useToast } from "../context/ToastContext";

export default function PatientList() {
    const navigate = useNavigate();
    const showToast = useToast();
    const [search, setSearch] = useState("");
    const [patientType, setPatientType] = useState("All");
    const [selectedPatient, setSelectedPatient] = useState(null);
    const [patients, setPatients] = useState([]);
    const [loading, setLoading] = useState(true);

    const [historyData, setHistoryData] = useState(null);

    // Edit Patient Modal state
    const [editModalOpen, setEditModalOpen] = useState(false);
    const [editFormData, setEditFormData] = useState(null);
    const [savingEdit, setSavingEdit] = useState(false);

    const loadPatients = async () => {
        setLoading(true);
        try {
            const patientData = await api.patients.list();
            setPatients(patientData || []);
        } catch (error) {
            console.error("Failed to load patients", error);
            showToast("Unable to load patients from backend.", "error");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadPatients();
    }, []);

    useEffect(() => {
        if (!selectedPatient) {
            setHistoryData(null);
            return;
        }

        const fetchHistory = async () => {
            try {
                const data = await api.patients.getHistory(selectedPatient.id);
                setHistoryData(data || {
                    uhid: selectedPatient.uhid,
                    visits: [],
                    consultations: [],
                    admissions: [],
                    bills: [],
                    discharges: [],
                });
            } catch (err) {
                console.error("Failed to fetch history", err);
            }
        };

        fetchHistory();
    }, [selectedPatient]);

    const filteredPatients = useMemo(() => {
        return patients.filter((patient) => {
            const patientName = `${patient.firstName || ""} ${patient.lastName || ""}`.toLowerCase();
            const matchesSearch =
                patientName.includes(search.toLowerCase()) ||
                patient.patient_number?.toLowerCase().includes(search.toLowerCase()) ||
                patient.uhid?.toLowerCase().includes(search.toLowerCase()) ||
                patient.mobile?.includes(search);

            const matchesType =
                patientType === "All" ||
                (patientType === "Regular" && patient.patientType !== "Emergency") ||
                (patientType === "Emergency" && patient.patientType === "Emergency");

            return matchesSearch && matchesType;
        });
    }, [patients, search, patientType]);

    const handleDelete = async (id, name) => {
        if (!window.confirm(`Are you sure you want to delete patient record for ${name}?`)) return;
        try {
            await api.patients.delete(id);
            setPatients((prev) => prev.filter((patient) => patient.id !== id));
            showToast("Patient record deleted", "success");
            setSelectedPatient(null);
        } catch (error) {
            console.error("Failed to delete patient", error);
            showToast("Unable to delete patient record.", "error");
        }
    };

    const handleOpenEdit = (patient) => {
        setEditFormData({
            id: patient.id,
            name: patient.firstName || patient.name || "",
            last_name: patient.lastName || "",
            age: patient.age || 30,
            gender: patient.gender || "Male",
            blood_group: patient.bloodGroup || "O+",
            mobile: patient.mobile || "",
            address: patient.address || "",
            department: patient.department || "General Medicine",
            assigned_doctor: patient.assignedDoctor || "Dr. Sarah Jenkins",
            patient_type: patient.patientType || "Regular",
            status: patient.status || "Active Visit"
        });
        setEditModalOpen(true);
    };

    const handleSaveEdit = async (e) => {
        e.preventDefault();
        if (!editFormData) return;
        setSavingEdit(true);

        try {
            await api.patients.update(editFormData.id, editFormData);
            showToast("Patient details updated successfully!", "success");
            setEditModalOpen(false);
            setEditFormData(null);
            loadPatients();
        } catch (err) {
            console.error("Failed to update patient", err);
            showToast(err?.message || "Failed to update patient details.", "error");
        } finally {
            setSavingEdit(false);
        }
    };

    const handleCreateNewVisit = (patient) => {
        showToast(`Navigating to OPD Consultation for permanent UHID ${patient.uhid}!`, "success");
        setSelectedPatient(null);
        navigate(`/consultation/${patient.id}`);
    };

    return (
        <div className="patient-list-page">
            <div className="page-heading">
                <div>
                    <span className="page-label">Directory</span>
                    <h2>Registered Patients (Permanent UHIDs)</h2>
                    <p>Manage patients with life-long UHIDs (HSP000001). View complete lifecycle history, edit details, or create new visits.</p>
                </div>

                <Link to="/patient-registration" className="primary-button">
                    + Reception Register / Search
                </Link>
            </div>

            <div className="content-card">
                <div className="filter-bar" style={{ display: "flex", gap: 16, marginBottom: 20 }}>
                    <div style={{ flex: 1 }}>
                        <input
                            type="search"
                            placeholder="Search by UHID (e.g. HSP000001), mobile, or patient name..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>

                    <select
                        value={patientType}
                        onChange={(e) => setPatientType(e.target.value)}
                        style={{ width: 220 }}
                    >
                        <option value="All">All Patients</option>
                        <option value="Regular">Normal / OP</option>
                        <option value="Emergency">Emergency</option>
                    </select>
                </div>

                {filteredPatients.length === 0 ? (
                    <div className="empty-state" style={{ textAlign: "center", padding: "48px 0" }}>
                        <div className="empty-icon" style={{ fontSize: 36, marginBottom: 12 }}>📋</div>
                        <h3>No matching patient records found</h3>
                        <p style={{ color: "var(--muted)" }}>Try adjusting your search filter or use Reception Register / Search.</p>
                    </div>
                ) : loading ? (
                    <div className="empty-state" style={{ textAlign: "center", padding: "48px 0" }}>
                        <h3>Loading patients...</h3>
                    </div>
                ) : (
                    <div className="table-wrapper">
                        <table className="hospital-table">
                            <thead>
                                <tr>
                                    <th>Patient</th>
                                    <th>PERMANENT UHID</th>
                                    <th>Token / Visit ID</th>
                                    <th>Mobile</th>
                                    <th>Address</th>
                                    <th>Blood Group</th>
                                    <th>Current Status</th>
                                    <th>Lifecycle Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredPatients.map((patient) => (
                                    <tr key={patient.id}>
                                        <td>
                                            <div className="patient-name-cell" style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                                {patient.photo ? (
                                                    <img src={patient.photo} alt="" style={{ width: 36, height: 36, borderRadius: "50%", objectFit: "cover" }} />
                                                ) : (
                                                    <span className="patient-avatar" style={{ width: 36, height: 36, borderRadius: "50%", background: "var(--primary-light)", color: "var(--primary)", display: "grid", placeItems: "center", fontWeight: 700 }}>
                                                        {patient.firstName?.charAt(0) || patient.name?.charAt(0) || "P"}
                                                    </span>
                                                )}

                                                <div>
                                                    <strong>
                                                        {patient.firstName} {patient.lastName}
                                                    </strong>
                                                    <small style={{ display: "block", color: "var(--muted)", fontSize: 11 }}>
                                                        {patient.age}Y • {patient.gender}
                                                    </small>
                                                </div>
                                            </div>
                                        </td>

                                        <td>
                                            <code style={{ background: "#e0f2fe", color: "#0369a1", padding: "4px 8px", borderRadius: 6, fontSize: 13, fontWeight: 700 }}>
                                                {patient.uhid}
                                            </code>
                                        </td>

                                        <td>
                                            <strong style={{ color: patient.patientType === "Emergency" ? "var(--danger)" : "#176bde", fontSize: 13, fontWeight: 700 }}>
                                                {patient.tokenNumber || patient.lastVisitId || patient.visitNumber || patient.visitId || (patient.id ? `OP-${String(patient.id).padStart(3, "0")}` : "OP-001")}
                                            </strong>
                                        </td>

                                        <td>{patient.mobile}</td>

                                        <td style={{ maxWidth: 180, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }} title={patient.address || "N/A"}>
                                            {patient.address || "N/A"}
                                        </td>

                                        <td>
                                            <strong style={{ color: "var(--danger)" }}>{patient.bloodGroup || "N/A"}</strong>
                                        </td>

                                        <td>
                                            <StatusBadge status={patient.status || "Active Visit"} />
                                        </td>

                                        <td>
                                            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                                                <button
                                                    type="button"
                                                    className="secondary-button"
                                                    style={{ padding: "4px 8px", fontSize: 11, background: "#f0f7ff", color: "#176bde", borderColor: "#b3d7ff" }}
                                                    onClick={() => setSelectedPatient(patient)}
                                                    title="View Full History"
                                                >
                                                    📜
                                                </button>

                                                <button
                                                    type="button"
                                                    className="secondary-button"
                                                    style={{ padding: "4px 8px", fontSize: 11, background: "#fef3c7", color: "#92400e", borderColor: "#fde68a" }}
                                                    onClick={() => handleOpenEdit(patient)}
                                                    title="Edit Patient Details"
                                                >
                                                    ✏️
                                                </button>

                                                <Link to={`/consultation/${patient.id}`} className="primary-button" style={{ padding: "4px 8px", fontSize: 11 }} title="OPD Consultation">
                                                    🩺
                                                </Link>
                                                <Link to={`/services/${patient.id}`} className="secondary-button" style={{ padding: "4px 8px", fontSize: 11 }} title="Diagnostics">
                                                    🔬
                                                </Link>
                                                <Link to={`/billing/${patient.id}`} className="secondary-button" style={{ padding: "4px 8px", fontSize: 11 }} title="Billing">
                                                    💳
                                                </Link>
                                                <Link to={`/discharge/${patient.id}`} className="secondary-button" style={{ padding: "4px 8px", fontSize: 11 }} title="Discharge">
                                                    📋
                                                </Link>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Modal: Edit Patient Details */}
            {editModalOpen && editFormData && (
                <div style={{
                    position: "fixed",
                    inset: 0,
                    background: "rgba(15, 23, 42, 0.4)",
                    backdropFilter: "blur(4px)",
                    display: "grid",
                    placeItems: "center",
                    zIndex: 9999
                }}>
                    <div className="content-card" style={{ width: "90%", maxWidth: 540, padding: 24, boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)" }}>
                        <div className="card-heading" style={{ borderBottom: "1px solid var(--border)", paddingBottom: 12, marginBottom: 16, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <h3 style={{ margin: 0, fontSize: 18 }}>✏️ Edit Patient Record</h3>
                            <button
                                type="button"
                                style={{ background: "none", border: "none", fontSize: 18, cursor: "pointer", color: "var(--muted)" }}
                                onClick={() => { setEditModalOpen(false); setEditFormData(null); }}
                            >
                                ✕
                            </button>
                        </div>

                        <form onSubmit={handleSaveEdit}>
                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
                                <div className="form-group">
                                    <label>First Name</label>
                                    <input
                                        type="text"
                                        value={editFormData.name}
                                        onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Last Name</label>
                                    <input
                                        type="text"
                                        value={editFormData.last_name}
                                        onChange={(e) => setEditFormData({ ...editFormData, last_name: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 12 }}>
                                <div className="form-group">
                                    <label>Age</label>
                                    <input
                                        type="number"
                                        value={editFormData.age}
                                        onChange={(e) => setEditFormData({ ...editFormData, age: e.target.value })}
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Gender</label>
                                    <select
                                        value={editFormData.gender}
                                        onChange={(e) => setEditFormData({ ...editFormData, gender: e.target.value })}
                                    >
                                        <option value="Male">Male</option>
                                        <option value="Female">Female</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>Blood Group</label>
                                    <select
                                        value={editFormData.blood_group}
                                        onChange={(e) => setEditFormData({ ...editFormData, blood_group: e.target.value })}
                                    >
                                        <option value="A+">A+</option>
                                        <option value="A-">A-</option>
                                        <option value="B+">B+</option>
                                        <option value="B-">B-</option>
                                        <option value="O+">O+</option>
                                        <option value="O-">O-</option>
                                        <option value="AB+">AB+</option>
                                        <option value="AB-">AB-</option>
                                    </select>
                                </div>
                            </div>

                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
                                <div className="form-group">
                                    <label>Mobile Number</label>
                                    <input
                                        type="text"
                                        value={editFormData.mobile}
                                        onChange={(e) => setEditFormData({ ...editFormData, mobile: e.target.value })}
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Patient Type</label>
                                    <select
                                        value={editFormData.patient_type}
                                        onChange={(e) => setEditFormData({ ...editFormData, patient_type: e.target.value })}
                                    >
                                        <option value="Regular">Regular / OP</option>
                                        <option value="Emergency">Emergency</option>
                                    </select>
                                </div>
                            </div>

                            <div className="form-group" style={{ marginBottom: 12 }}>
                                <label>Address</label>
                                <input
                                    type="text"
                                    value={editFormData.address}
                                    onChange={(e) => setEditFormData({ ...editFormData, address: e.target.value })}
                                />
                            </div>

                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 20 }}>
                                <div className="form-group">
                                    <label>Department</label>
                                    <input
                                        type="text"
                                        value={editFormData.department}
                                        onChange={(e) => setEditFormData({ ...editFormData, department: e.target.value })}
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Assigned Doctor</label>
                                    <input
                                        type="text"
                                        value={editFormData.assigned_doctor}
                                        onChange={(e) => setEditFormData({ ...editFormData, assigned_doctor: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div style={{ display: "flex", gap: 12, justifyContent: "flex-end" }}>
                                <button
                                    type="button"
                                    className="secondary-button"
                                    onClick={() => { setEditModalOpen(false); setEditFormData(null); }}
                                >
                                    Cancel
                                </button>
                                <button type="submit" className="primary-button" disabled={savingEdit}>
                                    {savingEdit ? "Saving..." : "Save Changes"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Slide-over Patient Full History Drawer (Grouped by Permanent UHID) */}
            {selectedPatient && historyData && (
                <div style={{ position: "fixed", inset: 0, zIndex: 999, display: "flex", justifyContent: "flex-end", background: "rgba(0,0,0,0.5)" }}>
                    <div style={{ width: 580, maxOutWidth: "100%", background: "#fff", height: "100%", padding: 24, overflowY: "auto", boxShadow: "var(--shadow)" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, borderBottom: "1px solid #e2e8f0", paddingBottom: 12 }}>
                            <div>
                                <span style={{ fontSize: 11, fontWeight: 800, textTransform: "uppercase", color: "#0284c7" }}>Patient Permanent Lifecycle</span>
                                <h3 style={{ margin: 0, fontSize: 20 }}>{selectedPatient.firstName} {selectedPatient.lastName}</h3>
                            </div>
                            <button type="button" className="secondary-button" onClick={() => setSelectedPatient(null)}>✕ Close</button>
                        </div>

                        {/* Permanent UHID Badge Banner */}
                        <div style={{ background: "#e0f2fe", border: "2px solid #38bdf8", padding: 14, borderRadius: 10, marginBottom: 20, textAlign: "center" }}>
                            <span style={{ fontSize: 12, color: "#0369a1", fontWeight: 700 }}>PERMANENT UHID FOR LIFE</span>
                            <h2 style={{ margin: "4px 0 0 0", color: "#0c4a6e", fontFamily: "monospace", fontSize: 24 }}>{historyData.uhid}</h2>
                        </div>

                        {/* Patient Basic Info */}
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 12 }}>
                            <div style={{ background: "#f8fafc", padding: 10, borderRadius: 8 }}>
                                <small style={{ color: "var(--muted)", display: "block" }}>Age & Gender</small>
                                <strong>{selectedPatient.age} Y / {selectedPatient.gender}</strong>
                            </div>
                            <div style={{ background: "#f8fafc", padding: 10, borderRadius: 8 }}>
                                <small style={{ color: "var(--muted)", display: "block" }}>Mobile</small>
                                <strong>{selectedPatient.mobile}</strong>
                            </div>
                            <div style={{ background: "#f8fafc", padding: 10, borderRadius: 8 }}>
                                <small style={{ color: "var(--muted)", display: "block" }}>Blood Group</small>
                                <strong style={{ color: "var(--danger)" }}>{selectedPatient.bloodGroup || "N/A"}</strong>
                            </div>
                        </div>

                        {/* Full Residential Address */}
                        <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", padding: 12, borderRadius: 8, marginBottom: 20 }}>
                            <small style={{ color: "var(--muted)", display: "block", fontSize: 11, fontWeight: 700 }}>📍 RESIDENTIAL ADDRESS</small>
                            <span style={{ fontSize: 13, color: "#1e293b", fontWeight: 600 }}>{selectedPatient.address || "No address on record."}</span>
                        </div>

                        <div style={{ display: "flex", gap: 12, marginBottom: 20 }}>
                            <button
                                type="button"
                                className="primary-button"
                                style={{ flex: 1, background: "#10b981", borderColor: "#10b981" }}
                                onClick={() => handleCreateNewVisit(selectedPatient)}
                            >
                                + Create New OP / Return Visit (Same UHID: {historyData.uhid})
                            </button>
                            <button
                                type="button"
                                className="secondary-button"
                                style={{ background: "#fef3c7", color: "#92400e", borderColor: "#fde68a" }}
                                onClick={() => {
                                    const p = selectedPatient;
                                    setSelectedPatient(null);
                                    handleOpenEdit(p);
                                }}
                            >
                                ✏️ Edit
                            </button>
                        </div>

                        {/* Complete Lifecycle History Timeline */}
                        <h4 style={{ margin: "20px 0 12px 0", borderBottom: "2px dashed #cbd5e1", paddingBottom: 6 }}>
                            📜 Complete History Timeline (UHID: {historyData.uhid})
                        </h4>

                        {/* 1. VISITS */}
                        <div style={{ marginBottom: 20 }}>
                            <h5 style={{ margin: "0 0 8px 0", color: "#1e293b", fontSize: 14 }}>🏥 Visits ({historyData.visits.length})</h5>
                            {historyData.visits.length === 0 ? (
                                <p style={{ fontSize: 12, color: "#94a3b8" }}>No visits recorded.</p>
                            ) : (
                                historyData.visits.map((v) => (
                                    <div key={v.id} style={{ background: "#f1f5f9", padding: 10, borderRadius: 8, marginBottom: 8, fontSize: 13 }}>
                                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                                            <strong style={{ color: "#176bde" }}>{v.visitId} ({v.visitType})</strong>
                                            <small>{new Date(v.visitDate).toLocaleDateString()}</small>
                                        </div>
                                        <div><strong>Doctor:</strong> {v.doctor} ({v.department})</div>
                                        <div style={{ color: "#475569" }}>Reason: {v.visitReason}</div>
                                    </div>
                                ))
                            )}
                        </div>

                        {/* 2. CONSULTATIONS */}
                        <div style={{ marginBottom: 20 }}>
                            <h5 style={{ margin: "0 0 8px 0", color: "#1e293b", fontSize: 14 }}>🩺 Consultations ({historyData.consultations.length})</h5>
                            {historyData.consultations.length === 0 ? (
                                <p style={{ fontSize: 12, color: "#94a3b8" }}>No consultation clinical notes yet.</p>
                            ) : (
                                historyData.consultations.map((c) => (
                                    <div key={c.id} style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", padding: 10, borderRadius: 8, marginBottom: 8, fontSize: 13 }}>
                                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                                            <strong style={{ color: "#166534" }}>{c.consultationId || "Consultation"} — {c.doctorName}</strong>
                                            <small>{new Date(c.createdAt).toLocaleDateString()}</small>
                                        </div>
                                        <div><strong>Diagnosis:</strong> {c.diagnosis}</div>
                                        {c.symptoms && <div><strong>Symptoms:</strong> {c.symptoms}</div>}
                                        {c.prescription && (
                                            <div style={{ marginTop: 4, background: "#fff", padding: 6, borderRadius: 4, fontFamily: "monospace", fontSize: 12 }}>
                                                💊 {c.prescription}
                                            </div>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>

                        {/* 3. ADMISSIONS */}
                        <div style={{ marginBottom: 20 }}>
                            <h5 style={{ margin: "0 0 8px 0", color: "#1e293b", fontSize: 14 }}>🛏️ IP Admissions ({historyData.admissions.length})</h5>
                            {historyData.admissions.length === 0 ? (
                                <p style={{ fontSize: 12, color: "#94a3b8" }}>No inpatient admissions.</p>
                            ) : (
                                historyData.admissions.map((a) => (
                                    <div key={a.id} style={{ background: "#fefce8", border: "1px solid #fef08a", padding: 10, borderRadius: 8, marginBottom: 8, fontSize: 13 }}>
                                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                                            <strong style={{ color: "#854d0e" }}>{a.admissionId} — {a.room} ({a.bed})</strong>
                                            <small>{new Date(a.admitDate).toLocaleDateString()}</small>
                                        </div>
                                        <div>Doctor: {a.doctor} · Status: {a.status}</div>
                                    </div>
                                ))
                            )}
                        </div>

                        {/* 4. BILLS & RECEIPTS */}
                        <div style={{ marginBottom: 20 }}>
                            <h5 style={{ margin: "0 0 8px 0", color: "#1e293b", fontSize: 14 }}>💳 Financial Bills & Receipts ({historyData.bills.length})</h5>
                            {historyData.bills.length === 0 ? (
                                <p style={{ fontSize: 12, color: "#94a3b8" }}>No bills generated yet.</p>
                            ) : (
                                historyData.bills.map((b) => (
                                    <div key={b.id} style={{ background: "#fdf4ff", border: "1px solid #f5d0fe", padding: 10, borderRadius: 8, marginBottom: 8, fontSize: 13 }}>
                                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                                            <strong style={{ color: "#86198f" }}>{b.billId || b.billNumber} {b.receiptId ? `(Receipt: ${b.receiptId})` : ""}</strong>
                                            <strong style={{ color: "#10b981" }}>₹{b.grandTotal} ({b.paymentStatus})</strong>
                                        </div>
                                        <div>Paid via: {b.paymentMode || "Cash"} · Date: {new Date(b.createdAt).toLocaleDateString()}</div>
                                    </div>
                                ))
                            )}
                        </div>

                        {/* 5. DISCHARGES */}
                        <div style={{ marginBottom: 20 }}>
                            <h5 style={{ margin: "0 0 8px 0", color: "#1e293b", fontSize: 14 }}>📋 Discharge Summaries ({historyData.discharges.length})</h5>
                            {historyData.discharges.length === 0 ? (
                                <p style={{ fontSize: 12, color: "#94a3b8" }}>No discharge records.</p>
                            ) : (
                                historyData.discharges.map((d) => (
                                    <div key={d.id} style={{ background: "#eff6ff", border: "1px solid #bfdbfe", padding: 10, borderRadius: 8, marginBottom: 8, fontSize: 13 }}>
                                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                                            <strong style={{ color: "#1e40af" }}>{d.dischargeId || "Discharge"}</strong>
                                            <small>{new Date(d.dischargeDate).toLocaleDateString()}</small>
                                        </div>
                                        <div><strong>Summary:</strong> {d.summary}</div>
                                        {d.followUpDate && <div><strong>Follow-up Date:</strong> {d.followUpDate}</div>}
                                    </div>
                                ))
                            )}
                        </div>

                        <div style={{ display: "flex", gap: 12, marginTop: 24 }}>
                            <button
                                type="button"
                                className="secondary-button"
                                style={{ flex: 1, color: "var(--danger)" }}
                                onClick={() => handleDelete(selectedPatient.id, `${selectedPatient.firstName} ${selectedPatient.lastName}`)}
                            >
                                🗑️ Delete Permanent Patient Record
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}