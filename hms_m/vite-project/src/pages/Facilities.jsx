import React, { useState, useEffect, useContext } from "react";
import { useNavigate } from "react-router-dom";
import {
    getPatients,
    getAdmissions,
    saveAdmission,
    updatePatient,
    getDoctors
} from "../utils/Storage";
import { useToast } from "../context/ToastContext";
import { AuthContext } from "../context/AuthContext";
import { canEditAmount } from "../utils/rbac";
import { api } from "../utils/api";

const WARDS = [
    {
        id: "icu",
        name: "ICU - 1st Floor",
        capacity: 10,
        beds: Array.from({ length: 10 }, (_, i) => `Bed #${101 + i}`)
    },
    {
        id: "general",
        name: "General Ward - 2nd Floor",
        capacity: 20,
        beds: Array.from({ length: 20 }, (_, i) => `Bed #${201 + i}`)
    },
    {
        id: "deluxe",
        name: "Deluxe Ward - 3rd Floor",
        capacity: 8,
        beds: Array.from({ length: 8 }, (_, i) => `Bed #${301 + i}`)
    },
    {
        id: "emergency",
        name: "Emergency Ward - Ground Floor",
        capacity: 12,
        beds: Array.from({ length: 12 }, (_, i) => `Bed #${401 + i}`)
    },
    {
        id: "pediatric",
        name: "Pediatric Ward - 4th Floor",
        capacity: 10,
        beds: Array.from({ length: 10 }, (_, i) => `Bed #${501 + i}`)
    }
];

export default function Facilities() {
    const navigate = useNavigate();
    const showToast = useToast();
    const { user } = useContext(AuthContext);
    const userCanEditAmount = canEditAmount(user?.role);

    const [selectedWardId, setSelectedWardId] = useState("icu");
    const [admissionsList, setAdmissionsList] = useState([]);
    const [patientsList, setPatientsList] = useState([]);
    const [doctorsList, setDoctorsList] = useState([]);
    
    // Modal state for bed allocation
    const [allocationModal, setAllocationModal] = useState({
        isOpen: false,
        ward: null,
        bed: null,
        selectedPatientId: "",
        admissionType: "Emergency",
        roomCharge: 1500
    });

    // Modal state for bed detail / release
    const [detailModal, setDetailModal] = useState({
        isOpen: false,
        admission: null
    });

    const loadData = async () => {
        try {
            const livePatients = await api.patients.list();
            if (Array.isArray(livePatients) && livePatients.length > 0) {
                setPatientsList(livePatients);
            } else {
                setPatientsList(getPatients());
            }
        } catch (err) {
            setPatientsList(getPatients());
        }

        try {
            const liveAdmissions = await api.admissions.list();
            const localAdmissions = getAdmissions();
            
            const normalizedDbAdmissions = (liveAdmissions || []).map((adm) => ({
                id: `db_${adm.admission_id}`,
                dbId: adm.admission_id,
                uhid: adm.patient_number || "UHID",
                patientId: adm.patient_id,
                patientName: adm.patient_name || "Admitted Patient",
                room: adm.ward_name || adm.room || "General Ward - 2nd Floor",
                bed: adm.bed_number,
                doctor: adm.doctor_name || "Dr. Sarah Jenkins",
                status: (adm.status === "DISCHARGED" || adm.status === "Discharged") ? "Discharged" : "Admitted",
                admitDate: adm.admission_date || new Date().toISOString()
            }));

            // Exclude local duplicates if DB already has the admission record for that patient/bed or if local item is discharged
            const dbPatientIds = new Set(normalizedDbAdmissions.map(a => String(a.patientId)));
            const uniqueLocalAdmissions = localAdmissions.filter(a => !dbPatientIds.has(String(a.patientId)));

            setAdmissionsList([...normalizedDbAdmissions, ...uniqueLocalAdmissions]);
        } catch (err) {
            setAdmissionsList(getAdmissions());
        }

        setDoctorsList(getDoctors());
    };

    useEffect(() => {
        loadData();
        window.addEventListener("storage", loadData);
        return () => window.removeEventListener("storage", loadData);
    }, []);

    // Active admissions (status === "Admitted" or status === "ADMITTED")
    const activeAdmissions = admissionsList.filter(
        adm => (adm.status === "Admitted" || adm.status === "ADMITTED")
    );

    // Group admissions by bed key
    const occupancyMap = {};
    activeAdmissions.forEach(adm => {
        const bedKey = adm.bed || adm.bed_number;
        if (bedKey) occupancyMap[bedKey] = adm;
        occupancyMap[`${adm.room}::${bedKey}`] = adm;
    });

    // Patients currently unassigned a bed (non-discharged patients)
    const activeAdmissionPatientIds = new Set(activeAdmissions.map(adm => String(adm.patientId)));
    const unallocatedPatients = patientsList.filter(
        p => p.status !== "Discharged" && !activeAdmissionPatientIds.has(String(p.id))
    );

    const selectedWard = WARDS.find(w => w.id === selectedWardId);

    const getWardStats = (ward) => {
        const wardBeds = new Set(ward.beds);
        const occupied = activeAdmissions.filter(adm => wardBeds.has(adm.bed || adm.bed_number) || adm.room === ward.name).length;
        return occupied;
    };

    const handleOpenAllocate = (ward, bed) => {
        const existingOccupant = activeAdmissions.find(
            adm => (adm.bed === bed || adm.bed_number === bed || adm.room === bed)
        );
        if (existingOccupant) {
            showToast(`Bed ${bed} is currently occupied by ${existingOccupant.patientName || 'another patient'}. Patient must be discharged first.`, "warning");
            setDetailModal({ isOpen: true, admission: existingOccupant });
            return;
        }

        if (unallocatedPatients.length === 0) {
            showToast("No active registered patients available for bed allocation. Please register a patient first.", "info");
            return;
        }
        setAllocationModal({
            isOpen: true,
            ward,
            bed,
            selectedPatientId: unallocatedPatients[0]?.id || "",
            admissionType: "Emergency"
        });
    };

    const handleAllocate = async (e) => {
        e.preventDefault();
        const { ward, bed, selectedPatientId, admissionType } = allocationModal;
        if (!selectedPatientId) return;

        // Double check if bed is already occupied by an active admission
        const existingOccupant = activeAdmissions.find(
            adm => (adm.bed === bed || adm.bed_number === bed || adm.room === bed)
        );
        if (existingOccupant) {
            showToast(`Bed ${bed} is already occupied by ${existingOccupant.patientName}! Discharge patient before re-allocation.`, "error");
            setAllocationModal({ isOpen: false, ward: null, bed: null, selectedPatientId: "" });
            return;
        }

        const patient = patientsList.find(p => String(p.id) === String(selectedPatientId));
        if (!patient) return;

        try {
            // Save in PostgreSQL Database
            try {
                await api.admissions.create({
                    hospital_id: patient.hospital_id || 1,
                    patient_id: Number(patient.id),
                    doctor_id: patient.doctor_id || 1,
                    bed_number: bed,
                    admission_type: admissionType || "Emergency",
                    status: "ADMITTED"
                });
            } catch (dbErr) {
                console.warn("PostgreSQL admission create fallback:", dbErr);
                const errDetail = dbErr?.detail || dbErr?.message || "";
                if (errDetail.includes("occupied")) {
                    showToast(errDetail, "error");
                    setAllocationModal({ isOpen: false, ward: null, bed: null, selectedPatientId: "" });
                    return;
                }
            }

            saveAdmission({
                uhid: patient.uhid || patient.patientNumber,
                patientId: patient.id,
                patientName: `${patient.firstName || patient.name} ${patient.lastName || ''}`.trim(),
                room: ward.name,
                bed: bed,
                admissionType: admissionType || "Emergency",
                doctor: patient.assignedDoctor || patient.doctor || "Dr. Sarah Jenkins"
            });

            // Update patient status to "Admitted" in backend
            try {
                await api.patients.update(patient.id, { status: "Admitted" });
            } catch (err) {
                updatePatient(patient.id, { status: "Admitted" });
            }

            showToast(`Allocated ${bed} in ${ward.name} to ${patient.firstName || patient.name}`, "success");
            setAllocationModal({ isOpen: false, ward: null, bed: null, selectedPatientId: "" });
            loadData();
        } catch (err) {
            console.error(err);
            showToast("Failed to allocate bed.", "error");
        }
    };

    const handleReleaseBed = async (admissionId) => {
        if (!window.confirm("Are you sure you want to release this bed? This will mark the admission as completed.")) return;

        try {
            const targetAdmission = admissionsList.find(adm => adm.id === admissionId || String(adm.dbId) === String(admissionId));

            if (targetAdmission?.dbId) {
                try {
                    await api.admissions.update(targetAdmission.dbId, { status: "DISCHARGED" });
                } catch (dbErr) {
                    console.warn("PostgreSQL admission update:", dbErr);
                }
            }

            if (targetAdmission?.patientId || targetAdmission?.uhid) {
                try {
                    await api.patients.update(targetAdmission.patientId || targetAdmission.uhid, { status: "Discharged" });
                } catch (err) {
                    console.warn("Patient status update:", err);
                }
                updatePatient(targetAdmission.patientId || targetAdmission.uhid, { status: "Discharged" });
            }

            // Also update local storage admission status to "Discharged" so local fallback doesn't keep showing it as Admitted
            const localAdmissions = getAdmissions();
            const updatedLocalAdmissions = localAdmissions.map((adm) =>
                (String(adm.id) === String(admissionId) ||
                 String(adm.patientId) === String(targetAdmission?.patientId) ||
                 String(adm.uhid) === String(targetAdmission?.uhid))
                    ? { ...adm, status: "Discharged" }
                    : adm
            );
            localStorage.setItem("hospital_admissions", JSON.stringify(updatedLocalAdmissions));

            showToast("Bed released and patient status updated to Discharged.", "success");
            setDetailModal({ isOpen: false, admission: null });
            await loadData();
        } catch (err) {
            console.error(err);
            showToast("Failed to release bed.", "error");
        }
    };

    const handlePrintBedSlip = (admission) => {
        if (!admission) return;
        const win = window.open("", "_blank");
        if (!win) return;

        const html = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Bed Allocation Slip - ${admission.uhid}</title>
                <style>
                    body { font-family: 'Inter', system-ui, sans-serif; padding: 24px; color: #1e293b; background: #fff; max-width: 520px; margin: 0 auto; }
                    .slip-card { border: 2px solid #e2e8f0; border-radius: 12px; padding: 24px; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
                    .header { text-align: center; border-bottom: 2px dashed #cbd5e1; padding-bottom: 16px; margin-bottom: 16px; }
                    .logo { font-size: 24px; font-weight: 800; color: #176bde; letter-spacing: -0.5px; }
                    .title { font-size: 13px; font-weight: 700; color: #64748b; text-transform: uppercase; margin-top: 4px; }
                    .token-box { background: #f0fdf4; border: 1px solid #86efac; border-radius: 8px; padding: 12px; text-align: center; margin-bottom: 16px; }
                    .token-num { font-size: 20px; font-weight: 800; color: #166534; }
                    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; font-size: 13px; margin-bottom: 16px; }
                    .grid-full { grid-column: span 2; }
                    .field-label { color: #64748b; font-size: 11px; text-transform: uppercase; font-weight: 700; display: block; }
                    .field-val { font-weight: 700; color: #0f172a; }
                    .footer { text-align: center; font-size: 11px; color: #94a3b8; margin-top: 20px; border-top: 1px solid #f1f5f9; padding-top: 12px; }
                </style>
            </head>
            <body>
                <div class="slip-card">
                    <div class="header">
                        <div class="logo">CityCare Hospital</div>
                        <div class="title">Official Inpatient Bed Allocation Slip</div>
                    </div>

                    <div class="token-box">
                        <div style="font-size: 11px; color: #16a34a; font-weight: 700;">ADMISSION & BED NUMBER</div>
                        <div class="token-num">${admission.room || 'ICU-201'} (${admission.bed || 'B-01'})</div>
                    </div>

                    <div class="grid">
                        <div><span class="field-label">Permanent UHID</span><span class="field-val" style="color:#176bde">${admission.uhid}</span></div>
                        <div><span class="field-label">Admission ID</span><span class="field-val">${admission.admission_number || admission.id}</span></div>
                        
                        <div class="grid-full"><span class="field-label">Patient Name</span><span class="field-val" style="font-size: 15px;">${admission.patientName}</span></div>
                        
                        <div><span class="field-label">Ward Name</span><span class="field-val">${admission.ward || 'ICU Ward'}</span></div>
                        <div><span class="field-label">Daily Bed Rate</span><span class="field-val">₹${admission.roomCharge || (admission.room?.includes('ICU') ? 5000 : 1500)} / day</span></div>
                        
                        <div><span class="field-label">Admitted Date</span><span class="field-val">${new Date(admission.admitDate).toLocaleDateString()}</span></div>
                        <div><span class="field-label">Bed Status</span><span class="field-val" style="color:#16a34a">OCCUPIED</span></div>
                        
                        <div class="grid-full"><span class="field-label">Attending Doctor</span><span class="field-val">${admission.doctor || 'Dr. Sarah Jenkins'}</span></div>
                    </div>

                    <div class="footer">
                        Issued by Inpatient Bed Management • CityCare Hospital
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
        <div className="facilities-page" style={{ padding: "0px" }}>
            <div className="page-heading">
                <div>
                    <span className="page-label">Inpatient Infrastructure</span>
                    <h2>Hospital Facilities & Bed Management</h2>
                    <p>Monitor ward occupancy, manage real-time bed allocations, and coordinate inpatient admissions.</p>
                </div>
            </div>

            {/* Ward Summary Cards */}
            <div className="stats-grid" style={{ marginBottom: 28 }}>
                {WARDS.map((ward) => {
                    const occupied = getWardStats(ward.name);
                    const pct = Math.round((occupied / ward.capacity) * 100);
                    const isSelected = selectedWardId === ward.id;

                    return (
                        <button
                            type="button"
                            key={ward.id}
                            className={`stat-card ${isSelected ? "active-ward-card" : ""}`}
                            onClick={() => setSelectedWardId(ward.id)}
                            style={{
                                border: isSelected ? "2px solid var(--primary)" : "1px solid var(--border)",
                                background: isSelected ? "var(--primary-light)" : "var(--surface)",
                                cursor: "pointer",
                                width: "100%",
                                textAlign: "left",
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "stretch",
                                gap: 8,
                                padding: 16
                            }}
                        >
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                <span style={{ fontWeight: 700, color: isSelected ? "var(--primary)" : "var(--muted)", fontSize: 12 }}>
                                    {ward.name.split(" - ")[0]}
                                </span>
                                <span style={{ fontSize: 20 }}>
                                    {ward.id === "icu" ? "🏥" : ward.id === "deluxe" ? "⭐" : "🛏️"}
                                </span>
                            </div>
                            
                            <div style={{ margin: "2px 0" }}>
                                <strong style={{ fontSize: 22, color: "var(--text)", display: "block" }}>
                                    {occupied} / {ward.capacity}
                                </strong>
                                <small style={{ color: "var(--muted)", fontSize: 11 }}>Beds Occupied ({pct}%)</small>
                            </div>

                            {/* Progress bar */}
                            <div style={{ width: "100%", height: 6, background: "rgba(0,0,0,0.06)", borderRadius: 3, overflow: "hidden", marginTop: 4 }}>
                                <div style={{ 
                                    width: `${pct}%`, 
                                    height: "100%", 
                                    background: pct > 80 ? "var(--danger)" : pct > 50 ? "var(--warning)" : "var(--success)", 
                                    borderRadius: 3 
                                }} />
                            </div>
                        </button>
                    );
                })}
            </div>

            {/* Layout Grid: Bed Map + Sidebar for Unallocated Patients */}
            <div style={{ display: "grid", gridTemplateColumns: unallocatedPatients.length > 0 ? "2.2fr 0.8fr" : "1fr", gap: 24 }}>
                
                {/* Active Ward Bed Grid Map */}
                {selectedWard && (
                    <div className="content-card" style={{ padding: 24 }}>
                        <div className="card-heading" style={{ borderBottom: "1px solid var(--border)", paddingBottom: 16, marginBottom: 20 }}>
                            <div>
                                <span className="section-label">Interactive Bed Layout</span>
                                <h3 style={{ fontSize: 20, margin: "4px 0 0 0" }}>{selectedWard.name} Bed Grid</h3>
                            </div>
                            <span style={{ background: "var(--primary-light)", color: "var(--primary)", padding: "4px 10px", borderRadius: 20, fontSize: 12, fontWeight: 700 }}>
                                Capacity: {selectedWard.capacity} Beds
                            </span>
                        </div>

                        <div style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(auto-fill, minmax(130px, 1fr))",
                            gap: 16
                        }}>
                            {selectedWard.beds.map((bedName) => {
                                const occupant = occupancyMap[bedName] || activeAdmissions.find(
                                    a => a.bed === bedName || a.bed_number === bedName || a.room === bedName
                                );
                                const isOccupied = !!occupant;

                                return (
                                    <button
                                        type="button"
                                        key={bedName}
                                        onClick={() => {
                                            if (isOccupied) {
                                                setDetailModal({ isOpen: true, admission: occupant });
                                            } else {
                                                handleOpenAllocate(selectedWard, bedName);
                                            }
                                        }}
                                        style={{
                                            border: "1px solid var(--border)",
                                            borderRadius: 14,
                                            background: isOccupied ? "var(--danger-light)" : "var(--success-light)",
                                            borderColor: isOccupied ? "#fecaca" : "#bbf7d0",
                                            padding: 16,
                                            textAlign: "center",
                                            position: "relative",
                                            transition: "transform 0.2s ease, box-shadow 0.2s ease",
                                            cursor: "pointer",
                                            minHeight: 110,
                                            display: "flex",
                                            flexDirection: "column",
                                            alignItems: "center",
                                            justifyContent: "space-between"
                                        }}
                                        className="facility-bed-btn"
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.transform = "translateY(-3px)";
                                            e.currentTarget.style.boxShadow = "0 8px 16px rgba(0,0,0,0.06)";
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.transform = "translateY(0)";
                                            e.currentTarget.style.boxShadow = "none";
                                        }}
                                    >
                                        <div style={{ fontSize: 24 }}>🛏️</div>
                                        <div>
                                            <strong style={{ fontSize: 13, display: "block", color: "var(--text)" }}>{bedName}</strong>
                                            <span style={{ 
                                                fontSize: 10, 
                                                fontWeight: 700, 
                                                textTransform: "uppercase",
                                                color: isOccupied ? "var(--danger)" : "var(--success)" 
                                            }}>
                                                {isOccupied ? "Occupied" : "Available"}
                                            </span>
                                        </div>
                                        {isOccupied && (
                                            <div style={{ 
                                                width: "100%", 
                                                overflow: "hidden", 
                                                textOverflow: "ellipsis", 
                                                whiteSpace: "nowrap", 
                                                fontSize: 11, 
                                                fontWeight: 600, 
                                                color: "var(--danger-dark)",
                                                marginTop: 4 
                                            }}>
                                                {occupant.patientName}
                                            </div>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* Sidebar: Patients awaiting Bed Allocation */}
                {unallocatedPatients.length > 0 && (
                    <div className="content-card" style={{ borderLeft: "4px solid var(--warning)" }}>
                        <div className="card-heading" style={{ marginBottom: 16 }}>
                            <div>
                                <span className="section-label" style={{ color: "var(--warning)" }}>Awaiting Bed</span>
                                <h3 style={{ fontSize: 16 }}>Pending Wards</h3>
                            </div>
                        </div>

                        <p style={{ margin: "0 0 16px 0", fontSize: 12, color: "var(--muted)" }}>
                            The following patients have been registered/billed for Inpatient Admission but do not have a bed assigned.
                        </p>

                        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                            {unallocatedPatients.map((patient) => (
                                <div
                                    key={patient.id}
                                    style={{
                                        background: "#fff9f0",
                                        border: "1px solid #ffeeba",
                                        borderRadius: 10,
                                        padding: 12,
                                        fontSize: 13
                                    }}
                                >
                                    <div style={{ fontWeight: 700 }}>{patient.firstName || patient.name} {patient.lastName || ''}</div>
                                    <div style={{ fontSize: 11, color: "var(--muted)", margin: "2px 0 6px" }}>
                                        <code>{patient.uhid || patient.patientNumber}</code> • {patient.age ? `${patient.age} Y` : ''} {patient.gender}
                                    </div>
                                    <button
                                        type="button"
                                        className="primary-button"
                                        style={{ 
                                            width: "100%", 
                                            minHeight: 32, 
                                            fontSize: 11, 
                                            background: "var(--warning)", 
                                            borderColor: "var(--warning)",
                                            color: "#1e293b" 
                                        }}
                                        onClick={() => handleOpenAllocate(selectedWard, `Bed #${selectedWard.name.includes("General") ? "201" : selectedWard.name.includes("ICU") ? "101" : "301"}`)}
                                    >
                                        Allocate in {selectedWard.name.split(" - ")[0]}
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* Modal: Bed Allocation Dialog */}
            {allocationModal.isOpen && (
                <div style={{
                    position: "fixed",
                    inset: 0,
                    background: "rgba(15, 23, 42, 0.4)",
                    backdropFilter: "blur(4px)",
                    display: "grid",
                    placeItems: "center",
                    zIndex: 999
                }}>
                    <div className="content-card" style={{ width: "90%", maxWidth: 440, padding: 24, boxShadow: "0 20px 25px -5px rgba(0,0,0,0.15)" }}>
                        <div className="card-heading" style={{ borderBottom: "1px solid var(--border)", paddingBottom: 12, marginBottom: 16 }}>
                            <h3 style={{ margin: 0 }}>Allocate Inpatient Bed</h3>
                            <button 
                                type="button" 
                                style={{ background: "none", border: "none", fontSize: 18, color: "var(--muted)", cursor: "pointer" }}
                                onClick={() => setAllocationModal({ isOpen: false, ward: null, bed: null, selectedPatientId: "" })}
                            >
                                ✕
                            </button>
                        </div>

                        <form onSubmit={handleAllocate}>
                            <div style={{ marginBottom: 14 }}>
                                <span style={{ fontSize: 11, color: "var(--muted)", textTransform: "uppercase", fontWeight: 700 }}>Target Location</span>
                                <div style={{ fontWeight: 700, fontSize: 15, marginTop: 4, color: "var(--primary)" }}>
                                    {allocationModal.ward.name} • {allocationModal.bed}
                                </div>
                            </div>

                            <div className="form-group" style={{ marginBottom: 16 }}>
                                <label htmlFor="patientSelect">Select Inpatient Patient</label>
                                <select
                                    id="patientSelect"
                                    value={allocationModal.selectedPatientId}
                                    onChange={(e) => setAllocationModal(prev => ({ ...prev, selectedPatientId: e.target.value }))}
                                    required
                                >
                                    {unallocatedPatients.map((p) => (
                                        <option key={p.id} value={p.id}>
                                            {p.firstName || p.name} {p.lastName || ''} ({p.uhid || p.patientNumber})
                                        </option>
                                    ))}
                                </select>
                                <div className="form-group" style={{ marginBottom: 16 }}>
                                    <label htmlFor="admissionTypeSelect">Admission Type</label>
                                    <select
                                        id="admissionTypeSelect"
                                        value={allocationModal.admissionType || "Emergency"}
                                        onChange={(e) => setAllocationModal(prev => ({ ...prev, admissionType: e.target.value }))}
                                        required
                                    >
                                        <option value="Emergency">Emergency</option>
                                        <option value="Routine">Routine</option>
                                        <option value="Scheduled">Scheduled</option>
                                        <option value="Urgent">Urgent</option>
                                    </select>
                                </div>

                                <div className="form-group" style={{ marginBottom: 20 }}>
                                    <label style={{ display: "flex", justifyContent: "space-between" }}>
                                        <span>Daily Bed Charge (₹/day)</span>
                                        {!userCanEditAmount && <span style={{ color: "#94a3b8", fontSize: 11 }}>🔒 Admin Only</span>}
                                    </label>
                                    {userCanEditAmount ? (
                                        <input
                                            type="number"
                                            value={allocationModal.roomCharge || 1500}
                                            onChange={(e) => setAllocationModal(prev => ({ ...prev, roomCharge: Number(e.target.value) }))}
                                            style={{ fontWeight: 700 }}
                                        />
                                    ) : (
                                        <div style={{ padding: "8px 12px", background: "#f1f5f9", borderRadius: 6, fontWeight: 700, color: "#475569" }}>
                                            ₹{allocationModal.roomCharge || 1500} / day (Fixed)
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div style={{ display: "flex", gap: 12, justifyContent: "flex-end" }}>
                                <button
                                    type="button"
                                    className="secondary-button"
                                    onClick={() => setAllocationModal({ isOpen: false, ward: null, bed: null, selectedPatientId: "" })}
                                >
                                    Cancel
                                </button>
                                <button type="submit" className="primary-button">
                                    Confirm Bed Allocation
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal: Bed Details / Release Bed */}
            {detailModal.isOpen && detailModal.admission && (
                <div style={{
                    position: "fixed",
                    inset: 0,
                    background: "rgba(15, 23, 42, 0.4)",
                    backdropFilter: "blur(4px)",
                    display: "grid",
                    placeItems: "center",
                    zIndex: 999
                }}>
                    <div className="content-card" style={{ width: "90%", maxWidth: 460, padding: 24, boxShadow: "0 20px 25px -5px rgba(0,0,0,0.15)" }}>
                        <div className="card-heading" style={{ borderBottom: "1px solid var(--border)", paddingBottom: 12, marginBottom: 16 }}>
                            <h3 style={{ margin: 0 }}>Bed Occupancy Details</h3>
                            <button 
                                type="button" 
                                style={{ background: "none", border: "none", fontSize: 18, color: "var(--muted)", cursor: "pointer" }}
                                onClick={() => setDetailModal({ isOpen: false, admission: null })}
                            >
                                ✕
                            </button>
                        </div>

                        <div style={{ display: "flex", flexDirection: "column", gap: 14, marginBottom: 24 }}>
                            <div>
                                <small style={{ color: "var(--muted)", display: "block", fontSize: 11 }}>Ward Room / Bed</small>
                                <strong style={{ fontSize: 16 }}>{detailModal.admission.room} • {detailModal.admission.bed}</strong>
                            </div>

                            <div>
                                <small style={{ color: "var(--muted)", display: "block", fontSize: 11 }}>Patient Occupant</small>
                                <strong style={{ fontSize: 16, color: "var(--primary)" }}>{detailModal.admission.patientName}</strong>
                                <span style={{ display: "block", fontSize: 12, color: "var(--muted)", marginTop: 2 }}>
                                    UHID: <code>{detailModal.admission.uhid}</code>
                                </span>
                            </div>

                            <div>
                                <small style={{ color: "var(--muted)", display: "block", fontSize: 11 }}>Admitted Date / Time</small>
                                <strong>{new Date(detailModal.admission.admitDate).toLocaleString()}</strong>
                            </div>

                            <div>
                                <small style={{ color: "var(--muted)", display: "block", fontSize: 11 }}>Attending Doctor</small>
                                <strong>{detailModal.admission.doctor}</strong>
                            </div>
                        </div>

                        <div style={{ display: "flex", gap: 12, justifyContent: "space-between" }}>
                            <button
                                type="button"
                                className="primary-button"
                                style={{ background: "var(--danger)", borderColor: "var(--danger)" }}
                                onClick={() => handleReleaseBed(detailModal.admission.id)}
                            >
                                🔓 Release Bed (Discharge)
                            </button>

                            <div style={{ display: "flex", gap: 8 }}>
                                <button
                                    type="button"
                                    className="secondary-button"
                                    onClick={() => handlePrintBedSlip(detailModal.admission)}
                                >
                                    🖨️ Print Bed Slip
                                </button>
                                <button
                                    type="button"
                                    className="secondary-button"
                                    onClick={() => {
                                        setDetailModal({ isOpen: false, admission: null });
                                        navigate(`/discharge/${detailModal.admission.patientId}`);
                                    }}
                                >
                                    Discharge Summary →
                                </button>
                                <button
                                    type="button"
                                    className="secondary-button"
                                    onClick={() => setDetailModal({ isOpen: false, admission: null })}
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
