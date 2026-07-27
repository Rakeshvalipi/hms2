import { useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";

export default function Header({ onMenuClick }) {
    const { user, logout } = useContext(AuthContext);
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate("/login");
    };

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

            <div className="header-user">
                <span className="user-avatar">{user?.email?.charAt(0)?.toUpperCase() || "A"}</span>

                <div>
                    <strong>{user?.email || "Administrator"}</strong>
                    <small>{user?.role || "Hospital Admin"}</small>
                </div>

                <button type="button" className="secondary-button" onClick={handleLogout} style={{ marginLeft: 12 }}>
                    Logout
                </button>
            </div>
        </header>
    );
}