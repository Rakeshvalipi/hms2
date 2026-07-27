import React, { useEffect, useState } from "react";
import {
    useNavigate,
    useSearchParams,
} from "react-router-dom";
import {
    getStaffById,
    saveStaff,
    updateStaff,
} from "../utils/Storage";
import { api } from "../utils/api";

const initialFormData = {
    name: "",
    phone: "",
    email: "",
    gender: "",
    profession: "",
    department: "",
    qualification: "",
    experience: "",
    diseasesTreated: [],
    registrationNumber: "",
    address: "",
    joiningDate: "",
    consultationFee: "",
    status: "Active",
};

const diseaseOptions = {
    "General Medicine": [
        "Fever",
        "Cold and Cough",
        "Diabetes",
        "Blood Pressure",
        "General Health Problems",
    ],

    Cardiology: [
        "Heart Disease",
        "Chest Pain",
        "Heart Attack",
        "High Blood Pressure",
    ],

    Orthopedics: [
        "Bone Fracture",
        "Joint Pain",
        "Back Pain",
        "Arthritis",
    ],

    Pediatrics: [
        "Child Fever",
        "Child Infections",
        "Vaccination",
        "Growth Problems",
    ],

    Neurology: [
        "Migraine",
        "Stroke",
        "Epilepsy",
        "Nerve Problems",
    ],

    Gynecology: [
        "Pregnancy Care",
        "Women Health",
        "Menstrual Problems",
        "Infertility",
    ],

    Dermatology: [
        "Skin Allergy",
        "Acne",
        "Hair Loss",
        "Skin Infection",
    ],

    ENT: [
        "Ear Pain",
        "Throat Infection",
        "Hearing Problem",
        "Sinus",
    ],

    Emergency: [
        "Accident",
        "Severe Bleeding",
        "Heart Attack",
        "Breathing Difficulty",
        "Critical Condition",
    ],

    Laboratory: [
        "Blood Test",
        "Urine Test",
        "Diagnostic Test",
    ],

    Radiology: [
        "X-Ray",
        "CT Scan",
        "MRI",
        "Ultrasound",
    ],

    Pharmacy: [
        "Medicine Dispensing",
        "Prescription Review",
    ],

    Administration: [
        "Hospital Administration",
        "Staff Management",
    ],
};

export default function AddStaff() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const editId = searchParams.get("edit");

    const [formData, setFormData] =
        useState(initialFormData);

    const [errorMessage, setErrorMessage] =
        useState("");

    const [successMessage, setSuccessMessage] =
        useState("");

    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!editId) {
            setFormData(initialFormData);
            return;
        }

        const existingStaff = getStaffById(editId);

        if (!existingStaff) {
            setErrorMessage("Staff member not found.");
            return;
        }

        setFormData({
            ...initialFormData,
            ...existingStaff,
            diseasesTreated:
                existingStaff.diseasesTreated || [],
        });
    }, [editId]);

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    const handleProfessionChange = (event) => {
        const profession = event.target.value;

        setFormData((previous) => ({
            ...previous,
            profession,
            diseasesTreated:
                profession === "Doctor"
                    ? previous.diseasesTreated
                    : [],
            consultationFee:
                profession === "Doctor"
                    ? previous.consultationFee
                    : "",
        }));
    };

    const handleDepartmentChange = (event) => {
        const department = event.target.value;

        setFormData((previous) => ({
            ...previous,
            department,
            diseasesTreated: [],
        }));
    };

    const handleDiseaseChange = (event) => {
        const { value, checked } = event.target;

        setFormData((previous) => {
            const existingDiseases =
                previous.diseasesTreated || [];

            return {
                ...previous,
                diseasesTreated: checked
                    ? [...existingDiseases, value]
                    : existingDiseases.filter(
                        (disease) => disease !== value
                    ),
            };
        });
    };

    const validateForm = () => {
        if (!formData.name.trim()) {
            return "Staff name is required.";
        }

        if (!/^\d{10}$/.test(formData.phone)) {
            return "Phone number must contain exactly 10 digits.";
        }

        if (!formData.email.trim()) {
            return "Email address is required.";
        }

        if (!formData.profession) {
            return "Please select a profession.";
        }

        if (!formData.department) {
            return "Please select a department.";
        }

        if (
            formData.profession === "Doctor" &&
            formData.diseasesTreated.length === 0
        ) {
            return "Select at least one disease or specialization.";
        }

        return "";
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        const validationError = validateForm();

        if (validationError) {
            setErrorMessage(validationError);
            setSuccessMessage("");
            return;
        }

        try {
            setSaving(true);
            setErrorMessage("");

            await api.staff.create({
                name: formData.name,
                profession: formData.profession,
                department: formData.department,
                mobile: formData.phone,
                email: formData.email,
                qualification: formData.qualification,
                consultation_fee: Number(formData.consultationFee || 500),
                status: formData.status || "Active",
            });

            setSuccessMessage(
                editId ? "Staff details updated successfully." : "Staff member added successfully."
            );

            setTimeout(() => {
                navigate("/staff-dashboard");
            }, 700);
        } catch (error) {
            console.error(error);
            setErrorMessage(error?.message || "Unable to save staff details.");
        } finally {
            setSaving(false);
        }
    };

    const availableDiseases =
        diseaseOptions[formData.department] || [];

    return (
        <div className="add-staff-page">
            <div className="page-heading">
                <div>
                    <span className="page-label">
                        Staff management
                    </span>

                    <h2>
                        {editId
                            ? "Edit Staff Member"
                            : "Add Staff Member"}
                    </h2>

                    <p>
                        Enter personal, professional and medical
                        specialization details.
                    </p>
                </div>

                <button
                    type="button"
                    className="secondary-button"
                    onClick={() => navigate("/staff-dashboard")}
                >
                    Back to Staff Dashboard
                </button>
            </div>

            {errorMessage && (
                <div className="error-message">
                    {errorMessage}
                </div>
            )}

            {successMessage && (
                <div className="success-message">
                    {successMessage}
                </div>
            )}

            <form
                className="hospital-form"
                onSubmit={handleSubmit}
            >
                <section className="form-section">
                    <div className="section-heading">
                        <div>
                            <span className="section-label">
                                Basic information
                            </span>

                            <h2>Personal Details</h2>
                        </div>
                    </div>

                    <div className="form-grid">
                        <div className="form-group">
                            <label htmlFor="name">
                                Full Name <span>*</span>
                            </label>

                            <input
                                id="name"
                                name="name"
                                type="text"
                                placeholder="Enter staff full name"
                                value={formData.name}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="phone">
                                Phone Number <span>*</span>
                            </label>

                            <input
                                id="phone"
                                name="phone"
                                type="tel"
                                maxLength="10"
                                placeholder="Enter 10-digit phone number"
                                value={formData.phone}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="email">
                                Email <span>*</span>
                            </label>

                            <input
                                id="email"
                                name="email"
                                type="email"
                                placeholder="Enter email address"
                                value={formData.email}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="gender">
                                Gender
                            </label>

                            <select
                                id="gender"
                                name="gender"
                                value={formData.gender}
                                onChange={handleChange}
                            >
                                <option value="">
                                    Select gender
                                </option>
                                <option value="Male">
                                    Male
                                </option>
                                <option value="Female">
                                    Female
                                </option>
                                <option value="Other">
                                    Other
                                </option>
                            </select>
                        </div>

                        <div className="form-group form-group-full">
                            <label htmlFor="address">
                                Address
                            </label>

                            <textarea
                                id="address"
                                name="address"
                                rows="3"
                                placeholder="Enter staff address"
                                value={formData.address}
                                onChange={handleChange}
                            />
                        </div>
                    </div>
                </section>

                <section className="form-section">
                    <div className="section-heading">
                        <div>
                            <span className="section-label">
                                Professional information
                            </span>

                            <h2>Professional Details</h2>
                        </div>
                    </div>

                    <div className="form-grid">
                        <div className="form-group">
                            <label htmlFor="profession">
                                Profession <span>*</span>
                            </label>

                            <select
                                id="profession"
                                name="profession"
                                value={formData.profession}
                                onChange={handleProfessionChange}
                                required
                            >
                                <option value="">
                                    Select profession
                                </option>
                                <option value="Doctor">
                                    Doctor
                                </option>
                                <option value="Nurse">
                                    Nurse
                                </option>
                                <option value="Receptionist">
                                    Receptionist
                                </option>
                                <option value="Pharmacist">
                                    Pharmacist
                                </option>
                                <option value="Lab Technician">
                                    Lab Technician
                                </option>
                                <option value="Radiologist">
                                    Radiologist
                                </option>
                                <option value="Billing Executive">
                                    Billing Executive
                                </option>
                                <option value="Administrator">
                                    Administrator
                                </option>
                                <option value="Ward Assistant">
                                    Ward Assistant
                                </option>
                            </select>
                        </div>

                        <div className="form-group">
                            <label htmlFor="department">
                                Department <span>*</span>
                            </label>

                            <select
                                id="department"
                                name="department"
                                value={formData.department}
                                onChange={handleDepartmentChange}
                                required
                            >
                                <option value="">
                                    Select department
                                </option>
                                <option value="General Medicine">
                                    General Medicine
                                </option>
                                <option value="Cardiology">
                                    Cardiology
                                </option>
                                <option value="Orthopedics">
                                    Orthopedics
                                </option>
                                <option value="Pediatrics">
                                    Pediatrics
                                </option>
                                <option value="Neurology">
                                    Neurology
                                </option>
                                <option value="Gynecology">
                                    Gynecology
                                </option>
                                <option value="Dermatology">
                                    Dermatology
                                </option>
                                <option value="ENT">
                                    ENT
                                </option>
                                <option value="Emergency">
                                    Emergency
                                </option>
                                <option value="Laboratory">
                                    Laboratory
                                </option>
                                <option value="Radiology">
                                    Radiology
                                </option>
                                <option value="Pharmacy">
                                    Pharmacy
                                </option>
                                <option value="Administration">
                                    Administration
                                </option>
                            </select>
                        </div>

                        <div className="form-group">
                            <label htmlFor="qualification">
                                Qualification
                            </label>

                            <input
                                id="qualification"
                                name="qualification"
                                type="text"
                                placeholder="Example: MBBS, MD, B.Sc Nursing"
                                value={formData.qualification}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="experience">
                                Experience
                            </label>

                            <input
                                id="experience"
                                name="experience"
                                type="number"
                                min="0"
                                placeholder="Experience in years"
                                value={formData.experience}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="registrationNumber">
                                Registration Number
                            </label>

                            <input
                                id="registrationNumber"
                                name="registrationNumber"
                                type="text"
                                placeholder="Medical registration number"
                                value={formData.registrationNumber}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="joiningDate">
                                Joining Date
                            </label>

                            <input
                                id="joiningDate"
                                name="joiningDate"
                                type="date"
                                value={formData.joiningDate}
                                onChange={handleChange}
                            />
                        </div>

                        {formData.profession === "Doctor" && (
                            <div className="form-group">
                                <label htmlFor="consultationFee">
                                    Consultation Fee
                                </label>

                                <input
                                    id="consultationFee"
                                    name="consultationFee"
                                    type="number"
                                    min="0"
                                    placeholder="Enter consultation fee"
                                    value={formData.consultationFee}
                                    onChange={handleChange}
                                />
                            </div>
                        )}

                        <div className="form-group">
                            <label htmlFor="status">
                                Status
                            </label>

                            <select
                                id="status"
                                name="status"
                                value={formData.status}
                                onChange={handleChange}
                            >
                                <option value="Active">
                                    Active
                                </option>
                                <option value="Inactive">
                                    Inactive
                                </option>
                                <option value="On Leave">
                                    On Leave
                                </option>
                            </select>
                        </div>
                    </div>
                </section>

                {formData.profession === "Doctor" &&
                    formData.department && (
                        <section className="form-section">
                            <div className="section-heading">
                                <div>
                                    <span className="section-label">
                                        Medical specialization
                                    </span>

                                    <h2>
                                        Related Diseases Treated
                                    </h2>
                                </div>
                            </div>

                            {availableDiseases.length === 0 ? (
                                <p className="no-disease-message">
                                    No disease options are available for this
                                    department.
                                </p>
                            ) : (
                                <div className="disease-checkbox-grid">
                                    {availableDiseases.map((disease) => (
                                        <label
                                            key={disease}
                                            className={`disease-checkbox-card ${formData.diseasesTreated.includes(
                                                disease
                                            )
                                                ? "disease-selected"
                                                : ""
                                                }`}
                                        >
                                            <input
                                                type="checkbox"
                                                value={disease}
                                                checked={formData.diseasesTreated.includes(
                                                    disease
                                                )}
                                                onChange={handleDiseaseChange}
                                            />

                                            <span>{disease}</span>
                                        </label>
                                    ))}
                                </div>
                            )}
                        </section>
                    )}

                <div className="form-actions">
                    <button
                        type="button"
                        className="secondary-button"
                        onClick={() => navigate("/staff-dashboard")}
                        disabled={saving}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="primary-button"
                        disabled={saving}
                    >
                        {saving
                            ? "Saving..."
                            : editId
                                ? "Update Staff"
                                : "Save Staff"}
                    </button>
                </div>
            </form>
        </div>
    );
}