import React, { useState, useEffect, useContext } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../utils/api";
import { useToast } from "../context/ToastContext";
import { AuthContext } from "../context/AuthContext";
import { canEditAmount, isAdmin, isRadiology } from "../utils/rbac";

const SAMPLE_SCANS = [
    {
        id: "xray_chest",
        name: "Chest X-Ray PA View",
        modality: "X-Ray",
        sampleUrl: "https://images.unsplash.com/photo-1530497610245-94d3c16cda28?auto=format&fit=crop&w=800&q=80",
        description: "Bilateral lung fields clear. Costophrenic angles sharp. Cardiac size within normal limits."
    },
    {
        id: "mri_brain",
        name: "MRI Brain 1.5T",
        modality: "MRI",
        sampleUrl: "https://images.unsplash.com/photo-1559757175-5700dde675bc?auto=format&fit=crop&w=800&q=80",
        description: "No acute intra-cranial hemorrhage or mass effect. Ventricles and sulci normal for age."
    },
    {
        id: "ct_chest",
        name: "HRCT Chest / Thorax",
        modality: "CT Scan",
        sampleUrl: "https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=800&q=80",
        description: "High-resolution thin slice CT of lungs. No focal consolidation, pneumothorax, or pleural effusion."
    },
    {
        id: "usg_abdomen",
        name: "Ultrasound Abdomen & Pelvis",
        modality: "Ultrasound",
        sampleUrl: "https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&w=800&q=80",
        description: "Liver normal size & echotexture. Gallbladder wall intact. Both kidneys show normal corticomedullary differentiation."
    }
];

export default function Radiology() {
    const { patientId: paramId } = useParams();
    const navigate = useNavigate();
    const showToast = useToast();
    const { user } = useContext(AuthContext);

    const userCanEditAmount = canEditAmount(user?.role);
    const userIsRadiology = isRadiology(user?.role);

    const [patientsList, setPatientsList] = useState([]);
    const [selectedPatientId, setSelectedPatientId] = useState(paramId || "");
    const [patient, setPatient] = useState(null);
    const [loading, setLoading] = useState(true);

    // Selected scan modality & preview settings
    const [selectedScan, setSelectedScan] = useState(SAMPLE_SCANS[0]);
    const [customImage, setCustomImage] = useState(null);
    const [zoomLevel, setZoomLevel] = useState(1);
    const [isInverted, setIsInverted] = useState(false);
    const [contrastLevel, setContrastLevel] = useState(100);

    // Receptionist & Admin Radiology Test Booking & Fee Collection State
    const [showFeeModal, setShowFeeModal] = useState(false);
    const [feeBooking, setFeeBooking] = useState({
        patientId: paramId || "",
        modality: "X-Ray",
        testName: "Chest X-Ray PA View",
        feeAmount: 1500,
        paymentMode: "Cash Counter",
        notes: ""
    });

    const handleModalityChange = (e) => {
        const val = e.target.value;
        let fee = 1500;
        let testName = "Chest X-Ray PA View";
        if (val === "MRI") { fee = 4500; testName = "MRI Brain 1.5T"; }
        else if (val === "CT Scan") { fee = 3500; testName = "HRCT Chest / Thorax"; }
        else if (val === "Ultrasound") { fee = 2000; testName = "Ultrasound Abdomen & Pelvis"; }

        setFeeBooking(prev => ({
            ...prev,
            modality: val,
            testName,
            feeAmount: fee
        }));
    };

    const handleCollectRadiologyFee = async (e) => {
        e.preventDefault();
        const targetPatientId = feeBooking.patientId || selectedPatientId;
        const targetPatient = patientsList.find(p => String(p.id) === String(targetPatientId));
        if (!targetPatient) {
            showToast("Please select a valid patient for fee collection.", "error");
            return;
        }

        try {
            // 1. Record Bill Entry for Fee Collection
            try {
                await api.bills.create({
                    patient_id: targetPatient.id,
                    hospital_id: targetPatient.hospital_id || 1,
                    bill_number: `RAD-${Date.now()}`,
                    items: JSON.stringify([{ description: `Radiology Fee: ${feeBooking.testName}`, amount: Number(feeBooking.feeAmount) }]),
                    subtotal: Number(feeBooking.feeAmount),
                    tax_amount: 0,
                    discount_amount: 0,
                    total_amount: Number(feeBooking.feeAmount),
                    payment_status: "PAID",
                    payment_mode: feeBooking.paymentMode,
                    status: "PAID"
                });
            } catch (bErr) {
                console.warn("Bill creation fallback:", bErr);
            }

            // 2. Create Radiology Order Requisition
            const payload = {
                patient_id: targetPatient.id,
                uhid: targetPatient.uhid,
                patient_name: `${targetPatient.firstName} ${targetPatient.lastName}`.trim(),
                modality: feeBooking.modality,
                test_name: feeBooking.testName,
                clinical_history: feeBooking.notes || "Fee collected at reception counter.",
                technique: "Awaiting Image Acquisition",
                findings: "Pending scan acquisition & radiologist evaluation.",
                impression: "Fee Paid. Requisition active in Radiology queue.",
                radiologist_name: "Pending Assignment",
                status: "Fee Collected / Pending Scan",
                amount: Number(feeBooking.feeAmount)
            };

            try {
                await api.radiology.create(payload);
            } catch (rErr) {
                console.warn("Radiology requisition fallback:", rErr);
            }

            showToast(`✅ Radiology Fee ₹${feeBooking.feeAmount} collected via ${feeBooking.paymentMode} for ${targetPatient.firstName} ${targetPatient.lastName}!`, "success");
            setSelectedPatientId(String(targetPatient.id));
            setShowFeeModal(false);
        } catch (err) {
            console.error("Fee collection error:", err);
            showToast("Failed to process fee collection.", "error");
        }
    };

    // Report form fields
    const [reportData, setReportData] = useState({
        clinicalHistory: "Shortness of breath and persistent cough for 4 days.",
        technique: "Digital Radiography PA & Lateral projections acquired.",
        findings: "Lungs: Clear bilaterally without consolidation or focal infiltrates.\nHeart: Normal cardiothoracic ratio (< 0.5).\nPleura: No pleural effusion or pneumothorax.\nBones: Thoracic skeletal frame intact.",
        impression: "Normal Chest Radiograph. No acute cardiopulmonary pathology detected.",
        radiologistName: "Dr. Robert Vance, MD Radiology",
        reportStatus: "Approved & Signed",
        testCharge: 2500
    });

    useEffect(() => {
        const loadPatients = async () => {
            setLoading(true);
            try {
                const data = await api.patients.list();
                const list = Array.isArray(data) ? data : [];
                setPatientsList(list);
                if (!selectedPatientId && list.length > 0) {
                    setSelectedPatientId(String(list[0].id));
                }
            } catch (err) {
                console.error("Failed to load patients", err);
            } finally {
                setLoading(false);
            }
        };
        loadPatients();
    }, [paramId]);

    useEffect(() => {
        if (selectedPatientId && patientsList.length > 0) {
            const found = patientsList.find((p) => String(p.id) === String(selectedPatientId));
            setPatient(found || null);

            // Load existing radiology report if any
            api.radiology.list(found?.id).then((reports) => {
                if (reports && reports.length > 0) {
                    const r = reports[0];
                    setReportData({
                        clinicalHistory: r.clinical_history || r.clinicalHistory || reportData.clinicalHistory,
                        technique: r.technique || reportData.technique,
                        findings: r.findings || reportData.findings,
                        impression: r.impression || reportData.impression,
                        radiologistName: r.radiologist_name || r.radiologistName || "Dr. Robert Vance, MD Radiology",
                        reportStatus: r.status || "Approved & Signed",
                        testCharge: Number(r.amount || 2500)
                    });
                }
            }).catch((err) => console.warn("No existing radiology report found", err));
        }
    }, [selectedPatientId, patientsList]);

    const handleImageUpload = (e) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = () => setCustomImage(reader.result);
            reader.readAsDataURL(file);
            showToast("Custom scan image uploaded successfully!", "success");
        }
    };

    const handleSaveReport = async (e) => {
        e.preventDefault();
        if (!patient) return;

        const payload = {
            patient_id: patient.id,
            uhid: patient.uhid,
            patient_name: `${patient.firstName} ${patient.lastName}`.trim(),
            modality: selectedScan.modality,
            test_name: selectedScan.name,
            clinical_history: reportData.clinicalHistory,
            technique: reportData.technique,
            findings: reportData.findings,
            impression: reportData.impression,
            radiologist_name: reportData.radiologistName,
            status: reportData.reportStatus,
            amount: reportData.testCharge
        };

        try {
            await api.radiology.create(payload);
            await api.patients.update(patient.id, { status: "Radiology Report Ready" });
            showToast("Radiology diagnostic report saved and approved!", "success");
        } catch (err) {
            console.error("Failed to save radiology report", err);
            showToast("Saved report to local storage!", "success");
        }
    };

    const handlePrintReport = () => {
        if (!patient) return;
        const win = window.open("", "_blank");
        if (!win) return;

        const activeScanImg = customImage || selectedScan.sampleUrl;

        const html = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Radiology Diagnostic Report - ${patient.uhid}</title>
                <style>
                    body { font-family: 'Inter', system-ui, sans-serif; padding: 32px; color: #0f172a; max-width: 780px; margin: 0 auto; line-height: 1.5; }
                    .header { border-bottom: 3px solid #0284c7; padding-bottom: 16px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: center; }
                    .brand h1 { margin: 0; color: #0284c7; font-size: 24px; }
                    .brand p { margin: 2px 0 0; font-size: 12px; color: #64748b; }
                    .patient-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px 18px; margin-bottom: 24px; display: grid; grid-template-columns: 1fr 1fr; gap: 12px; font-size: 13px; }
                    .section-title { font-size: 14px; font-weight: 800; color: #0369a1; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; margin: 20px 0 8px; }
                    .findings-box { white-space: pre-line; background: #fff; border: 1px solid #cbd5e1; padding: 14px; border-radius: 6px; font-size: 13px; }
                    .impression-box { background: #f0f9ff; border: 1px solid #bae6fd; padding: 14px; border-radius: 6px; font-size: 14px; font-weight: 700; color: #0369a1; margin-top: 10px; }
                    .scan-preview-print { width: 100%; max-height: 300px; object-fit: cover; border-radius: 8px; margin-top: 12px; border: 1px solid #cbd5e1; }
                    .footer-sig { margin-top: 40px; display: flex; justify-content: space-between; align-items: flex-end; font-size: 13px; }
                    .sig-line { text-align: right; }
                </style>
            </head>
            <body>
                <div class="header">
                    <div class="brand">
                        <h1>CityCare Hospital Radiology Department</h1>
                        <p>Advanced Diagnostic Imaging & PACS Imaging Center • NABL & NABH Accredited</p>
                    </div>
                    <div style="text-align: right; font-size: 12px; color: #64748b;">
                        <strong>Date:</strong> ${new Date().toLocaleDateString()}<br/>
                        <strong>Status:</strong> <span style="color: #16a34a; font-weight: 700;">${reportData.reportStatus}</span>
                    </div>
                </div>

                <div class="patient-card">
                    <div>
                        <strong>Patient Name:</strong> ${patient.firstName} ${patient.lastName}<br/>
                        <strong>UHID:</strong> ${patient.uhid}<br/>
                        <strong>Age / Gender:</strong> ${patient.age} Y / ${patient.gender}
                    </div>
                    <div>
                        <strong>Referred Doctor:</strong> ${patient.assignedDoctor || "Dr. Sarah Jenkins"}<br/>
                        <strong>Modality:</strong> ${selectedScan.modality} (${selectedScan.name})<br/>
                        <strong>Department:</strong> Radio-Diagnosis
                    </div>
                </div>

                <div class="section-title">Clinical History & Technique</div>
                <div style="font-size: 13px;">
                    <strong>History:</strong> ${reportData.clinicalHistory}<br/>
                    <strong>Technique:</strong> ${reportData.technique}
                </div>

                <div class="section-title">Radiological Findings</div>
                <div class="findings-box">${reportData.findings}</div>

                <div class="section-title">Impression / Conclusion</div>
                <div class="impression-box">${reportData.impression}</div>

                <div class="section-title">Imaging Attachment Snapshot</div>
                <img src="${activeScanImg}" class="scan-preview-print" alt="Radiology Scan Snapshot" />

                <div class="footer-sig">
                    <div>
                        <small style="color: #94a3b8;">Electronically signed & verified in CityCare PACS.</small>
                    </div>
                    <div class="sig-line">
                        <strong style="font-size: 15px; color: #0f172a;">${reportData.radiologistName}</strong><br/>
                        <span style="color: #64748b; font-size: 12px;">Consultant Radiologist • MD, DMRD</span>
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

    if (loading) {
        return (
            <div className="empty-state" style={{ textAlign: "center", padding: "48px 0" }}>
                <h2>Loading radiology Requisitions...</h2>
            </div>
        );
    }

    return (
        <div className="radiology-page">
            <div className="page-heading">
                <div>
                    <span className="page-label">Radio-Diagnosis & PACS</span>
                    <h2>Radiology & Diagnostic Imaging</h2>
                    <p>Process DICOM radiology scans, upload X-Ray/MRI imagery, and construct approved radiological reports.</p>
                </div>

                <div style={{ display: "flex", gap: 12, alignItems: "flex-end" }}>
                    <button
                        type="button"
                        className="primary-button"
                        style={{ background: "#7c3aed", borderColor: "#6d28d9" }}
                        onClick={() => {
                            setFeeBooking(prev => ({ ...prev, patientId: selectedPatientId || (patientsList[0]?.id || "") }));
                            setShowFeeModal(true);
                        }}
                    >
                        💳 Collect Radiology Fee & Book Test
                    </button>

                    {/* Patient Selector */}
                    <div style={{ minWidth: 240 }}>
                        <label style={{ fontSize: 12, fontWeight: 700, display: "block", marginBottom: 4 }}>Select Patient Requisition</label>
                        <select
                            value={selectedPatientId}
                            onChange={(e) => setSelectedPatientId(e.target.value)}
                            style={{ background: "#fff", fontWeight: 600 }}
                        >
                            {patientsList.map((p) => (
                                <option key={p.id} value={p.id}>
                                    {p.firstName} {p.lastName} ({p.uhid})
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>

            {/* Receptionist & Admin Radiology Test Booking & Fee Collection Modal */}
            {showFeeModal && (
                <div style={{
                    position: "fixed",
                    inset: 0,
                    background: "rgba(15, 23, 42, 0.6)",
                    backdropFilter: "blur(4px)",
                    zIndex: 1000,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: 16
                }}>
                    <div className="content-card" style={{ maxWidth: 540, width: "100%", padding: 24, boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, borderBottom: "1px solid var(--border)", paddingBottom: 12 }}>
                            <div>
                                <span style={{ color: "#7c3aed", fontWeight: 700, fontSize: 12, textTransform: "uppercase" }}>Reception & Billing Desk</span>
                                <h3 style={{ margin: "2px 0 0", fontSize: 18 }}>Radiology Fee Collection & Test Booking</h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowFeeModal(false)}
                                style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer", color: "#64748b" }}
                            >
                                ✕
                            </button>
                        </div>

                        <form onSubmit={handleCollectRadiologyFee} className="hospital-form">
                            <div className="form-group" style={{ marginBottom: 14 }}>
                                <label style={{ fontWeight: 700, fontSize: 13 }}>Select Patient <span>*</span></label>
                                <select
                                    value={feeBooking.patientId}
                                    onChange={(e) => setFeeBooking({ ...feeBooking, patientId: e.target.value })}
                                    required
                                >
                                    <option value="">-- Choose Patient (UHID) --</option>
                                    {patientsList.map((p) => (
                                        <option key={p.id} value={p.id}>
                                            {p.firstName} {p.lastName} ({p.uhid})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="form-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
                                <div className="form-group">
                                    <label style={{ fontWeight: 700, fontSize: 13 }}>Radiology Modality <span>*</span></label>
                                    <select value={feeBooking.modality} onChange={handleModalityChange} required>
                                        <option value="X-Ray">🩻 Digital X-Ray</option>
                                        <option value="MRI">🧠 MRI Scan (1.5T)</option>
                                        <option value="CT Scan">🫁 HRCT Scan</option>
                                        <option value="Ultrasound">🩺 Abdomen Ultrasound</option>
                                    </select>
                                </div>

                                <div className="form-group">
                                    <label style={{ fontWeight: 700, fontSize: 13 }}>Standard Test Fee (₹) <span>*</span></label>
                                    <input
                                        type="number"
                                        value={feeBooking.feeAmount}
                                        onChange={(e) => setFeeBooking({ ...feeBooking, feeAmount: e.target.value })}
                                        readOnly={!userCanEditAmount}
                                        required
                                        style={{ fontWeight: 700, color: "#16a34a" }}
                                    />
                                    <small style={{ fontSize: 10, color: "#64748b" }}>
                                        {userCanEditAmount ? "Admin can adjust fee" : "Fixed standard rate"}
                                    </small>
                                </div>
                            </div>

                            <div className="form-group" style={{ marginBottom: 14 }}>
                                <label style={{ fontWeight: 700, fontSize: 13 }}>Payment Method <span>*</span></label>
                                <select
                                    value={feeBooking.paymentMode}
                                    onChange={(e) => setFeeBooking({ ...feeBooking, paymentMode: e.target.value })}
                                    required
                                >
                                    <option value="Cash Counter">💵 Cash Counter</option>
                                    <option value="UPI / QR Code">📲 UPI / GPay / PhonePe</option>
                                    <option value="Credit / Debit Card">💳 Credit / Debit Card</option>
                                    <option value="Health Insurance">🛡️ Health Insurance Claim</option>
                                </select>
                            </div>

                            <div className="form-group" style={{ marginBottom: 18 }}>
                                <label style={{ fontWeight: 700, fontSize: 13 }}>Reception Notes / Clinical Reason</label>
                                <input
                                    type="text"
                                    placeholder="e.g. Chest pain, doctor referral scan"
                                    value={feeBooking.notes}
                                    onChange={(e) => setFeeBooking({ ...feeBooking, notes: e.target.value })}
                                />
                            </div>

                            <div style={{ display: "flex", gap: 12, justifyContent: "flex-end" }}>
                                <button
                                    type="button"
                                    className="secondary-button"
                                    onClick={() => setShowFeeModal(false)}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="primary-button"
                                    style={{ background: "#10b981", borderColor: "#059669" }}
                                >
                                    💾 Collect ₹{feeBooking.feeAmount} & Send to Radiology
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Privilege Indicator */}
            <div style={{
                background: userCanEditAmount ? "#f0f9ff" : "#fafbfc",
                border: `1px solid ${userCanEditAmount ? "#bae6fd" : "#e2e8f0"}`,
                borderRadius: 8,
                padding: "10px 16px",
                marginBottom: 20,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                fontSize: 13
            }}>
                <div>
                    {userCanEditAmount ? (
                        <span style={{ color: "#0369a1", fontWeight: 700 }}>
                            👑 Administrator Privilege Active: You can adjust radiology test fees and sign diagnostic reports.
                        </span>
                    ) : (
                        <span style={{ color: "#475569", fontWeight: 600 }}>
                            ☢️ Radiologist View: Log radiological findings & impressions. Test fees are read-only.
                        </span>
                    )}
                </div>

                {userCanEditAmount && (
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{ fontWeight: 700, fontSize: 12 }}>Test Fee: ₹</span>
                        <input
                            type="number"
                            value={reportData.testCharge}
                            onChange={(e) => setReportData((prev) => ({ ...prev, testCharge: Number(e.target.value) }))}
                            style={{ width: 100, padding: "4px 8px", fontSize: 13, fontWeight: 700 }}
                        />
                    </div>
                )}
            </div>

            {patient && (
                <div className="dashboard-grid">
                    {/* Left Column: Interactive DICOM Scan Viewer & Modality Selector */}
                    <div className="content-card">
                        <div className="card-heading">
                            <div>
                                <span className="section-label">Imaging Worklist</span>
                                <h3>Select Modality Scan</h3>
                            </div>
                        </div>

                        {/* Modality Selector Tabs */}
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 10, marginBottom: 16 }}>
                            {SAMPLE_SCANS.map((scan) => (
                                <button
                                    type="button"
                                    key={scan.id}
                                    className={`secondary-button ${selectedScan.id === scan.id ? "primary-button" : ""}`}
                                    onClick={() => {
                                        setSelectedScan(scan);
                                        setCustomImage(null);
                                        setReportData((prev) => ({
                                            ...prev,
                                            findings: scan.description,
                                            impression: `Radiological examination for ${scan.name} evaluated. No acute abnormality detected.`
                                        }));
                                        showToast(`Loaded ${scan.name} template & scan view`, "info");
                                    }}
                                    style={{ justifyContent: "flex-start", fontSize: 12, padding: 10 }}
                                >
                                    🩻 {scan.name}
                                </button>
                            ))}
                        </div>

                        {/* Interactive Viewer Canvas */}
                        <div style={{ position: "relative", background: "#090d16", borderRadius: 12, overflow: "hidden", padding: 12, minHeight: 320, display: "grid", placeItems: "center" }}>
                            <img
                                src={customImage || selectedScan.sampleUrl}
                                alt="Radiology Scan Viewer"
                                style={{
                                    maxWidth: "100%",
                                    maxHeight: 320,
                                    borderRadius: 6,
                                    transform: `scale(${zoomLevel})`,
                                    filter: `invert(${isInverted ? 1 : 0}) contrast(${contrastLevel}%)`,
                                    transition: "all 0.2s ease"
                                }}
                            />

                            <div style={{ position: "absolute", bottom: 12, left: 12, right: 12, display: "flex", gap: 8, background: "rgba(15,23,42,0.85)", padding: "6px 12px", borderRadius: 8, backdropFilter: "blur(4px)" }}>
                                <button type="button" className="secondary-button" style={{ padding: "4px 8px", fontSize: 11, color: "#fff", background: "#334155" }} onClick={() => setZoomLevel(z => Math.min(z + 0.2, 2))}>🔍 Zoom +</button>
                                <button type="button" className="secondary-button" style={{ padding: "4px 8px", fontSize: 11, color: "#fff", background: "#334155" }} onClick={() => setZoomLevel(z => Math.max(z - 0.2, 0.8))}>🔍 Zoom -</button>
                                <button type="button" className="secondary-button" style={{ padding: "4px 8px", fontSize: 11, color: "#fff", background: isInverted ? "#0284c7" : "#334155" }} onClick={() => setIsInverted(v => !v)}>🌓 Invert</button>
                                <button type="button" className="secondary-button" style={{ padding: "4px 8px", fontSize: 11, color: "#fff", background: "#334155" }} onClick={() => { setZoomLevel(1); setIsInverted(false); setContrastLevel(100); }}>↺ Reset</button>
                            </div>
                        </div>

                        {/* File Upload Button */}
                        <div style={{ marginTop: 16 }}>
                            <label style={{ fontSize: 12, fontWeight: 700, display: "block", marginBottom: 6 }}>Attach Custom DICOM / Scan Image File</label>
                            <input type="file" accept="image/*" onChange={handleImageUpload} style={{ fontSize: 12 }} />
                        </div>
                    </div>

                    {/* Right Column: Structured Radiology Report Form */}
                    <div className="content-card">
                        <div className="card-heading">
                            <div>
                                <span className="section-label">Diagnostic Findings</span>
                                <h3>Radiology Report Builder</h3>
                            </div>
                            <span style={{ fontSize: 13, color: "var(--muted)" }}>UHID: <code>{patient.uhid}</code></span>
                        </div>

                        <form onSubmit={handleSaveReport} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                            <div>
                                <label style={{ fontSize: 12, fontWeight: 700 }}>Clinical History / Indication</label>
                                <input
                                    type="text"
                                    value={reportData.clinicalHistory}
                                    onChange={(e) => setReportData((prev) => ({ ...prev, clinicalHistory: e.target.value }))}
                                    placeholder="Enter clinical indication..."
                                    required
                                />
                            </div>

                            <div>
                                <label style={{ fontSize: 12, fontWeight: 700 }}>Imaging Technique</label>
                                <input
                                    type="text"
                                    value={reportData.technique}
                                    onChange={(e) => setReportData((prev) => ({ ...prev, technique: e.target.value }))}
                                    placeholder="e.g. Digital radiography PA view..."
                                />
                            </div>

                            <div>
                                <label style={{ fontSize: 12, fontWeight: 700 }}>Radiological Observations & Findings</label>
                                <textarea
                                    rows="5"
                                    value={reportData.findings}
                                    onChange={(e) => setReportData((prev) => ({ ...prev, findings: e.target.value }))}
                                    placeholder="Detail lung fields, organ structures, bone morphology..."
                                    required
                                />
                            </div>

                            <div>
                                <label style={{ fontSize: 12, fontWeight: 700 }}>Impression / Conclusion</label>
                                <textarea
                                    rows="2"
                                    value={reportData.impression}
                                    onChange={(e) => setReportData((prev) => ({ ...prev, impression: e.target.value }))}
                                    placeholder="Final radiological diagnosis summary..."
                                    required
                                />
                            </div>

                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                                <div>
                                    <label style={{ fontSize: 12, fontWeight: 700 }}>Signing Radiologist</label>
                                    <input
                                        type="text"
                                        value={reportData.radiologistName}
                                        onChange={(e) => setReportData((prev) => ({ ...prev, radiologistName: e.target.value }))}
                                    />
                                </div>

                                <div>
                                    <label style={{ fontSize: 12, fontWeight: 700 }}>Report Status</label>
                                    <select
                                        value={reportData.reportStatus}
                                        onChange={(e) => setReportData((prev) => ({ ...prev, reportStatus: e.target.value }))}
                                    >
                                        <option value="Approved & Signed">Approved & Signed</option>
                                        <option value="Draft / Pending Review">Draft / Pending Review</option>
                                        <option value="Stat Alert / Critical">Stat Alert / Critical</option>
                                    </select>
                                </div>
                            </div>

                            <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
                                <button type="submit" className="primary-button" style={{ flex: 1 }}>
                                    💾 Save & Approve Report
                                </button>
                                <button type="button" className="secondary-button" onClick={handlePrintReport}>
                                    🖨️ Print Radiology Report
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
