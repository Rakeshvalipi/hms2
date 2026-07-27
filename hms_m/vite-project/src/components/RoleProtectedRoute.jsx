import React, { useContext } from "react";
import { Navigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import { canAccess } from "../utils/rbac";

export default function RoleProtectedRoute({ allowedRoles = [], children }) {
    const { user } = useContext(AuthContext);

    if (!user) return <Navigate to="/login" replace />;

    if (!canAccess(user.role, allowedRoles)) {
        return <Navigate to="/" replace />;
    }

    return children;
}
