import React, { useEffect, useMemo, useState, useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../utils/api";
import ConfirmModal from "../components/ConfirmModal";
import { useToast } from "../context/ToastContext";
import { AuthContext } from "../context/AuthContext";
import { canEditAmount } from "../utils/rbac";

export default function StaffDashboard() {
    const navigate = useNavigate();
    const { user } = useContext(AuthContext);
    const userCanEditFee = canEditAmount(user?.role);

    const [staffList, setStaffList] = useState([]);
    const [search, setSearch] = useState("");
    const [professionFilter, setProfessionFilter] = useState("All");
    const [deleteStaffId, setDeleteStaffId] = useState(null);
    const [loading, setLoading] = useState(true);

    const showToast = useToast();

    const handleEditDoctorFee = async (staff) => {
        const currentFee = staff.consultation_fee || 500;
        const newFeeStr = window.prompt(`[Administrator] Enter new consultation fee for ${staff.name}:`, String(currentFee));
        if (newFeeStr === null) return;
        const newFee = Number(newFeeStr);
        if (isNaN(newFee) || newFee < 0) {
            showToast("Invalid fee amount entered.", "error");
            return;
        }

        try {
            if (staff.isDoctorRecord && staff.doctorId) {
                await api.doctors.update(staff.doctorId, { consultation_fee: newFee });
            } else {
                await api.staff.update(staff.id, { consultation_fee: newFee });
            }
            showToast(`Consultation fee for ${staff.name} updated to ₹${newFee}!`, "success");
            fetchStaff();
        } catch (err) {
            console.error("Failed to update doctor fee", err);
            showToast("Failed to update consultation fee.", "error");
        }
    };

    const fetchStaff = async () => {
        setLoading(true);
        try {
            const [staffData, doctorsData] = await Promise.all([
                api.staff.list().catch(() => []),
                api.doctors.list().catch(() => []),
            ]);

            const normalizedDoctors = (doctorsData || []).map((doc) => ({
                id: `doc_${doc.id}`,
                isDoctorRecord: true,
                doctorId: doc.id,
                name: doc.displayName || doc.name || `Dr. ${doc.first_name || ""} ${doc.last_name || ""}`.trim(),
                staff_number: doc.doctor_code || `DOC00${doc.id}`,
                profession: "Doctor",
                department: doc.specialization || "General Medicine",
                qualification: doc.qualification || "MBBS, MD",
                consultation_fee: doc.consultation_fee || 500,
                mobile: doc.mobile || "-",
                email: doc.email || "-",
                status: doc.status || "Active",
            }));

            setStaffList([...normalizedDoctors, ...(Array.isArray(staffData) ? staffData : [])]);
        } catch (err) {
            console.error("Error fetching staff list", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchStaff();
    }, []);

    const filteredStaff = useMemo(() => {
        return staffList.filter((staff) => {
            const searchValue = search.trim().toLowerCase();

            const matchesSearch =
                staff.name?.toLowerCase().includes(searchValue) ||
                staff.staff_number?.toLowerCase().includes(searchValue) ||
                staff.mobile?.includes(searchValue) ||
                staff.email?.toLowerCase().includes(searchValue) ||
                staff.department?.toLowerCase().includes(searchValue);

            const matchesProfession =
                professionFilter === "All" ||
                staff.profession === professionFilter;

            return matchesSearch && matchesProfession;
        });
    }, [staffList, search, professionFilter]);

    const totalDoctors = staffList.filter(
        (staff) => staff.profession === "Doctor"
    ).length;

    const totalNurses = staffList.filter(
        (staff) => staff.profession === "Nurse"
    ).length;

    const activeStaff = staffList.filter(
        (staff) => staff.status === "Active"
    ).length;

    const handleEdit = (staffId) => {
        navigate(`/add-staff?edit=${staffId}`);
    };

    const handleDelete = async () => {
        if (!deleteStaffId) return;

        try {
            await api.staff.delete(deleteStaffId);
            setDeleteStaffId(null);
            fetchStaff();
            showToast("Staff member deleted from backend", "success");
        } catch (err) {
            console.error("Failed to delete staff", err);
            showToast(err?.message || "Failed to delete staff", "error");
        }
    };

    return (
        <div className="staff-dashboard-page">
            <div className="page-heading">
                <div>
                    <span className="page-label">Hospital employees</span>
                    <h2>Staff Dashboard</h2>
                    <p>
                        Add, view, edit and manage doctors, nurses, receptionists,
                        pharmacists and other hospital staff.
                    </p>
                </div>

                <Link to="/add-staff" className="primary-button">
                    + Add Staff
                </Link>
            </div>

            <section className="stats-grid staff-stats-grid">
                <article className="stat-card">
                    <div className="stat-icon stat-icon-blue">ST</div>

                    <div>
                        <span>Total Staff</span>
                        <strong>{staffList.length}</strong>
                        <small>All hospital employees</small>
                    </div>
                </article>

                <article className="stat-card">
                    <div className="stat-icon stat-icon-green">DR</div>

                    <div>
                        <span>Doctors</span>
                        <strong>{totalDoctors}</strong>
                        <small>Registered doctors</small>
                    </div>
                </article>

                <article className="stat-card">
                    <div className="stat-icon stat-icon-purple">NR</div>

                    <div>
                        <span>Nurses</span>
                        <strong>{totalNurses}</strong>
                        <small>Registered nurses</small>
                    </div>
                </article>

                <article className="stat-card">
                    <div className="stat-icon stat-icon-red">AC</div>

                    <div>
                        <span>Active Staff</span>
                        <strong>{activeStaff}</strong>
                        <small>Currently available</small>
                    </div>
                </article>
            </section>

            <section className="content-card">
                <div className="staff-toolbar">
                    <div className="staff-search">
                        <input
                            type="search"
                            placeholder="Search by name, staff ID, phone, email or department"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                        />
                    </div>

                    <select
                        value={professionFilter}
                        onChange={(event) =>
                            setProfessionFilter(event.target.value)
                        }
                    >
                        <option value="All">All Professions</option>
                        <option value="Doctor">Doctor</option>
                        <option value="Billing Executive">Billing Executive</option>
                        <option value="Receptionist">Receptionist</option>
                    </select>
                </div>

                {loading ? (
                    <div className="empty-state" style={{ padding: "48px 0" }}>
                        <h3>Loading staff database...</h3>
                    </div>
                ) : filteredStaff.length === 0 ? (
                    <div className="empty-state">
                        <div className="empty-icon">ST</div>

                        <h3>No staff members found</h3>

                        <p>
                            Add hospital staff members to start managing the staff
                            directory.
                        </p>

                        <Link to="/add-staff" className="primary-button">
                            Add First Staff Member
                        </Link>
                    </div>
                ) : (
                    <div className="table-wrapper">
                        <table className="hospital-table staff-table">
                            <thead>
                                <tr>
                                    <th>Staff Member</th>
                                    <th>Profession</th>
                                    <th>Department</th>
                                    <th>Qualification</th>
                                    <th>Fee (₹)</th>
                                    <th>Contact</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredStaff.map((staff) => (
                                    <tr key={staff.id}>
                                        <td>
                                            <div className="staff-name-cell">
                                                <span className="staff-avatar">
                                                    {staff.name?.charAt(0)?.toUpperCase() || "S"}
                                                </span>

                                                <div>
                                                    <strong>{staff.name}</strong>
                                                    <small>{staff.staff_number}</small>
                                                </div>
                                            </div>
                                        </td>

                                        <td>
                                            <span className="profession-badge">
                                                {staff.profession}
                                            </span>
                                        </td>

                                        <td>{staff.department || "-"}</td>

                                        <td>{staff.qualification || "-"}</td>

                                        <td>
                                            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                                <span>₹{staff.consultation_fee || 500}</span>
                                                {userCanEditFee && staff.profession === "Doctor" && (
                                                    <button
                                                        type="button"
                                                        className="secondary-button"
                                                        style={{ padding: "2px 6px", fontSize: 10, background: "#fef3c7", color: "#92400e", borderColor: "#fde68a" }}
                                                        onClick={() => handleEditDoctorFee(staff)}
                                                        title="Administrator Edit Doctor Consultation Fee"
                                                    >
                                                        ✏️
                                                    </button>
                                                )}
                                            </div>
                                        </td>

                                        <td>
                                            <div className="staff-contact-cell">
                                                <span>{staff.mobile || staff.phone || "-"}</span>
                                                <small>{staff.email || "-"}</small>
                                            </div>
                                        </td>

                                        <td>
                                            <span
                                                className={`staff-status-badge ${staff.status === "Active"
                                                    ? "staff-status-active"
                                                    : "staff-status-inactive"
                                                    }`}
                                            >
                                                {staff.status}
                                            </span>
                                        </td>

                                        <td>
                                            <div className="staff-actions">
                                                <button
                                                    type="button"
                                                    className="staff-action-button edit-action"
                                                    onClick={() => handleEdit(staff.id)}
                                                >
                                                    Edit
                                                </button>

                                                <button
                                                    type="button"
                                                    className="staff-action-button delete-action"
                                                    onClick={() =>
                                                        setDeleteStaffId(staff.id)
                                                    }
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            <ConfirmModal
                open={!!deleteStaffId}
                title="Delete Staff Member?"
                message="This staff record will be removed permanently from the database."
                onCancel={() => setDeleteStaffId(null)}
                onConfirm={handleDelete}
                confirmLabel="Delete Staff"
                cancelLabel="Cancel"
            />
        </div>
    );
}