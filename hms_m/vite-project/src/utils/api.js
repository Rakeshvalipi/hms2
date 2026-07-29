const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api";

function formatErrorResponse(response, data) {
    if (data && typeof data === "object") {
        if (Array.isArray(data.detail)) {
            return data.detail.map((item) => item.msg || item).join("; ");
        }
        if (data.detail) {
            return typeof data.detail === "string" ? data.detail : JSON.stringify(data.detail);
        }
    }
    return response.statusText || "Unknown API error";
}

async function request(path, options = {}) {
    const url = `${API_BASE_URL}${path}`;
    const headers = {
        "Content-Type": "application/json",
        ...(options.headers || {}),
    };

    const requestOptions = {
        method: options.method || "GET",
        headers,
    };

    if (options.body !== undefined) {
        requestOptions.body = JSON.stringify(options.body);
    }

    const response = await fetch(url, requestOptions);
    const text = await response.text();
    let data = null;
    if (text) {
        try {
            data = JSON.parse(text);
        } catch {
            data = text;
        }
    }

    if (!response.ok) {
        throw new Error(formatErrorResponse(response, data));
    }

    return data;
}

function computeAge(dateValue) {
    if (!dateValue) return "";
    const dob = new Date(dateValue);
    if (Number.isNaN(dob.getTime())) return "";
    const ageMs = Date.now() - dob.getTime();
    return Math.floor(ageMs / (1000 * 60 * 60 * 24 * 365.25));
}

function normalizePatient(patient, overrideToken) {
    if (!patient) return null;
    const firstName = patient.name || "";
    const lastName = patient.last_name || "";
    const opToken = overrideToken || patient.token_number || patient.tokenNumber || patient.visit_number || patient.visit_id || (patient.id ? `OP-${String(patient.id).padStart(3, "0")}` : "OP-001");

    const isEmergency =
        patient.patient_type === "Emergency" ||
        patient.patientType === "Emergency" ||
        patient.status === "Emergency" ||
        (patient.department && String(patient.department).toLowerCase().includes("emergency"));

    return {
        ...patient,
        firstName,
        lastName,
        name: patient.name || `${firstName} ${lastName}`.trim(),
        patientNumber: patient.patient_number,
        tokenNumber: isEmergency ? (opToken.startsWith("ER-") ? opToken : opToken.replace("OP-", "ER-")) : opToken,
        visitId: isEmergency ? (opToken.startsWith("ER-") ? opToken : opToken.replace("OP-", "ER-")) : opToken,
        visitNumber: isEmergency ? (opToken.startsWith("ER-") ? opToken : opToken.replace("OP-", "ER-")) : opToken,
        uhid: patient.uhid || patient.patient_number,
        bloodGroup: patient.blood_group,
        dateOfBirth: patient.date_of_birth,
        aadhaar: patient.aadhaar,
        insurance: patient.insurance,
        allergies: patient.allergies,
        existingDiseases: patient.existing_diseases,
        photo: patient.photo,
        emergencyContact: patient.emergency_contact_name,
        emergencyContactMobile: patient.emergency_contact_mobile,
        address: patient.address,
        status: isEmergency ? "Emergency" : (patient.status === "ACTIVE" ? "Active Visit" : (patient.status || "Active Visit")),
        patientType: isEmergency ? "Emergency" : (patient.patient_type || patient.patientType || "Regular"),
        age: patient.age || computeAge(patient.date_of_birth) || 30,
        department: patient.department || (isEmergency ? "Emergency Department" : "General Medicine"),
        assignedDoctor: patient.assigned_doctor || patient.doctor || "Dr. Sarah Jenkins",
        createdAt: patient.created_at,
        updatedAt: patient.updated_at,
    };
}

function normalizePatientList(rawList) {
    if (!Array.isArray(rawList)) return [];

    // Sort ascending by ID / registration time
    const sorted = [...rawList].sort((a, b) => (a.id || 0) - (b.id || 0));

    // Group patients by 24h registration date string (YYYY-MM-DD)
    const groupedByDate = {};
    sorted.forEach((p) => {
        const dateKey = p.created_at ? new Date(p.created_at).toISOString().split("T")[0] : "today";
        if (!groupedByDate[dateKey]) groupedByDate[dateKey] = [];
        groupedByDate[dateKey].push(p);
    });

    // Assign daily sequence OP-001, OP-002, OP-003... per 24-hour day
    const tokenMap = new Map();
    Object.values(groupedByDate).forEach((dayPatients) => {
        dayPatients.forEach((p, index) => {
            const dailyOpToken = p.token_number || `OP-${String(index + 1).padStart(3, "0")}`;
            tokenMap.set(p.id, dailyOpToken);
        });
    });

    return rawList.map((p) => normalizePatient(p, tokenMap.get(p.id)));
}

function normalizeDoctor(doctor) {
    if (!doctor) return null;
    const firstName = doctor.name || "";
    const lastName = doctor.last_name || "";
    return {
        ...doctor,
        firstName,
        lastName,
        name: doctor.displayName || doctor.name || `${firstName} ${lastName}`.trim() || doctor.doctor_code || "Doctor",
        displayName: doctor.displayName || doctor.name || `${firstName} ${lastName}`.trim() || doctor.doctor_code || "Doctor",
    };
}

function normalizeBill(bill) {
    if (!bill) return null;
    return {
        ...bill,
        billNumber: bill.bill_number,
        receiptId: bill.receipt_id,
        totalAmount: bill.total_amount || bill.grand_total,
        grandTotal: bill.grand_total || bill.total_amount,
        consultationFee: bill.consultation_fee,
        roomCharges: bill.room_charges,
        medicineCharges: bill.medicine_charges,
        otherCharges: bill.other_charges,
        paymentStatus: bill.payment_status,
        billDate: bill.bill_date,
        createdAt: bill.created_at || bill.bill_date,
        updatedAt: bill.updated_at,
    };
}

function normalizeAppointment(appointment) {
    if (!appointment) return null;
    return {
        ...appointment,
        appointmentNumber: appointment.appointment_number,
        appointmentDate: appointment.appointment_date,
        appointmentTime: appointment.appointment_time,
        doctorName: appointment.doctor_name,
        patientName: appointment.patient_name,
        patientType: appointment.patient_type,
        createdAt: appointment.created_at,
        updatedAt: appointment.updated_at,
    };
}

export const api = {
    patients: {
        getNextId: async () => request("/patients/next-id"),
        list: async (search) => {
            const query = search ? `?search=${encodeURIComponent(search)}` : "";
            const result = await request(`/patients/${query}`);
            return normalizePatientList(result);
        },
        get: async (id) => {
            const result = await request(`/patients/${id}`);
            return normalizePatient(result);
        },
        getHistory: async (id) => request(`/patients/${id}/history`),
        create: async (patientData) => {
            const result = await request("/patients/", {
                method: "POST",
                body: patientData,
            });
            return normalizePatient(result);
        },
        update: async (patientId, changes) => {
            const result = await request(`/patients/${patientId}`, {
                method: "PUT",
                body: changes,
            });
            return normalizePatient(result);
        },
        delete: async (patientId) => request(`/patients/${patientId}`, { method: "DELETE" }),
    },
    consultations: {
        list: async (patientId) => {
            const query = patientId ? `?patient_id=${patientId}` : "";
            return request(`/consultations/${query}`);
        },
        getByPatient: async (patientId) => request(`/consultations/patient/${patientId}`),
        create: async (data) => request("/consultations/", { method: "POST", body: data }),
    },
    discharges: {
        list: async (patientId) => {
            const query = patientId ? `?patient_id=${patientId}` : "";
            return request(`/discharges/${query}`);
        },
        getByPatient: async (patientId) => request(`/discharges/patient/${patientId}`),
        create: async (data) => request("/discharges/", { method: "POST", body: data }),
    },
    doctors: {
        list: async () => {
            const result = await request("/doctors/");
            return Array.isArray(result) ? result.map(normalizeDoctor) : [];
        },
        get: async (doctorId) => {
            const result = await request(`/doctors/${doctorId}`);
            return normalizeDoctor(result);
        },
    },
    staff: {
        list: async (profession) => {
            const query = profession ? `?profession=${encodeURIComponent(profession)}` : "";
            return request(`/staff/${query}`);
        },
        create: async (data) => request("/staff/", { method: "POST", body: data }),
        update: async (staffId, data) => request(`/staff/${staffId}`, { method: "PUT", body: data }),
        delete: async (staffId) => request(`/staff/${staffId}`, { method: "DELETE" }),
    },
    bills: {
        list: async () => {
            const result = await request("/bills/");
            return Array.isArray(result) ? result.map(normalizeBill) : [];
        },
        get: async (billId) => {
            const result = await request(`/bills/${billId}`);
            return normalizeBill(result);
        },
        create: async (billData) => {
            const result = await request("/bills/", {
                method: "POST",
                body: billData,
            });
            return normalizeBill(result);
        },
    },
    appointments: {
        list: async (search) => {
            const query = search ? `?search=${encodeURIComponent(search)}` : "";
            const result = await request(`/appointments/${query}`);
            return Array.isArray(result) ? result.map(normalizeAppointment) : [];
        },
        get: async (appointmentId) => {
            const result = await request(`/appointments/${appointmentId}`);
            return normalizeAppointment(result);
        },
        create: async (appointmentData) => {
            const result = await request("/appointments/", {
                method: "POST",
                body: appointmentData,
            });
            return normalizeAppointment(result);
        },
    },
    admissions: {
        list: async () => request("/admissions/"),
        get: async (id) => request(`/admissions/${id}`),
        create: async (payload) => request("/admissions/", { method: "POST", body: payload }),
        update: async (id, payload) => request(`/admissions/${id}`, { method: "PUT", body: payload }),
        delete: async (id) => request(`/admissions/${id}`, { method: "DELETE" }),
    },
    radiology: {
        list: async (patientId) => {
            try {
                const query = patientId ? `?patient_id=${patientId}` : "";
                const data = await request(`/radiology/${query}`);
                return Array.isArray(data) ? data : [];
            } catch (err) {
                const stored = JSON.parse(localStorage.getItem("hospital_radiology_reports") || "[]");
                return patientId ? stored.filter(r => String(r.patient_id || r.patientId) === String(patientId)) : stored;
            }
        },
        create: async (data) => {
            try {
                return await request("/radiology/", { method: "POST", body: data });
            } catch (err) {
                const stored = JSON.parse(localStorage.getItem("hospital_radiology_reports") || "[]");
                const newReport = { ...data, id: Date.now(), created_at: new Date().toISOString() };
                stored.unshift(newReport);
                localStorage.setItem("hospital_radiology_reports", JSON.stringify(stored));
                return newReport;
            }
        },
        update: async (id, data) => {
            try {
                return await request(`/radiology/${id}`, { method: "PUT", body: data });
            } catch (err) {
                const stored = JSON.parse(localStorage.getItem("hospital_radiology_reports") || "[]");
                const updated = stored.map(r => String(r.id) === String(id) ? { ...r, ...data } : r);
                localStorage.setItem("hospital_radiology_reports", JSON.stringify(updated));
                return data;
            }
        }
    },
    auth: {
        login: async (payload) => request("/auth/login", { method: "POST", body: payload }),
        register: async (payload) => request("/auth/register", { method: "POST", body: payload }),
        adminLogin: async (payload) => request("/auth/admin/login", { method: "POST", body: payload }),
    },
};
