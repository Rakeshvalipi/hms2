import { useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import { isAdmin } from "../utils/rbac";

export default function Header({ onMenuClick }) {
    const { user, logout } = useContext(AuthContext);
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate("/login");
    };

    const userIsAdmin = isAdmin(user?.role) || !user;

    return (
        <header className="top-header">
            <button
                type="button"
                className="menu-button"
                onClick={onMenuClick}
                aria-label="Open navigation"
            >
                ☰
            </button>

            <div>
                <h1>CityCare Hospital</h1>
                <p>Hospital Management System</p>
            </div>

            <div className="header-user" style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span className="user-avatar" style={{ background: userIsAdmin ? "#1e40af" : undefined, color: "#fff" }}>
                    {user?.email?.charAt(0)?.toUpperCase() || "A"}
                </span>

                <div>
                    <strong>{user?.email || "admin@hospital.com"}</strong>
                    {userIsAdmin ? (
                        <small style={{ color: "#0284c7", fontWeight: 700, display: "block" }}>
                            👑 Administrator (Full View & Edit Access)
                        </small>
                    ) : (
                        <small style={{ display: "block" }}>{user?.role || "Staff Member"}</small>
                    )}
                </div>

                <button type="button" className="secondary-button" onClick={handleLogout} style={{ marginLeft: 12 }}>
                    Logout
                </button>
            </div>
        </header>
    );
}