import React, { useState, useEffect } from "react";
import { api } from "../utils/api";

const isWithinTimeRange = (dateStr, range) => {
    if (range === "all" || !range) return true;
    if (!dateStr) return true;

    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return true;

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    if (range === "today") {
        return date >= startOfToday;
    }
    if (range === "week") {
        const oneWeekAgo = new Date(startOfToday);
        oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
        return date >= oneWeekAgo;
    }
    if (range === "month") {
        const oneMonthAgo = new Date(startOfToday);
        oneMonthAgo.setDate(oneMonthAgo.getDate() - 30);
        return date >= oneMonthAgo;
    }
    return true;
};

export default function Reports() {
    const [patients, setPatients] = useState([]);
    const [bills, setBills] = useState([]);
    const [consultations, setConsultations] = useState([]);
    const [staff, setStaff] = useState([]);
    const [loading, setLoading] = useState(true);
    const [timeRange, setTimeRange] = useState("all"); // 'all' | 'month' | 'week' | 'today'

    const fetchLiveReportData = async () => {
        setLoading(true);
        try {
            const [patientsData, billsData, consultationsData, staffData, doctorsData] = await Promise.all([
                api.patients.list().catch(() => []),
                api.bills.list().catch(() => []),
                api.consultations.list().catch(() => []),
                api.staff.list().catch(() => []),
                api.doctors.list().catch(() => []),
            ]);

            setPatients(Array.isArray(patientsData) ? patientsData : []);
            setBills(Array.isArray(billsData) ? billsData : []);
            setConsultations(Array.isArray(consultationsData) ? consultationsData : []);

            const doctorsList = (doctorsData || []).map((doc) => ({
                id: `doc_${doc.id}`,
                name: doc.displayName || doc.name || `Dr. ${doc.first_name || ""} ${doc.last_name || ""}`.trim(),
                department: doc.specialization || doc.department || "General Medicine",
                specialization: doc.qualification || doc.specialization || "Specialist Doctor",
                consultationFee: doc.consultation_fee || 500,
                status: doc.status || "Active",
                profession: "Doctor",
            }));

            const mergedStaff = [...doctorsList, ...(Array.isArray(staffData) ? staffData : [])];
            setStaff(mergedStaff);
        } catch (err) {
            console.error("Error loading live report data:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchLiveReportData();
    }, []);

    // Filter data based on selected time range
    const filteredBills = bills.filter((b) => isWithinTimeRange(b.billDate || b.createdAt || b.created_at || b.date, timeRange));
    const filteredPatients = patients.filter((p) => isWithinTimeRange(p.createdAt || p.created_at || p.registeredDate || p.joiningDate, timeRange));
    const filteredConsultations = consultations.filter((c) => isWithinTimeRange(c.createdAt || c.created_at || c.consultationDate || c.date, timeRange));

    // Revenue statistics (Billed Revenue + OP Consultation Fees)
    const billRevenue = filteredBills.reduce((acc, b) => acc + (Number(b.totalAmount || b.grandTotal || b.grand_total || b.amount) || 0), 0);

    // Calculate OP Consultation money collected during OP registrations/consultations
    const opPatients = filteredPatients.filter((p) => p.patientType === "Regular" || p.patientType === "OP" || !p.patientType);
    const opConsultationRevenue = opPatients.reduce((acc, p) => {
        const fee = Number(p.consultationFee || p.consultation_fee || p.fee || 500) || 500;
        return acc + fee;
    }, 0);

    const totalRevenue = billRevenue + opConsultationRevenue;

    const paidBillRevenue = filteredBills
        .filter((b) => b.paymentStatus === "Paid" || b.payment_status === "Paid" || b.status === "Paid")
        .reduce((acc, b) => acc + (Number(b.totalAmount || b.grandTotal || b.grand_total || b.amount) || 0), 0);
    
    // OP Consultation collections are received upfront at registration
    const paidRevenue = paidBillRevenue + opConsultationRevenue;
    const pendingRevenue = totalRevenue - paidRevenue;

    // Patient breakdown
    const opPatientsCount = opPatients.length;
    const emergencyCount = filteredPatients.filter((p) => p.patientType === "Emergency" || p.status === "Emergency").length;
    const dischargedCount = filteredPatients.filter((p) => p.status === "Discharged" || p.status === "Completed").length;

    // Department breakdown
    const deptMap = {};
    filteredPatients.forEach((p) => {
        const d = p.department || "General Medicine";
        deptMap[d] = (deptMap[d] || 0) + 1;
    });

    // Payment mode distribution
    const paymentModeMap = {};
    if (opConsultationRevenue > 0) {
        paymentModeMap["OP Consultation Counter"] = opConsultationRevenue;
    }
    filteredBills.forEach((b) => {
        const mode = b.paymentMode || b.payment_mode || b.payment_method || "Cash";
        const amt = Number(b.totalAmount || b.grandTotal || b.grand_total || b.amount) || 0;
        paymentModeMap[mode] = (paymentModeMap[mode] || 0) + amt;
    });

    const doctorsListOnly = staff.filter((s) => s.profession === "Doctor");

    return (
        <div className="reports-page">
            <div className="page-heading">
                <div>
                    <span className="page-label">Live Operational Intelligence</span>
                    <h2>Reports & Analytics</h2>
                    <p>Real-time PostgreSQL performance metrics, live revenue statistics, patient demographics, and doctor productivity.</p>
                </div>
                <div style={{ display: "flex", gap: 10 }}>
                    <button type="button" className="secondary-button" onClick={fetchLiveReportData}>
                        🔄 Refresh Live Data
                    </button>
                    <button type="button" className="secondary-button" onClick={() => window.print()}>
                        🖨️ Export PDF / Print Report
                    </button>
                </div>
            </div>

            {loading ? (
                <div className="content-card" style={{ padding: 48, textAlign: "center" }}>
                    <h3>Loading live analytics from PostgreSQL database...</h3>
                </div>
            ) : (
                <>
                    {/* Live Revenue & Financial Analytics Panel */}
                    <div style={{
                        background: "var(--surface)",
                        border: "1px solid var(--border)",
                        borderRadius: 16,
                        padding: 20,
                        marginBottom: 24,
                        boxShadow: "0 2px 10px rgba(0,0,0,0.03)"
                    }}>
                        <div style={{
                            display: "flex",
                            justify: "space-between",
                            alignItems: "center",
                            marginBottom: 16,
                            borderBottom: "1px solid var(--border)",
                            paddingBottom: 12,
                            flexWrap: "wrap",
                            gap: 12
                        }}>
                            <div>
                                <span className="section-label">Financial Overview</span>
                                <h3 style={{ margin: "2px 0 0", fontSize: 18 }}>Revenue & Performance Metrics</h3>
                            </div>

                            {/* Revenue Filter Buttons */}
                            <div style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 6,
                                background: "var(--background)",
                                padding: 4,
                                borderRadius: 24,
                                border: "1px solid var(--border)"
                            }}>
                                <button
                                    type="button"
                                    style={{
                                        padding: "6px 14px",
                                        fontSize: 12,
                                        fontWeight: 700,
                                        borderRadius: 20,
                                        border: "none",
                                        cursor: "pointer",
                                        transition: "all 0.2s ease",
                                        background: timeRange === "all" ? "var(--primary)" : "transparent",
                                        color: timeRange === "all" ? "#fff" : "var(--muted)",
                                    }}
                                    onClick={() => setTimeRange("all")}
                                >
                                    Total Revenue (All Time)
                                </button>
                                <button
                                    type="button"
                                    style={{
                                        padding: "6px 14px",
                                        fontSize: 12,
                                        fontWeight: 700,
                                        borderRadius: 20,
                                        border: "none",
                                        cursor: "pointer",
                                        transition: "all 0.2s ease",
                                        background: timeRange === "month" ? "var(--primary)" : "transparent",
                                        color: timeRange === "month" ? "#fff" : "var(--muted)",
                                    }}
                                    onClick={() => setTimeRange("month")}
                                >
                                    📅 1 Month
                                </button>
                                <button
                                    type="button"
                                    style={{
                                        padding: "6px 14px",
                                        fontSize: 12,
                                        fontWeight: 700,
                                        borderRadius: 20,
                                        border: "none",
                                        cursor: "pointer",
                                        transition: "all 0.2s ease",
                                        background: timeRange === "week" ? "var(--primary)" : "transparent",
                                        color: timeRange === "week" ? "#fff" : "var(--muted)",
                                    }}
                                    onClick={() => setTimeRange("week")}
                                >
                                    📆 1 Week
                                </button>
                                <button
                                    type="button"
                                    style={{
                                        padding: "6px 14px",
                                        fontSize: 12,
                                        fontWeight: 700,
                                        borderRadius: 20,
                                        border: "none",
                                        cursor: "pointer",
                                        transition: "all 0.2s ease",
                                        background: timeRange === "today" ? "var(--primary)" : "transparent",
                                        color: timeRange === "today" ? "#fff" : "var(--muted)",
                                    }}
                                    onClick={() => setTimeRange("today")}
                                >
                                    ⚡ Today
                                </button>
                            </div>
                        </div>

                        {/* Key Analytics Cards */}
                        <section className="stats-grid" style={{ marginBottom: 0 }}>
                            <article className="stat-card">
                                <div className="stat-icon stat-icon-green">₹</div>
                                <div>
                                    <span>Total Revenue ({timeRange === "all" ? "All Time" : timeRange === "month" ? "1 Month" : timeRange === "week" ? "1 Week" : "Today"})</span>
                                    <strong>₹{totalRevenue.toLocaleString()}</strong>
                                    <small>Bills: ₹{billRevenue.toLocaleString()} | OP Tokens: ₹{opConsultationRevenue.toLocaleString()}</small>
                                </div>
                            </article>

                            <article className="stat-card">
                                <div className="stat-icon stat-icon-blue">👥</div>
                                <div>
                                    <span>Patient Registrations</span>
                                    <strong>{filteredPatients.length}</strong>
                                    <small>OP: {opPatientsCount} | ER: {emergencyCount}</small>
                                </div>
                            </article>

                            <article className="stat-card">
                                <div className="stat-icon stat-icon-purple">🩺</div>
                                <div>
                                    <span>Live Consultations</span>
                                    <strong>{filteredConsultations.length}</strong>
                                    <small>Diagnosed in Database</small>
                                </div>
                            </article>

                            <article className="stat-card">
                                <div className="stat-icon stat-icon-red">⏳</div>
                                <div>
                                    <span>Outstanding Balance</span>
                                    <strong>₹{pendingRevenue.toLocaleString()}</strong>
                                    <small>Discharged Patients: {dischargedCount}</small>
                                </div>
                            </article>
                        </section>
                    </div>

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
                                {Object.keys(deptMap).length > 0 ? (
                                    Object.entries(deptMap).map(([dept, count]) => {
                                        const percent = Math.round((count / (filteredPatients.length || 1)) * 100);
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
                                    })
                                ) : (
                                    <p style={{ color: "var(--muted)", fontStyle: "italic" }}>No patient department records found for this period.</p>
                                )}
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
                                    <p style={{ color: "var(--muted)", fontStyle: "italic" }}>No billing collections recorded for this period.</p>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Doctors Performance Table */}
                    <div className="content-card" style={{ marginTop: 24 }}>
                        <div className="card-heading">
                            <div>
                                <span className="section-label">Clinical Productivity</span>
                                <h3>Doctor Performance & Roster Directory</h3>
                            </div>
                        </div>

                        <div style={{ overflowX: "auto" }}>
                            {doctorsListOnly.length === 0 ? (
                                <p style={{ color: "var(--muted)", fontStyle: "italic", padding: 16 }}>No active doctors found in live database.</p>
                            ) : (
                                <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                                    <thead>
                                        <tr style={{ borderBottom: "2px solid var(--border)" }}>
                                            <th style={{ padding: 12 }}>Doctor Name</th>
                                            <th style={{ padding: 12 }}>Department</th>
                                            <th style={{ padding: 12 }}>Specialization</th>
                                            <th style={{ padding: 12 }}>Fee Rate</th>
                                            <th style={{ padding: 12 }}>Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {doctorsListOnly.map((doc) => (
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
                            )}
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
