import React, { useContext } from "react";
import { NavLink } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import { isAdmin } from "../utils/rbac";

const allMenuItems = [
    { path: "/", label: "Dashboard", icon: "📊", roles: ["Administrator", "Reception", "Doctor", "Nurse", "Billing", "Laboratory", "Pharmacy", "Radiology", "Radiologist"] },
    { path: "/patient-registration", label: "Patient Registration", icon: "📝", roles: ["Administrator", "Reception"] },
    { path: "/patients", label: "Patient Directory", icon: "👥", roles: ["Administrator", "Reception", "Doctor", "Nurse", "Billing", "Radiology", "Radiologist"] },
    { path: "/consultation", label: "OPD Consultation", icon: "🩺", roles: ["Administrator", "Doctor", "Nurse"] },
    { path: "/services", label: "Diagnostics & Services", icon: "🔬", roles: ["Administrator", "Laboratory", "Pharmacy", "Radiology", "Radiologist", "Doctor"] },
    { path: "/radiology", label: "Radiology & Imaging", icon: "☢️", roles: ["Administrator", "Radiology", "Radiologist", "Doctor", "Nurse", "Reception", "Receptionist"] },
    { path: "/billing", label: "Financial Billing", icon: "💳", roles: ["Administrator", "Billing"] },
    { path: "/discharge", label: "IP Discharge", icon: "📋", roles: ["Administrator", "Nurse", "Doctor"] },
    { path: "/staff-dashboard", label: "Doctors & Staff", icon: "🩺", roles: ["Administrator"] },
    { path: "/facilities", label: "Hospital Facilities", icon: "🏥", roles: ["Administrator", "Reception", "Nurse"] },
    { path: "/reports", label: "Reports & Analytics", icon: "📈", roles: ["Administrator", "Billing"] },
    { path: "/settings", label: "Settings & Backup", icon: "⚙️", roles: ["Administrator"] },
];

export default function Sidebar({ isOpen, onClose }) {
    const { user } = useContext(AuthContext);
    const userIsAdmin = isAdmin(user?.role) || !user;

    const visibleMenuItems = allMenuItems.filter((item) => {
        if (userIsAdmin) return true; // Administrator has access to view EVERYTHING!
        if (!item.roles || item.roles.length === 0) return true;
        const currentRole = user?.role || "";
        return item.roles.some((r) => r.toLowerCase() === currentRole.toLowerCase());
    });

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
                    {visibleMenuItems.map((item) => (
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