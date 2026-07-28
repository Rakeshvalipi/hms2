import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../utils/api";
import { useToast } from "../context/ToastContext";

const availableServices = [
    {
        id: "pharmacy",
        name: "Prescription Medicines",
        department: "Pharmacy",
        description: "Routine prescription medications and pharmacy billing.",
        amount: 750,
    },
    {
        id: "laboratory",
        name: "Laboratory Diagnostic Tests",
        department: "Laboratory",
        description: "Blood CBC, Urine Analysis, Lipid Profile, Liver Panel.",
        amount: 1200,
    },
    {
        id: "radiology",
        name: "Radiology & Imaging",
        department: "Radiology",
        description: "X-Ray, Ultrasound, CT Scan, or MRI imaging.",
        amount: 2500,
    },
    {
        id: "admission",
        name: "IP Ward / Bed Admission",
        department: "Inpatient",
        description: "Inpatient bed allocation, nursing care & observation.",
        amount: 5000,
    },
];

export default function Services() {
    const { patientId: paramId } = useParams();
    const navigate = useNavigate();
    const showToast = useToast();

    const [patientsList, setPatientsList] = useState([]);
    const [selectedPatientId, setSelectedPatientId] = useState(paramId || "");
    const [patient, setPatient] = useState(null);
    const [selectedServices, setSelectedServices] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api.patients.list()
            .then((data) => {
                const list = Array.isArray(data) ? data : [];
                setPatientsList(list);
                if (!selectedPatientId && list.length > 0) {
                    setSelectedPatientId(list[0].id);
                }
            })
            .catch(() => setPatientsList([]))
            .finally(() => setLoading(false));
    }, []);

    useEffect(() => {
        if (selectedPatientId && patientsList.length > 0) {
            const found = patientsList.find((p) => String(p.id) === String(selectedPatientId));
            setPatient(found || null);
            if (found && found.selectedServices) {
                setSelectedServices(found.selectedServices);
            }
        }
    }, [selectedPatientId, patientsList]);

    const toggleService = (service) => {
        setSelectedServices((prev) => {
            const exists = prev.some((item) => item.id === service.id);
            if (exists) return prev.filter((item) => item.id !== service.id);
            return [...prev, service];
        });
    };

    const continueToBilling = () => {
        if (!patient) return;
        if (selectedServices.length === 0) {
            showToast("Select at least one service before continuing.", "error");
            return;
        }

        const hasAdmission = selectedServices.some((service) => service.id === "admission");

        updatePatient(patient.id, {
            selectedServices,
            status: hasAdmission ? "Admitted" : "Services Selected",
        });

        showToast("Recommended services updated!", "success");
        navigate(`/billing/${patient.id}`);
    };

    if (patientsList.length === 0) {
        return (
            <div className="empty-state" style={{ textAlign: "center", padding: "48px 0" }}>
                <h2>No Patients Registered</h2>
                <button type="button" className="primary-button" onClick={() => navigate("/patient-registration")}>
                    + Register Patient
                </button>
            </div>
        );
    }

    return (
        <div className="services-page">
            <div className="page-heading">
                <div>
                    <span className="page-label">Treatment Diagnostics</span>
                    <h2>Order Services & Tests</h2>
                    <p>Select recommended diagnostic tests, medicines, or inpatient room admission.</p>
                </div>

                {/* Patient selection dropdown */}
                <div style={{ minWidth: 260 }}>
                    <label style={{ fontSize: 12, fontWeight: 700, display: "block", marginBottom: 4 }}>Select Patient</label>
                    <select
                        value={selectedPatientId}
                        onChange={(e) => setSelectedPatientId(e.target.value)}
                        style={{ background: "#fff", fontWeight: 600 }}
                    >
                        {patientsList.map((p) => (
                            <option key={p.id} value={p.id}>
                                {p.firstName} {p.lastName} ({p.uhid})
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {patient && (
                <>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 16, marginBottom: 24 }}>
                        {availableServices.map((service) => {
                            const isSelected = selectedServices.some((item) => item.id === service.id);
                            return (
                                <button
                                    type="button"
                                    key={service.id}
                                    className={`content-card ${isSelected ? "service-selected" : ""}`}
                                    onClick={() => toggleService(service)}
                                    style={{
                                        textAlign: "left",
                                        border: isSelected ? "2px solid var(--primary)" : "1px solid var(--border)",
                                        background: isSelected ? "var(--primary-light)" : "var(--surface)",
                                        transition: "0.2s ease"
                                    }}
                                >
                                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                                        <span style={{ fontSize: 11, fontWeight: 800, color: "var(--primary)", uppercase: true }}>
                                            {service.department}
                                        </span>
                                        <span style={{ fontWeight: 800, color: isSelected ? "var(--primary)" : "var(--muted)" }}>
                                            {isSelected ? "✓ Selected" : "+ Add"}
                                        </span>
                                    </div>
                                    <h3 style={{ margin: "4px 0" }}>{service.name}</h3>
                                    <p style={{ color: "var(--muted)", fontSize: 13, margin: "4px 0 12px" }}>{service.description}</p>
                                    <strong style={{ fontSize: 18, color: "var(--text)" }}>₹{service.amount.toLocaleString()}</strong>
                                </button>
                            );
                        })}
                    </div>

                    <div className="content-card selection-summary" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <div>
                            <span>Selected Services ({selectedServices.length})</span>
                            <strong style={{ display: "block", fontSize: 22 }}>
                                ₹{selectedServices.reduce((acc, s) => acc + s.amount, 0).toLocaleString()}
                            </strong>
                        </div>

                        <button type="button" className="primary-button" onClick={continueToBilling}>
                            Proceed to Billing & Invoice →
                        </button>
                    </div>
                </>
            )}
        </div>
    );
}