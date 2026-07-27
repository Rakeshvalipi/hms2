import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { roleLanding } from "../utils/rbac";
import { useContext } from "react";
import { AuthContext } from "../context/AuthContext";

export default function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [role, setRole] = useState("Reception");

    const navigate = useNavigate();

    const { login: authLogin } = useContext(AuthContext);

    function handleSubmit(e) {
        e.preventDefault();

        // Use AuthContext.login to set user and support redirects
        authLogin({ email, role });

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
                        <p className="small">Sign in to access the hospital dashboard</p>
                    </div>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="form-row">
                        <label>Email</label>
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="name@hospital.com"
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
                            <option>Administrator</option>
                            <option>Reception</option>
                            {/* <option>Doctor</option> */}
                            {/* <option>Nurse</option>
                            <option>Laboratory</option>
                            <option>Pharmacy</option>
                            <option>Radiology</option> */}
                            <option>Billing</option>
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
