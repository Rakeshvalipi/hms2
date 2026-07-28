export const roleLanding = {
    Administrator: "/staff-dashboard",
    Reception: "/patient-registration",
    Doctor: "/",
    Nurse: "/",
    Laboratory: "/",
    Pharmacy: "/",
    Radiology: "/",
    Billing: "/billing",
};

export function canAccess(role, allowedRoles) {
    if (!allowedRoles || allowedRoles.length === 0) return true;
    if (allowedRoles.includes(role)) return true;
    if (role === "Reception" && allowedRoles.includes("Receptionist")) return true;
    if (role === "Receptionist" && allowedRoles.includes("Reception")) return true;
    return false;
}
