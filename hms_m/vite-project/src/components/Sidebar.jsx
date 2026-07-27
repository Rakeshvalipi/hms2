import React from "react";
import { NavLink } from "react-router-dom";

const menuItems = [
    { path: "/", label: "Dashboard", icon: "📊" },
    { path: "/patient-registration", label: "Patient Registration", icon: "📝" },
    { path: "/patients", label: "Patient Directory", icon: "👥" },
    { path: "/staff-dashboard", label: "Doctors & Staff", icon: "🩺" },
    { path: "/facilities", label: "Hospital Facilities", icon: "🏥" },
    { path: "/reports", label: "Reports & Analytics", icon: "📈" },
    { path: "/settings", label: "Settings & Backup", icon: "⚙️" },
];

export default function Sidebar({ isOpen, onClose }) {
    return (
        <>
            {isOpen && (
                <button
                    type="button"
                    className="sidebar-overlay"
                    onClick={onClose}
                    aria-label="Close navigation"
                />
            )}

            <aside className={`sidebar ${isOpen ? "sidebar-open" : ""}`}>
                <div className="sidebar-brand">
                    <div className="hospital-logo">⚕️</div>
                    <div>
                        <h2>CityCare</h2>
                        <span>Hospital Management</span>
                    </div>
                </div>

                <nav className="sidebar-menu">
                    {menuItems.map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            onClick={onClose}
                            end={item.path === "/"}
                            className={({ isActive }) =>
                                isActive ? "sidebar-link active" : "sidebar-link"
                            }
                        >
                            <span className="sidebar-icon">{item.icon}</span>
                            <span>{item.label}</span>
                        </NavLink>
                    ))}
                </nav>

                <div className="sidebar-emergency-card">
                    <div className="emergency-card-icon">🚨</div>
                    <h3>Emergency Hotline</h3>
                    <p>24x7 Triage Response</p>
                    <strong>108 / 112</strong>
                </div>
            </aside>
        </>
    );
}