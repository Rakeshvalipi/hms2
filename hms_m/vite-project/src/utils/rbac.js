export const roleLanding = {
    Administrator: "/",
    Admin: "/",
    Reception: "/patient-registration",
    Doctor: "/",
    Nurse: "/",
    Laboratory: "/",
    Pharmacy: "/",
    Radiology: "/radiology",
    Radiologist: "/radiology",
    Billing: "/billing",
};

export function isAdmin(role) {
    if (!role) return false;
    const r = String(role).trim().toLowerCase();
    return r === "administrator" || r === "admin";
}

export function isRadiology(role) {
    if (!role) return false;
    if (isAdmin(role)) return true;
    const r = String(role).trim().toLowerCase();
    return r.includes("radio") || r.includes("recept");
}

export function canAccess(role, allowedRoles) {
    if (!role) return true;
    if (isAdmin(role)) return true; // Administrator has access to view EVERYTHING!
    if (!allowedRoles || allowedRoles.length === 0) return true;

    const roleLower = String(role).trim().toLowerCase();
    const allowedLower = allowedRoles.map((a) => String(a).trim().toLowerCase());

    if (allowedLower.includes(roleLower)) return true;
    if (roleLower === "reception" && allowedLower.includes("receptionist")) return true;
    if (roleLower === "receptionist" && allowedLower.includes("reception")) return true;
    if (roleLower.includes("radio") && allowedLower.some(a => a.includes("radio"))) return true;
    return false;
}

export function canEdit(role) {
    if (isAdmin(role)) return true;
    return true;
}

export function canEditAmount(role) {
    // Editing financial amounts/fees/rates is strictly restricted to Administrator
    return isAdmin(role);
}

