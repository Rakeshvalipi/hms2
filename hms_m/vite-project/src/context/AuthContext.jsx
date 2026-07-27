import React, { createContext, useEffect, useState } from "react";
import { getCurrentUser as readUser, logout as doLogout, login as doLogin } from "../utils/auth";

export const AuthContext = createContext({
    user: null,
    logout: () => { },
});

export function AuthProvider({ children }) {
    const [user, setUser] = useState(() => readUser());

    useEffect(() => {
        setUser(readUser());
    }, []);

    function logout() {
        doLogout();
        setUser(null);
    }

    function login({ email, role }) {
        const u = doLogin({ email, role });
        setUser(u);
        return u;
    }

    return (
        <AuthContext.Provider value={{ user, logout, login }}>
            {children}
        </AuthContext.Provider>
    );
}
