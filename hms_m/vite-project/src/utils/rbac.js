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
    return allowedRoles.includes(role);
}
