import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../utils/api";
import StatusBadge from "../components/StatusBadge";

export default function Dashboard() {
    const [patients, setPatients] = useState([]);
    const [doctors, setDoctors] = useState([]);
    const [bills, setBills] = useState([]);
    const [loading, setLoading] = useState(true);

    const loadLiveDashboardData = async () => {
        setLoading(true);
        try {
            const [patientsData, doctorsData, billsData] = await Promise.all([
                api.patients.list().catch(() => []),
                api.doctors.list().catch(() => []),
                api.bills.list().catch(() => []),
            ]);
            setPatients(Array.isArray(patientsData) ? patientsData : []);
            setDoctors(Array.isArray(doctorsData) ? doctorsData : []);
            setBills(Array.isArray(billsData) ? billsData : []);
        } catch (err) {
            console.error("Error loading live dashboard data:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadLiveDashboardData();
    }, []);

    const emergencyPatients = patients.filter(
        (patient) =>
            patient.patientType === "Emergency" ||
            patient.patient_type === "Emergency" ||
            patient.status === "Emergency" ||
            (patient.department && String(patient.department).toLowerCase().includes("emergency"))
    );
    const regularPatients = patients.filter(
        (patient) =>
            patient.patientType !== "Emergency" &&
            patient.status !== "Emergency" &&
            (!patient.department || !String(patient.department).toLowerCase().includes("emergency"))
    );
    const activeDoctors = doctors.filter((d) => d.status === "Active" || d.status === "ACTIVE" || d.status === "On Duty");
    const totalRevenue = bills.reduce((acc, b) => acc + (Number(b.totalAmount || b.grandTotal || b.amount) || 0), 0);
    const completedPatients = patients.filter((patient) => patient.status === "Discharged" || patient.status === "Completed");

    const recentPatients = [...patients].slice(0, 6);

    return (
        <div className="dashboard-page">
            <div className="page-heading">
                <div>
                    <span className="page-label">Hospital Overview</span>
                    <h2>Executive Dashboard</h2>
                    <p>Live stats, patient journey map, emergency triage counter, and quick clinical actions.</p>
                </div>

                <div style={{ display: "flex", gap: 12 }}>
                    <button type="button" className="secondary-button" onClick={loadLiveDashboardData}>
                        🔄 Refresh Live Data
                    </button>
                    <Link to="/radiology" className="primary-button" style={{ background: "#7c3aed", borderColor: "#6d28d9" }}>
                        ☢️ Radiology Booking & Fee Collection
                    </Link>
                    <Link to="/patient-registration" className="primary-button">
                        + Register Patient (OP / Emergency)
                    </Link>
                </div>
            </div>

            {/* Key Metrics */}
            <section className="stats-grid">
                <article className="stat-card">
                    <div className="stat-icon stat-icon-blue">👥</div>
                    <div>
                        <span>Total Patients</span>
                        <strong>{loading ? "..." : patients.length}</strong>
                        <small>Registered in PostgreSQL</small>
                    </div>
                </article>

                <article className="stat-card">
                    <div className="stat-icon stat-icon-red">🚨</div>
                    <div>
                        <span>Emergency Triage</span>
                        <strong>{loading ? "..." : emergencyPatients.length}</strong>
                        <small>Critical cases</small>
                    </div>
                </article>

                <article className="stat-card">
                    <div className="stat-icon stat-icon-green">🩺</div>
                    <div>
                        <span>Normal / OP</span>
                        <strong>{loading ? "..." : regularPatients.length}</strong>
                        <small>Outpatient visits</small>
                    </div>
                </article>

                <article className="stat-card">
                    <div className="stat-icon stat-icon-purple">👨‍⚕️</div>
                    <div>
                        <span>Active Doctors</span>
                        <strong>{loading ? "..." : doctors.length || activeDoctors.length}</strong>
                        <small>On-duty staff</small>
                    </div>
                </article>
            </section>

            <section className="dashboard-grid">
                {/* Recent Patient Entries & Workflow */}
                <div className="content-card">
                    <div className="card-heading">
                        <div>
                            <span className="section-label">Live Activity</span>
                            <h3>Recent Live Patient Registrations</h3>
                        </div>
                        <Link to="/patients" className="secondary-button" style={{ padding: "4px 12px", fontSize: 12 }}>
                            View All →
                        </Link>
                    </div>

                    {loading ? (
                        <p style={{ color: "var(--muted)", fontStyle: "italic" }}>Loading live backend data...</p>
                    ) : recentPatients.length === 0 ? (
                        <p style={{ color: "var(--muted)", fontStyle: "italic" }}>No recent patient registrations found in database.</p>
                    ) : (
                        <div className="table-wrapper">
                            <table className="hospital-table">
                                <thead>
                                    <tr>
                                        <th>Patient Name</th>
                                        <th>UHID</th>
                                        <th>Department / Doctor</th>
                                        <th>Mobile</th>
                                        <th>Status</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {recentPatients.map((p) => (
                                        <tr key={p.id}>
                                            <td>
                                                <strong>{p.firstName || p.name} {p.lastName}</strong>
                                                <small style={{ display: "block", color: "var(--muted)", fontSize: 11 }}>{p.age ? `${p.age}Y` : ''} {p.gender}</small>
                                            </td>
                                            <td><code>{p.uhid || p.patientNumber}</code></td>
                                            <td>
                                                <span style={{ fontSize: 12, fontWeight: 600, color: "#0369a1" }}>{p.department || "General"}</span>
                                                <small style={{ display: "block", color: "var(--muted)", fontSize: 11 }}>{p.assignedDoctor || "Unassigned"}</small>
                                            </td>
                                            <td>{p.mobile}</td>
                                            <td><StatusBadge status={p.status || "Active Visit"} /></td>
                                            <td>
                                                <Link to={`/consultation/${p.id}`} className="table-action">
                                                    Consult →
                                                </Link>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {/* Hospital Journey Visual Workflow */}
                    <div style={{ marginTop: 32, paddingTop: 24, borderTop: "1px solid var(--border)" }}>
                        <span className="section-label">Process Map</span>
                        <h4 style={{ margin: "4px 0 16px" }}>Hospital Care Pipeline</h4>

                        <div className="workflow-container">
                            <div className="workflow-step main-step">
                                <span>1</span>
                                <strong>Unified Desk Registration</strong>
                                <small>UHID creation & Token assignment (OP vs ER)</small>
                            </div>

                            <div className="workflow-arrow">↓</div>

                            <div className="workflow-branches">
                                <div className="workflow-column emergency-column">
                                    <div className="workflow-step">
                                        <span>2A</span>
                                        <strong>Emergency Triage</strong>
                                        <small>Resuscitation & immediate doctor care</small>
                                    </div>
                                </div>
                                <div className="workflow-column">
                                    <div className="workflow-step">
                                        <span>2B</span>
                                        <strong>OP Consultation</strong>
                                        <small>Vitals check & Doctor consultation</small>
                                    </div>
                                </div>
                            </div>

                            <div className="workflow-arrow">↓</div>

                            <div className="workflow-step main-step">
                                <span>3</span>
                                <strong>Diagnostics & Services</strong>
                                <small>Lab tests, pharmacy medicines, radiology scans</small>
                            </div>

                            <div className="workflow-arrow">↓</div>

                            <div className="workflow-step main-step success-step">
                                <span>4</span>
                                <strong>Billing & Discharge</strong>
                                <small>GST invoice settlement & discharge slip issuance</small>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Quick Actions & Revenue summary */}
                <aside className="dashboard-side">
                    <div className="content-card quick-action-card">
                        <div className="card-heading">
                            <div>
                                <span className="section-label">Shortcuts</span>
                                <h3>Quick Actions</h3>
                            </div>
                        </div>

                        <Link to="/patient-registration" className="quick-action emergency-action">
                            <span>📝</span>
                            <div>
                                <strong>Register Patient</strong>
                                <small>Unified OP & Emergency Form</small>
                            </div>
                        </Link>

                        <Link to="/radiology" className="quick-action" style={{ borderLeft: "4px solid #7c3aed" }}>
                            <span>☢️</span>
                            <div>
                                <strong>Radiology Booking & Fee</strong>
                                <small>Collect scan fee & book radiology</small>
                            </div>
                        </Link>

                        <Link to="/patients" className="quick-action patient-action">
                            <span>👥</span>
                            <div>
                                <strong>Patient Directory</strong>
                                <small>Search patients & view profiles</small>
                            </div>
                        </Link>

                        <Link to="/staff-dashboard" className="quick-action regular-action">
                            <span>🩺</span>
                            <div>
                                <strong>Doctor Directory</strong>
                                <small>Manage medical staff & duty</small>
                            </div>
                        </Link>

                        <Link to="/reports" className="quick-action patient-action">
                            <span>📈</span>
                            <div>
                                <strong>Analytics & Reports</strong>
                                <small>Revenue & patient metrics</small>
                            </div>
                        </Link>
                    </div>

                    <div className="content-card completion-card">
                        <span>Total Revenue Collected</span>
                        <strong>₹{totalRevenue.toLocaleString()}</strong>
                        <p>{completedPatients.length} Patients successfully discharged.</p>
                    </div>
                </aside>
            </section>
        </div>
    );
}