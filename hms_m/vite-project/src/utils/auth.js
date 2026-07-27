const USER_KEY = "hospital_user";

export function login({ email, role }) {
    const user = {
        email,
        role,
        loggedAt: new Date().toISOString(),
    };

    localStorage.setItem(USER_KEY, JSON.stringify(user));

    return user;
}

export function getCurrentUser() {
    try {
        const raw = localStorage.getItem(USER_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch (err) {
        return null;
    }
}

export function logout() {
    localStorage.removeItem(USER_KEY);
}
