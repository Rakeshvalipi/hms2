import React, { useState, useContext } from "react";
import { clearHospitalData, exportBackupData, importBackupData } from "../utils/Storage";
import { useToast } from "../context/ToastContext";
import { AuthContext } from "../context/AuthContext";

export default function Settings() {
    const showToast = useToast();
    const { user, login } = useContext(AuthContext);

    const [importText, setImportText] = useState("");
    const [activeRole, setActiveRole] = useState(user?.role || "Administrator");

    const handleRoleSwitch = (role) => {
        setActiveRole(role);
        login({ email: user?.email || "admin@hospital.com", role });
        showToast(`Switched active user role to: ${role}`, "info");
    };

    const handleClearData = () => {
        if (window.confirm("⚠️ ARE YOU SURE? This will permanently delete all patients, visits, bills, and staff stored in LocalStorage.")) {
            clearHospitalData();
            showToast("All hospital data erased from LocalStorage.", "warning");
            setTimeout(() => window.location.reload(), 800);
        }
    };

    const handleExport = () => {
        const json = exportBackupData();
        const blob = new Blob([json], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `hospital_backup_${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        showToast("Backup exported successfully!", "success");
    };

    const handleImportSubmit = (e) => {
        e.preventDefault();
        if (!importText.trim()) return;
        const success = importBackupData(importText);
        if (success) {
            showToast("Backup imported successfully!", "success");
            setTimeout(() => window.location.reload(), 800);
        } else {
            showToast("Failed to import. Please ensure JSON structure is valid.", "danger");
        }
    };

    return (
        <div className="settings-page">
            <div className="page-heading">
                <div>
                    <span className="page-label">System Preferences</span>
                    <h2>Settings & Data Management</h2>
                    <p>Manage browser local storage, backup export/import, role permissions, and seed sample data.</p>
                </div>
            </div>

            <div className="dashboard-grid" style={{ gap: 24 }}>
                {/* Active Role Simulator */}
                <div className="content-card">
                    <div className="card-heading">
                        <div>
                            <span className="section-label">Access Control</span>
                            <h3>Simulate User Role</h3>
                        </div>
                    </div>
                    <p style={{ color: "var(--muted)", fontSize: 13, marginBottom: 16 }}>
                        Test how the hospital UI behaves under different role permissions:
                    </p>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 12, marginBottom: 16 }}>
                        {["Administrator", "Doctor", "Receptionist", "Accountant"].map((role) => (
                            <button
                                key={role}
                                type="button"
                                className={`secondary-button ${activeRole === role ? "primary-button" : ""}`}
                                onClick={() => handleRoleSwitch(role)}
                                style={{ justifyContent: "flex-start" }}
                            >
                                👤 {role} {activeRole === role && " (Active)"}
                            </button>
                        ))}
                    </div>

                    <div style={{ background: "#f0f9ff", border: "1px solid #bae6fd", padding: 12, borderRadius: 8, fontSize: 12, color: "#0369a1" }}>
                        <strong>👑 Administrator Privilege Policy:</strong>
                        <ul style={{ margin: "4px 0 0 16px", padding: 0 }}>
                            <li>Full view access to all 11 system modules and reports.</li>
                            <li>Full editing & management capabilities across all records.</li>
                        </ul>
                    </div>
                </div>

                {/* LocalStorage Reset & Seed */}
                <div className="content-card">
                    <div className="card-heading">
                        <div>
                            <span className="section-label">Data Controls</span>
                            <h3>Reset & Demo Data</h3>
                        </div>
                    </div>
                    <p style={{ color: "var(--muted)", fontSize: 13, marginBottom: 16 }}>
                        Manage local browser storage records for patients, doctors, consultations, and bills.
                    </p>

                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                        <button type="button" className="secondary-button" style={{ color: "var(--danger)", borderColor: "#fecaca" }} onClick={handleClearData}>
                            ⚠️ Erase All LocalStorage Data
                        </button>
                    </div>
                </div>
            </div>

            {/* Backup & Restore JSON */}
            <div className="content-card" style={{ marginTop: 24 }}>
                <div className="card-heading">
                    <div>
                        <span className="section-label">Storage Portability</span>
                        <h3>Export & Restore Backup JSON</h3>
                    </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
                    <div>
                        <h4 style={{ margin: "0 0 8px" }}>Export Backup</h4>
                        <p style={{ color: "var(--muted)", fontSize: 13, marginBottom: 16 }}>
                            Download a full JSON snapshot of all hospital records currently stored in your browser.
                        </p>
                        <button type="button" className="secondary-button" onClick={handleExport}>
                            📥 Download JSON Backup
                        </button>
                    </div>

                    <div>
                        <h4 style={{ margin: "0 0 8px" }}>Import Backup</h4>
                        <form onSubmit={handleImportSubmit}>
                            <textarea
                                rows="4"
                                placeholder="Paste raw JSON backup content here..."
                                value={importText}
                                onChange={(e) => setImportText(e.target.value)}
                                style={{ marginBottom: 12 }}
                            />
                            <button type="submit" className="primary-button" disabled={!importText.trim()}>
                                📤 Import & Restore Data
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
}
