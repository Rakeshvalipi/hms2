import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { roleLanding } from "../utils/rbac";
import { useContext } from "react";
import { AuthContext } from "../context/AuthContext";

export default function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [role, setRole] = useState("Administrator");

    const navigate = useNavigate();

    const { login: authLogin } = useContext(AuthContext);

    function handleSubmit(e) {
        e.preventDefault();

        // Use AuthContext.login to set user and support redirects
        authLogin({ email: email || "admin@hospital.com", role });

        const landing = roleLanding[role] || "/";
        navigate(landing);
    }

    return (
        <div className="auth-page">
            <div className="login-card">
                <div className="login-hero">
                    <div className="logo">HC</div>

                    <div>
                        <h2>CityCare HMS</h2>
                        <p className="small">Sign in to access the hospital management system</p>
                    </div>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="form-row">
                        <label>Email</label>
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="admin@hospital.com"
                            required
                        />
                    </div>

                    <div className="form-row">
                        <label>Password</label>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Enter your password"
                            required
                        />
                    </div>

                    <div className="form-row">
                        <label>Role</label>
                        <select value={role} onChange={(e) => setRole(e.target.value)}>
                            <option value="Administrator">👑 Administrator (Full Access & Edit Privileges)</option>
                            <option value="Reception">Reception</option>
                            <option value="Doctor">Doctor</option>
                            <option value="Nurse">Nurse</option>
                            <option value="Laboratory">Laboratory</option>
                            <option value="Pharmacy">Pharmacy</option>
                            <option value="Radiology">Radiology</option>
                            <option value="Billing">Billing</option>
                        </select>
                    </div>

                    <div className="form-row">
                        <button className="primary-full" type="submit">
                            Sign in
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
