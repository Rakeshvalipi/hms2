import React, { useState, useEffect } from "react";
import { getPatients, getBills, getConsultations, getStaff } from "../utils/Storage";

export default function Reports() {
    const [patients, setPatients] = useState([]);
    const [bills, setBills] = useState([]);
    const [consultations, setConsultations] = useState([]);
    const [staff, setStaff] = useState([]);

    useEffect(() => {
        setPatients(getPatients());
        setBills(getBills());
        setConsultations(getConsultations());
        setStaff(getStaff());
    }, []);

    // Revenue statistics
    const totalRevenue = bills.reduce((acc, b) => acc + (Number(b.grandTotal) || 0), 0);
    const paidRevenue = bills
        .filter((b) => b.paymentStatus === "Paid")
        .reduce((acc, b) => acc + (Number(b.grandTotal) || 0), 0);
    const pendingRevenue = totalRevenue - paidRevenue;

    // Patient breakdown
    const opPatientsCount = patients.filter((p) => p.patientType === "Regular" || p.patientType === "OP").length;
    const emergencyCount = patients.filter((p) => p.patientType === "Emergency").length;
    const dischargedCount = patients.filter((p) => p.status === "Discharged").length;

    // Department breakdown
    const deptMap = {};
    patients.forEach((p) => {
        const d = p.department || "General";
        deptMap[d] = (deptMap[d] || 0) + 1;
    });

    // Payment mode distribution
    const paymentModeMap = {};
    bills.forEach((b) => {
        const mode = b.paymentMode || "Cash";
        paymentModeMap[mode] = (paymentModeMap[mode] || 0) + (Number(b.grandTotal) || 0);
    });

    return (
        <div className="reports-page">
            <div className="page-heading">
                <div>
                    <span className="page-label">Operational Intelligence</span>
                    <h2>Reports & Analytics</h2>
                    <p>Real-time performance analytics, revenue statistics, patient demographics, and department metrics.</p>
                </div>
                <button type="button" className="secondary-button" onClick={() => window.print()}>
                    🖨️ Export PDF / Print Report
                </button>
            </div>

            {/* Key Analytics Banner */}
            <section className="stats-grid" style={{ marginBottom: 24 }}>
                <article className="stat-card">
                    <div className="stat-icon stat-icon-green">₹</div>
                    <div>
                        <span>Total Revenue</span>
                        <strong>₹{totalRevenue.toLocaleString()}</strong>
                        <small>Paid: ₹{paidRevenue.toLocaleString()}</small>
                    </div>
                </article>

                <article className="stat-card">
                    <div className="stat-icon stat-icon-blue">P</div>
                    <div>
                        <span>Total Registrations</span>
                        <strong>{patients.length}</strong>
                        <small>OP: {opPatientsCount} | ER: {emergencyCount}</small>
                    </div>
                </article>

                <article className="stat-card">
                    <div className="stat-icon stat-icon-purple">C</div>
                    <div>
                        <span>Completed Consultations</span>
                        <strong>{consultations.length}</strong>
                        <small>Diagnosed & Treated</small>
                    </div>
                </article>

                <article className="stat-card">
                    <div className="stat-icon stat-icon-red">⏳</div>
                    <div>
                        <span>Outstanding Payments</span>
                        <strong>₹{pendingRevenue.toLocaleString()}</strong>
                        <small>Pending collection</small>
                    </div>
                </article>
            </section>

            <div className="dashboard-grid">
                {/* Department Distribution */}
                <div className="content-card">
                    <div className="card-heading">
                        <div>
                            <span className="section-label">Demographics</span>
                            <h3>Department Breakdown</h3>
                        </div>
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                        {Object.entries(deptMap).map(([dept, count]) => {
                            const percent = Math.round((count / (patients.length || 1)) * 100);
                            return (
                                <div key={dept}>
                                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4, fontSize: 13 }}>
                                        <strong>{dept}</strong>
                                        <span>{count} Patients ({percent}%)</span>
                                    </div>
                                    <div style={{ height: 8, background: "var(--border)", borderRadius: 4, overflow: "hidden" }}>
                                        <div style={{ width: `${percent}%`, height: "100%", background: "var(--primary)" }} />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Revenue Source */}
                <div className="content-card">
                    <div className="card-heading">
                        <div>
                            <span className="section-label">Finance</span>
                            <h3>Revenue by Payment Mode</h3>
                        </div>
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                        {Object.keys(paymentModeMap).length > 0 ? (
                            Object.entries(paymentModeMap).map(([mode, amt]) => (
                                <div key={mode} style={{ display: "flex", justifyContent: "space-between", padding: "12px 16px", border: "1px solid var(--border)", borderRadius: 10 }}>
                                    <div>
                                        <strong>{mode}</strong>
                                        <small style={{ display: "block", color: "var(--muted)" }}>Transaction Channel</small>
                                    </div>
                                    <span style={{ fontSize: 16, fontWeight: 700, color: "var(--success)" }}>₹{amt.toLocaleString()}</span>
                                </div>
                            ))
                        ) : (
                            <p style={{ color: "var(--muted)", fontStyle: "italic" }}>No revenue collections logged yet.</p>
                        )}
                    </div>
                </div>
            </div>

            {/* Doctors Performance Table */}
            <div className="content-card" style={{ marginTop: 24 }}>
                <div className="card-heading">
                    <div>
                        <span className="section-label">Clinical Productivity</span>
                        <h3>Doctor Performance & Consultation Volume</h3>
                    </div>
                </div>

                <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                        <thead>
                            <tr style={{ borderBottom: "2px solid var(--border)", padding: "12px 0" }}>
                                <th style={{ padding: 12 }}>Doctor Name</th>
                                <th style={{ padding: 12 }}>Department</th>
                                <th style={{ padding: 12 }}>Specialization</th>
                                <th style={{ padding: 12 }}>Fee Rate</th>
                                <th style={{ padding: 12 }}>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {staff.filter((s) => s.profession === "Doctor").map((doc) => (
                                <tr key={doc.id} style={{ borderBottom: "1px solid var(--border)" }}>
                                    <td style={{ padding: 12, fontWeight: 600 }}>{doc.name}</td>
                                    <td style={{ padding: 12 }}>{doc.department}</td>
                                    <td style={{ padding: 12, color: "var(--muted)" }}>{doc.specialization}</td>
                                    <td style={{ padding: 12, fontWeight: 700 }}>₹{doc.consultationFee || 500}</td>
                                    <td style={{ padding: 12 }}>
                                        <span style={{ padding: "4px 10px", borderRadius: 12, background: "var(--success-light)", color: "var(--success)", fontSize: 11, fontWeight: 700 }}>
                                            {doc.status || "Active"}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
