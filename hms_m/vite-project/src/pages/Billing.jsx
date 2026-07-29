import React, { useState, useEffect, useContext } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../utils/api";
import { useToast } from "../context/ToastContext";
import { AuthContext } from "../context/AuthContext";
import { canEditAmount } from "../utils/rbac";

export default function Billing() {
    const { patientId: paramId } = useParams();
    const navigate = useNavigate();
    const showToast = useToast();
    const { user } = useContext(AuthContext);

    const userCanEditAmount = canEditAmount(user?.role);

    const [selectedPatientId, setSelectedPatientId] = useState(paramId || "");
    const [patient, setPatient] = useState(null);
    const [paymentMethod, setPaymentMethod] = useState("UPI / QR");
    const [paymentStatus, setPaymentStatus] = useState("Paid");
    const [discountPercent, setDiscountPercent] = useState(0);
    const [taxPercent, setTaxPercent] = useState(0);
    const [patientsList, setPatientsList] = useState([]);
    const [admissionsList, setAdmissionsList] = useState([]);
    const [loading, setLoading] = useState(true);

    // State for Administrator custom amount overrides
    const [customAmounts, setCustomAmounts] = useState({});
    const [editingItemIndex, setEditingItemIndex] = useState(null);
    const [tempAmountInput, setTempAmountInput] = useState("");

    useEffect(() => {
        const loadPatients = async () => {
            setLoading(true);
            try {
                const patientData = await api.patients.list();
                setPatientsList(patientData);
                if (!selectedPatientId && Array.isArray(patientData) && patientData.length > 0) {
                    setSelectedPatientId(String(patientData[0].id));
                }
            } catch (error) {
                console.error("Failed to load patients", error);
            } finally {
                setLoading(false);
            }
        };

        const loadAdmissions = async () => {
            try {
                const adms = await api.admissions.list();
                setAdmissionsList(adms || []);
            } catch (err) {
                console.warn("Could not load admissions in Billing", err);
            }
        };

        loadPatients();
        loadAdmissions();
    }, [selectedPatientId, paramId]);

    useEffect(() => {
        if (selectedPatientId && patientsList.length > 0) {
            const found = patientsList.find((p) => String(p.id) === String(selectedPatientId));
            setPatient(found || null);
            setCustomAmounts({}); // reset custom overrides on patient switch
        }
    }, [selectedPatientId, patientsList]);

    if (loading) {
        return (
            <div className="empty-state" style={{ textAlign: "center", padding: "48px 0" }}>
                <h2>Loading patients...</h2>
            </div>
        );
    }
    if (patientsList.length === 0) {
        return (
            <div className="empty-state" style={{ textAlign: "center", padding: "48px 0" }}>
                <h2>No Patients Registered</h2>
                <button type="button" className="primary-button" onClick={() => navigate("/patient-registration")}>
                    + Register Patient
                </button>
            </div>
        );
    }

    // Find admission record for selected patient
    const patientAdmission = admissionsList.find(adm => String(adm.patient_id || adm.patientId) === String(patient?.id));
    const roomChargePerDay = Number(patientAdmission?.room_charge || patientAdmission?.roomCharge || 1500);

    const baseServices = patient?.selectedServices || [
        { name: "OP Consultation Fee", category: "Consultation", amount: Number(patient?.consultationFee || 500) }
    ];

    const rawServices = patientAdmission
        ? [
            ...baseServices,
            {
                name: `Inpatient Bed Charge (${patientAdmission.bed_number || patientAdmission.bedNumber || 'Bed'}, ${patientAdmission.ward_name || 'Ward'})`,
                category: "Inpatient Facility",
                amount: roomChargePerDay
            }
          ]
        : baseServices;

    // Apply Administrator custom amount overrides if present
    const services = rawServices.map((srv, idx) => ({
        ...srv,
        amount: customAmounts[idx] !== undefined ? customAmounts[idx] : Number(srv.amount || 0)
    }));

    const subtotal = services.reduce((total, s) => total + Number(s.amount || 0), 0);
    const discountAmount = Math.round((subtotal * discountPercent) / 100);
    const taxAmount = Math.round(((subtotal - discountAmount) * taxPercent) / 100);
    const grandTotal = subtotal - discountAmount + taxAmount;

    const handleSaveAmountEdit = (idx) => {
        const val = Number(tempAmountInput);
        if (isNaN(val) || val < 0) {
            showToast("Please enter a valid non-negative amount.", "error");
            return;
        }
        setCustomAmounts((prev) => ({ ...prev, [idx]: val }));
        setEditingItemIndex(null);
        showToast("Amount updated successfully by Administrator!", "success");
    };

    const handleSavePayment = async () => {
        if (!patient) return;

        const billPayload = {
            hospital_id: 1,
            patient_id: patient.id,
            uhid: patient.uhid,
            patient_name: `${patient.firstName} ${patient.lastName}`.trim(),
            consultation_fee: Number(patient.consultationFee || 500),
            items: JSON.stringify(services),
            subtotal: subtotal,
            discount_percent: discountPercent,
            discount_amount: discountAmount,
            tax_percent: taxPercent,
            tax_amount: taxAmount,
            grand_total: grandTotal,
            total_amount: grandTotal,
            payment_mode: paymentMethod,
            payment_status: paymentStatus,
            status: paymentStatus === "Paid" ? "ACTIVE" : "PENDING",
        };

        try {
            await api.bills.create(billPayload);
            await api.patients.update(patient.id, {
                status: paymentStatus === "Paid" ? "Payment Completed" : "Payment Pending",
            });
            showToast("Payment invoice saved to backend!", "success");
        } catch (error) {
            console.error("Failed to create bill", error);
            showToast(error?.message || "Unable to save payment invoice.", "error");
        }
    };

    const handlePrintInvoice = () => {
        if (!patient) return;
        const win = window.open("", "_blank");
        if (!win) return;

        const html = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>GST Tax Invoice - ${patient.uhid}</title>
                <style>
                    body { font-family: 'Inter', system-ui, sans-serif; padding: 32px; color: #1e293b; max-width: 700px; margin: 0 auto; }
                    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #e2e8f0; padding-bottom: 20px; margin-bottom: 24px; }
                    .brand h1 { margin: 0; color: #176bde; font-size: 24px; }
                    .invoice-meta { text-align: right; font-size: 13px; color: #64748b; }
                    .patient-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin-bottom: 24px; display: grid; grid-template-columns: 1fr 1fr; gap: 12px; font-size: 13px; }
                    table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
                    th, td { padding: 12px; text-align: left; border-bottom: 1px solid #e2e8f0; font-size: 13px; }
                    th { background: #f1f5f9; font-weight: 700; color: #475569; }
                    .totals { width: 260px; margin-left: auto; font-size: 13px; }
                    .totals-row { display: flex; justify-content: space-between; padding: 6px 0; }
                    .grand-total { border-top: 2px solid #1e293b; font-size: 16px; font-weight: 800; color: #176bde; padding-top: 10px; margin-top: 6px; }
                    .footer { margin-top: 40px; text-align: center; font-size: 11px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 16px; }
                </style>
            </head>
            <body>
                <div class="header">
                    <div class="brand">
                        <h1>CityCare Hospital</h1>
                        <p style="margin: 4px 0 0; font-size: 12px; color: #64748b;">Healthcare Excellence Center • GSTIN: 07AAAAA0000A1Z5</p>
                    </div>
                    <div class="invoice-meta">
                        <h2 style="margin: 0 0 4px; color: #1e293b;">TAX INVOICE</h2>
                        <div>Date: ${new Date().toLocaleDateString()}</div>
                        <div>Status: <strong>${paymentStatus}</strong></div>
                    </div>
                </div>

                <div class="patient-box">
                    <div>
                        <strong>Patient Name:</strong> ${patient.firstName} ${patient.lastName}<br/>
                        <strong>UHID:</strong> ${patient.uhid}<br/>
                        <strong>Age / Gender:</strong> ${patient.age} Y / ${patient.gender}
                    </div>
                    <div>
                        <strong>Attending Doctor:</strong> ${patient.assignedDoctor || patient.doctor}<br/>
                        <strong>Department:</strong> ${patient.department}<br/>
                        <strong>Payment Mode:</strong> ${paymentMethod}
                    </div>
                </div>

                <table>
                    <thead>
                        <tr>
                            <th>#</th>
                            <th>Service Description</th>
                            <th>Category</th>
                            <th style="text-align: right">Amount (₹)</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${services.map((item, i) => `
                            <tr>
                                <td>${i + 1}</td>
                                <td>${item.name || item.serviceName || item.description}</td>
                                <td>${item.department || item.category || 'Consultation'}</td>
                                <td style="text-align: right">₹${Number(item.amount).toLocaleString()}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>

                <div class="totals">
                    <div class="totals-row"><span>Subtotal:</span> <span>₹${subtotal.toLocaleString()}</span></div>
                    ${discountAmount > 0 ? `<div class="totals-row"><span>Discount (${discountPercent}%):</span> <span>-₹${discountAmount.toLocaleString()}</span></div>` : ''}
                    ${taxAmount > 0 ? `<div class="totals-row"><span>Tax (${taxPercent}%):</span> <span>+₹${taxAmount.toLocaleString()}</span></div>` : ''}
                    <div class="totals-row grand-total"><span>Grand Total:</span> <span>₹${grandTotal.toLocaleString()}</span></div>
                </div>

                <div class="footer">
                    This is a computer-generated tax invoice. Thank you for choosing CityCare Hospital!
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
        <div className="billing-page">
            <div className="page-heading">
                <div>
                    <span className="page-label">Financial Management</span>
                    <h2>Billing & Tax Invoice</h2>
                    <p>Review itemized clinical fees, apply discount/tax, and record payment.</p>
                </div>

                {/* Patient selection dropdown */}
                <div style={{ minWidth: 260 }}>
                    <label style={{ fontSize: 12, fontWeight: 700, display: "block", marginBottom: 4 }}>Select Patient</label>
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

            {/* Privilege Banner */}
            <div style={{
                background: userCanEditAmount ? "#f0f9ff" : "#f8fafc",
                border: `1px solid ${userCanEditAmount ? "#bae6fd" : "#e2e8f0"}`,
                borderRadius: 8,
                padding: "10px 16px",
                marginBottom: 20,
                display: "flex",
                justify: "space-between",
                alignItems: "center",
                fontSize: 13
            }}>
                <div>
                    {userCanEditAmount ? (
                        <span style={{ color: "#0369a1", fontWeight: 700 }}>
                            👑 Administrator Privilege Active: You have exclusive permissions to edit financial item amounts, rates, discounts, and taxes.
                        </span>
                    ) : (
                        <span style={{ color: "#64748b", fontWeight: 600 }}>
                            🔒 Restricted Access: Financial amounts and fees are read-only for your role ({user?.role || "Staff"}). Only Administrators can edit bill amounts.
                        </span>
                    )}
                </div>
            </div>

            {patient && (
                <div className="dashboard-grid">
                    {/* Itemized Invoice breakdown */}
                    <div className="content-card">
                        <div className="card-heading">
                            <div>
                                <span className="section-label">Itemized Breakdown</span>
                                <h3>Patient Charges</h3>
                            </div>
                            <span style={{ fontSize: 13, color: "var(--muted)" }}>UHID: <code>{patient.uhid}</code></span>
                        </div>

                        <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 20 }}>
                            {services.map((item, idx) => (
                                <div key={idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: 14, border: "1px solid var(--border)", borderRadius: 10, background: "#fafbfc" }}>
                                    <div>
                                        <strong>{item.name || item.serviceName || item.description}</strong>
                                        <small style={{ display: "block", color: "var(--muted)", fontSize: 11 }}>{item.department || item.category || "Hospital Charge"}</small>
                                    </div>

                                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                        {editingItemIndex === idx ? (
                                            <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                                                <input
                                                    type="number"
                                                    value={tempAmountInput}
                                                    onChange={(e) => setTempAmountInput(e.target.value)}
                                                    style={{ width: 100, padding: "4px 8px", fontSize: 14, fontWeight: 700 }}
                                                    autoFocus
                                                />
                                                <button
                                                    type="button"
                                                    className="primary-button"
                                                    style={{ padding: "4px 8px", fontSize: 11 }}
                                                    onClick={() => handleSaveAmountEdit(idx)}
                                                >
                                                    Save
                                                </button>
                                                <button
                                                    type="button"
                                                    className="secondary-button"
                                                    style={{ padding: "4px 8px", fontSize: 11 }}
                                                    onClick={() => setEditingItemIndex(null)}
                                                >
                                                    Cancel
                                                </button>
                                            </div>
                                        ) : (
                                            <>
                                                <strong style={{ fontSize: 16, color: "var(--text)" }}>₹{Number(item.amount).toLocaleString()}</strong>
                                                {userCanEditAmount && (
                                                    <button
                                                        type="button"
                                                        className="secondary-button"
                                                        style={{ padding: "4px 8px", fontSize: 11, background: "#fef3c7", color: "#92400e", borderColor: "#fde68a" }}
                                                        onClick={() => {
                                                            setEditingItemIndex(idx);
                                                            setTempAmountInput(String(item.amount));
                                                        }}
                                                        title="Administrator Edit Amount"
                                                    >
                                                        ✏️ Edit Amount
                                                    </button>
                                                )}
                                            </>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Adjustments */}
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, paddingTop: 16, borderTop: "1px dashed var(--border)" }}>
                            <div>
                                <label style={{ fontSize: 12, fontWeight: 600, display: "flex", justifyContent: "space-between" }}>
                                    <span>Discount (%)</span>
                                    {!userCanEditAmount && <span style={{ color: "#94a3b8", fontSize: 11 }}>🔒 Admin Only</span>}
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    max="50"
                                    value={discountPercent}
                                    onChange={(e) => setDiscountPercent(Number(e.target.value))}
                                    disabled={!userCanEditAmount}
                                    style={{ background: !userCanEditAmount ? "#f1f5f9" : undefined }}
                                />
                            </div>
                            <div>
                                <label style={{ fontSize: 12, fontWeight: 600, display: "flex", justifyContent: "space-between" }}>
                                    <span>Tax / GST (%)</span>
                                    {!userCanEditAmount && <span style={{ color: "#94a3b8", fontSize: 11 }}>🔒 Admin Only</span>}
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    max="28"
                                    value={taxPercent}
                                    onChange={(e) => setTaxPercent(Number(e.target.value))}
                                    disabled={!userCanEditAmount}
                                    style={{ background: !userCanEditAmount ? "#f1f5f9" : undefined }}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Payment Summary */}
                    <div className="content-card">
                        <div className="card-heading">
                            <div>
                                <span className="section-label">Settlement</span>
                                <h3>Payment Options</h3>
                            </div>
                        </div>

                        <div style={{ background: "#f8fafc", padding: 16, borderRadius: 12, marginBottom: 20 }}>
                            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6, fontSize: 13 }}>
                                <span>Subtotal</span>
                                <span>₹{subtotal.toLocaleString()}</span>
                            </div>
                            {discountAmount > 0 && (
                                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6, fontSize: 13, color: "var(--success)" }}>
                                    <span>Discount ({discountPercent}%)</span>
                                    <span>-₹{discountAmount.toLocaleString()}</span>
                                </div>
                            )}
                            {taxAmount > 0 && (
                                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6, fontSize: 13, color: "var(--muted)" }}>
                                    <span>Tax ({taxPercent}%)</span>
                                    <span>+₹{taxAmount.toLocaleString()}</span>
                                </div>
                            )}
                            <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 10, borderTop: "2px solid var(--border)", fontSize: 20, fontWeight: 800, color: "var(--primary)" }}>
                                <span>Grand Total</span>
                                <span>₹{grandTotal.toLocaleString()}</span>
                            </div>
                        </div>

                        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                            <div>
                                <label style={{ fontSize: 12, fontWeight: 700, display: "block", marginBottom: 4 }}>Payment Mode</label>
                                <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                                    <option value="UPI / QR">UPI / QR Code (GPay, PhonePe, Paytm)</option>
                                    <option value="Cash">Cash Counter</option>
                                    <option value="Credit/Debit Card">Credit / Debit Card</option>
                                    <option value="Insurance Claim">Health Insurance Claim</option>
                                </select>
                            </div>

                            <div>
                                <label style={{ fontSize: 12, fontWeight: 700, display: "block", marginBottom: 4 }}>Payment Status</label>
                                <select value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)}>
                                    <option value="Paid">Paid / Settled</option>
                                    <option value="Partial">Partial Payment</option>
                                    <option value="Pending">Pending Collection</option>
                                </select>
                            </div>

                            <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
                                <button type="button" className="primary-button" style={{ flex: 1 }} onClick={handleSavePayment}>
                                    Save Payment
                                </button>
                                <button type="button" className="secondary-button" onClick={handlePrintInvoice}>
                                    🖨️ Print Invoice
                                </button>
                            </div>

                            <button
                                type="button"
                                className="secondary-button"
                                style={{ marginTop: 6 }}
                                onClick={() => navigate(`/discharge/${patient.id}`)}
                            >
                                Proceed to Discharge Summary →
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}