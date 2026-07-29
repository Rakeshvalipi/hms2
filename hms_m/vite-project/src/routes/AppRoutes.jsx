import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "../components/Layout";
import ProtectedRoute from "../components/ProtectedRoute";
import Dashboard from "../pages/Dashboard";
import Login from "../pages/Login";

import PatientRegistration from "../pages/PatientRegistration";
import OPVisit from "../pages/OPVisit";
import PatientList from "../pages/PatientList";
import Consultation from "../pages/Consultation";
import Services from "../pages/Services";
import Billing from "../pages/Billing";
import Discharge from "../pages/Discharge";
import AddStaff from "../pages/AddStaff";
import StaffDashboard from "../pages/StaffDashboard";
import Reports from "../pages/Reports";
import Settings from "../pages/Settings";
import RoleProtectedRoute from "../components/RoleProtectedRoute";
import Facilities from "../pages/Facilities";
import Radiology from "../pages/Radiology";

export default function AppRoutes() {
    return (
        <Routes>
            <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
                <Route path="/" element={<Dashboard />} />

                <Route path="/patient-registration" element={<PatientRegistration />} />
                <Route path="/op-visit/:patientId" element={<OPVisit />} />
                <Route path="/op-visit" element={<OPVisit />} />
                <Route path="/patients" element={<PatientList />} />
                <Route path="/consultation/:patientId" element={<Consultation />} />
                <Route path="/consultation" element={<Consultation />} />
                <Route path="/services/:patientId" element={<Services />} />
                <Route path="/services" element={<Services />} />
                <Route path="/radiology/:patientId" element={<RoleProtectedRoute allowedRoles={["Administrator", "Radiology", "Radiologist", "Doctor", "Nurse", "Reception", "Receptionist"]}><Radiology /></RoleProtectedRoute>} />
                <Route path="/radiology" element={<RoleProtectedRoute allowedRoles={["Administrator", "Radiology", "Radiologist", "Doctor", "Nurse", "Reception", "Receptionist"]}><Radiology /></RoleProtectedRoute>} />
                <Route path="/billing/:patientId" element={<Billing />} />
                <Route path="/billing" element={<Billing />} />
                <Route path="/discharge/:patientId" element={<Discharge />} />
                <Route path="/discharge" element={<Discharge />} />
                <Route path="/facilities" element={<Facilities />} />
                <Route path="/add-staff" element={<RoleProtectedRoute allowedRoles={["Administrator", "Reception", "Receptionist", "Doctor", "Nurse", "Billing", "Staff"]}><AddStaff /></RoleProtectedRoute>} />
                <Route path="/staff-dashboard" element={<RoleProtectedRoute allowedRoles={["Administrator", "Reception", "Receptionist", "Doctor", "Nurse", "Billing", "Staff"]}><StaffDashboard /></RoleProtectedRoute>} />
                <Route path="/reports" element={<Reports />} />
                <Route path="/settings" element={<Settings />} />
            </Route>

            <Route path="/login" element={<Login />} />
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}