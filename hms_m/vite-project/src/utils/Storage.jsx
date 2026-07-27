const PATIENTS_KEY = "hospital_patients";
const VISITS_KEY = "hospital_visits";
const CONSULTATIONS_KEY = "hospital_consultations";
const ADMISSIONS_KEY = "hospital_admissions";
const BILLS_KEY = "hospital_bills";
const DISCHARGES_KEY = "hospital_discharges";
const STAFF_KEY = "hospital_staff";

function readStorage(key) {
    try {
        const storedValue = localStorage.getItem(key);
        if (!storedValue) return [];
        const parsedValue = JSON.parse(storedValue);
        return Array.isArray(parsedValue) ? parsedValue : [];
    } catch (error) {
        console.error(`Unable to read ${key}`, error);
        return [];
    }
}

function writeStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
        console.error(`Unable to write ${key}`, error);
    }
}

/**
 * Generate permanent UHID in HSP000001 format
 */
export function generatePermanentUHID() {
    const patients = readStorage(PATIENTS_KEY);
    let highest = 0;
    patients.forEach((p) => {
        const uhid = String(p.uhid || "");
        if (uhid.toUpperCase().startsWith("HSP")) {
            const num = parseInt(uhid.substring(3), 10);
            if (!isNaN(num) && num > highest) highest = num;
        }
    });
    return `HSP${String(highest + 1).padStart(6, "0")}`;
}

/**
 * Generate sequence IDs (OP000001, ER000001, IP000001, CON000001, BILL000001, DIS000001)
 */
export function generateSequenceID(key, prefix, fieldName = "id", digits = 6) {
    const items = readStorage(key);
    let highest = 0;
    items.forEach((item) => {
        const val = String(item[fieldName] || item.visitId || item.admissionId || item.billId || item.dischargeId || item.consultationId || "");
        if (val.toUpperCase().startsWith(prefix)) {
            const num = parseInt(val.substring(prefix.length), 10);
            if (!isNaN(num) && num > highest) highest = num;
        }
    });
    return `${prefix}${String(highest + 1).padStart(digits, "0")}`;
}

/* ======================================================
   PATIENT STORAGE (PERMANENT UHID RULE)
====================================================== */

export function getPatients() {
    return readStorage(PATIENTS_KEY);
}

export function getPatientById(patientId) {
    return getPatients().find((p) => String(p.id) === String(patientId) || String(p.uhid) === String(patientId));
}

export function findPatientByMobile(mobile) {
    if (!mobile) return null;
    const cleanMobile = String(mobile).trim();
    return getPatients().find((p) => String(p.mobile).trim() === cleanMobile) || null;
}

export function findPatientByUhid(uhid) {
    if (!uhid) return null;
    const cleanUhid = String(uhid).trim().toUpperCase();
    return getPatients().find((p) => String(p.uhid).trim().toUpperCase() === cleanUhid) || null;
}

export function searchPatients(query) {
    const q = String(query || "").trim().toLowerCase();
    if (!q) return [];
    return getPatients().filter((p) => {
        const full = `${p.firstName || ""} ${p.lastName || ""} ${p.name || ""}`.toLowerCase();
        return (
            String(p.uhid || "").toLowerCase().includes(q) ||
            String(p.mobile || "").toLowerCase().includes(q) ||
            full.includes(q)
        );
    });
}

/**
 * Register Patient - STRICT PERMANENT UHID ENFORCEMENT
 * If patient exists by mobile or UHID, DO NOT duplicate!
 */
export function savePatient(patientData) {
    const patients = getPatients();

    // Check if patient already exists by mobile number or UHID
    const existingByMobile = findPatientByMobile(patientData.mobile);
    const existingByUhid = findPatientByUhid(patientData.uhid);
    const existing = existingByMobile || existingByUhid;

    if (existing) {
        // DO NOT create another patient, DO NOT change UHID!
        return {
            isExisting: true,
            patient: existing,
            message: `Patient already registered with permanent UHID ${existing.uhid}`
        };
    }

    // New Patient Registration - Generate permanent UHID
    const uhid = generatePermanentUHID();
    const newPatient = {
        id: crypto.randomUUID ? crypto.randomUUID() : `pat-${Date.now()}`,
        uhid,
        firstName: patientData.firstName || "",
        lastName: patientData.lastName || "",
        name: patientData.name || `${patientData.firstName || ""} ${patientData.lastName || ""}`.trim(),
        dob: patientData.dob || "",
        age: patientData.age || "",
        gender: patientData.gender || "Male",
        mobile: String(patientData.mobile).trim(),
        email: patientData.email || "",
        bloodGroup: patientData.bloodGroup || "O+",
        aadhaar: patientData.aadhaar || "",
        address: patientData.address || "",
        emergencyContact: patientData.emergencyContact || "",
        insurance: patientData.insurance || "Self-pay",
        allergies: patientData.allergies || "",
        photo: patientData.photo || "",
        status: "Active Visit",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    writeStorage(PATIENTS_KEY, [newPatient, ...patients]);
    return {
        isExisting: false,
        patient: newPatient,
        message: `Registered new patient with Permanent UHID ${newPatient.uhid}`
    };
}

export function updatePatient(patientId, changes) {
    const patients = getPatients();
    const updated = patients.map((p) =>
        String(p.id) === String(patientId) || String(p.uhid) === String(patientId)
            ? { ...p, ...changes, updatedAt: new Date().toISOString() }
            : p
    );
    writeStorage(PATIENTS_KEY, updated);
    return updated.find((p) => String(p.id) === String(patientId) || String(p.uhid) === String(patientId));
}

export function deletePatient(patientId) {
    const patients = getPatients();
    const updated = patients.filter(
        (p) => String(p.id) !== String(patientId) && String(p.uhid) !== String(patientId)
    );
    writeStorage(PATIENTS_KEY, updated);
}

/* ======================================================
   VISIT STORAGE
====================================================== */

export function getVisits() {
    return readStorage(VISITS_KEY);
}

export function getVisitsByPatient(patientIdOrUhid) {
    return getVisits().filter(
        (v) => String(v.patientId) === String(patientIdOrUhid) || String(v.uhid) === String(patientIdOrUhid)
    );
}

export function saveVisit(visitData) {
    const visits = getVisits();
    const isEmergency = visitData.visitType === "Emergency" || visitData.patientType === "Emergency";
    const prefix = isEmergency ? "ER" : "OP";
    const visitId = generateSequenceID(VISITS_KEY, prefix, "visitId", 6);

    const newVisit = {
        id: crypto.randomUUID ? crypto.randomUUID() : `vis-${Date.now()}`,
        visitId,
        tokenNumber: visitId,
        uhid: visitData.uhid,
        patientId: visitData.patientId,
        patientName: visitData.patientName,
        visitType: isEmergency ? "Emergency" : (visitData.visitType || "OP"),
        doctor: visitData.doctor || visitData.assignedDoctor || "Dr. Sarah Jenkins",
        department: visitData.department || (isEmergency ? "Emergency Department" : "General Medicine"),
        visitReason: visitData.visitReason || visitData.emergencyCondition || "Routine Consultation",
        consultationFee: Number(visitData.consultationFee || 500),
        visitDate: new Date().toISOString(),
        status: isEmergency ? "Emergency Treatment" : "Waiting for Consultation",
        createdAt: new Date().toISOString(),
    };

    writeStorage(VISITS_KEY, [newVisit, ...visits]);

    // Update patient status to Active Visit under permanent UHID
    updatePatient(visitData.patientId || visitData.uhid, {
        status: "Active Visit",
        department: newVisit.department,
        assignedDoctor: newVisit.doctor,
        lastVisitId: visitId,
        tokenNumber: visitId
    });

    return newVisit;
}

/* ======================================================
   CONSULTATION STORAGE
====================================================== */

export function getConsultations() {
    return readStorage(CONSULTATIONS_KEY);
}

export function getConsultationsByPatient(patientIdOrUhid) {
    return getConsultations().filter(
        (c) => String(c.patientId) === String(patientIdOrUhid) || String(c.uhid) === String(patientIdOrUhid)
    );
}

export function getConsultationByPatient(patientIdOrUhid) {
    return getConsultationsByPatient(patientIdOrUhid)[0] || null;
}

export function saveConsultation(consultationData) {
    const consultations = getConsultations();
    const consultationId = generateSequenceID(CONSULTATIONS_KEY, "CON", "consultationId", 6);

    const newConsultation = {
        id: crypto.randomUUID ? crypto.randomUUID() : `cst-${Date.now()}`,
        consultationId,
        visitId: consultationData.visitId || "OP000001",
        uhid: consultationData.uhid,
        patientId: consultationData.patientId,
        patientName: consultationData.patientName,
        doctorName: consultationData.doctorName || consultationData.doctor,
        department: consultationData.department,
        temperature: consultationData.temperature || "",
        bloodPressure: consultationData.bloodPressure || "",
        pulse: consultationData.pulse || "",
        weight: consultationData.weight || "",
        symptoms: consultationData.symptoms || "",
        diagnosis: consultationData.diagnosis || "",
        prescription: consultationData.prescription || consultationData.doctorNotes || "",
        notes: consultationData.doctorNotes || consultationData.notes || "",
        createdAt: new Date().toISOString(),
    };

    writeStorage(CONSULTATIONS_KEY, [newConsultation, ...consultations]);

    updatePatient(consultationData.patientId || consultationData.uhid, {
        status: "Consultation Completed",
    });

    return newConsultation;
}

/* ======================================================
   ADMISSION STORAGE (IP000001)
====================================================== */

export function getAdmissions() {
    return readStorage(ADMISSIONS_KEY);
}

export function getAdmissionsByPatient(patientIdOrUhid) {
    return getAdmissions().filter(
        (a) => String(a.patientId) === String(patientIdOrUhid) || String(a.uhid) === String(patientIdOrUhid)
    );
}

export function saveAdmission(admissionData) {
    const admissions = getAdmissions();
    const admissionId = generateSequenceID(ADMISSIONS_KEY, "IP", "admissionId", 6);

    const newAdmission = {
        id: crypto.randomUUID ? crypto.randomUUID() : `adm-${Date.now()}`,
        admissionId,
        uhid: admissionData.uhid,
        visitId: admissionData.visitId || "OP000001",
        patientId: admissionData.patientId,
        patientName: admissionData.patientName,
        room: admissionData.room || "General Ward 2nd Floor",
        bed: admissionData.bed || "Bed #104",
        doctor: admissionData.doctor || "On-Call Specialist",
        admitDate: new Date().toISOString(),
        status: "Admitted",
        createdAt: new Date().toISOString(),
    };

    writeStorage(ADMISSIONS_KEY, [newAdmission, ...admissions]);

    updatePatient(admissionData.patientId || admissionData.uhid, {
        status: "Admitted",
    });

    return newAdmission;
}

/* ======================================================
   BILL STORAGE (BILL000001 & REC000001)
====================================================== */

export function getBills() {
    return readStorage(BILLS_KEY);
}

export function getBillsByPatient(patientIdOrUhid) {
    return getBills().filter(
        (b) => String(b.patientId) === String(patientIdOrUhid) || String(b.uhid) === String(patientIdOrUhid)
    );
}

export function getBillByPatient(patientIdOrUhid) {
    return getBillsByPatient(patientIdOrUhid)[0] || null;
}

export function saveBill(billData) {
    const bills = getBills();
    const billId = generateSequenceID(BILLS_KEY, "BILL", "billId", 6);
    const receiptId = generateSequenceID(BILLS_KEY, "REC", "receiptId", 6);

    const newBill = {
        id: crypto.randomUUID ? crypto.randomUUID() : `bil-${Date.now()}`,
        billId,
        receiptId,
        billNumber: billId,
        uhid: billData.uhid,
        visitId: billData.visitId || "OP000001",
        patientId: billData.patientId,
        patientName: billData.patientName,
        items: billData.items || [],
        subtotal: Number(billData.subtotal || 0),
        discountPercent: Number(billData.discountPercent || 0),
        discountAmount: Number(billData.discountAmount || 0),
        taxPercent: Number(billData.taxPercent || 0),
        taxAmount: Number(billData.taxAmount || 0),
        grandTotal: Number(billData.grandTotal || billData.totalAmount || 0),
        paymentMode: billData.paymentMode || billData.paymentMethod || "Cash",
        paymentStatus: billData.paymentStatus || "Paid",
        createdAt: new Date().toISOString(),
    };

    writeStorage(BILLS_KEY, [newBill, ...bills]);

    updatePatient(billData.patientId || billData.uhid, {
        status: billData.paymentStatus === "Paid" ? "Payment Completed" : "Payment Pending",
    });

    return newBill;
}

/* ======================================================
   DISCHARGE STORAGE (DIS000001)
====================================================== */

export function getDischarges() {
    return readStorage(DISCHARGES_KEY);
}

export function getDischargesByPatient(patientIdOrUhid) {
    return getDischarges().filter(
        (d) => String(d.patientId) === String(patientIdOrUhid) || String(d.uhid) === String(patientIdOrUhid)
    );
}

export function getDischargeByPatient(patientIdOrUhid) {
    return getDischargesByPatient(patientIdOrUhid)[0] || null;
}

export function saveDischarge(dischargeData) {
    const discharges = getDischarges();
    const dischargeId = generateSequenceID(DISCHARGES_KEY, "DIS", "dischargeId", 6);

    const newDischarge = {
        id: crypto.randomUUID ? crypto.randomUUID() : `dis-${Date.now()}`,
        dischargeId,
        admissionId: dischargeData.admissionId || "IP000001",
        visitId: dischargeData.visitId || "OP000001",
        uhid: dischargeData.uhid,
        patientId: dischargeData.patientId,
        patientName: dischargeData.patientName,
        dischargeDate: new Date().toISOString(),
        summary: dischargeData.instructions || dischargeData.summary || "Discharged in stable condition.",
        followUpDate: dischargeData.followUpDate || "",
        createdAt: new Date().toISOString(),
    };

    writeStorage(DISCHARGES_KEY, [newDischarge, ...discharges]);

    // Update active admission status in storage to "Discharged" to free up the bed
    const admissions = getAdmissions();
    const updatedAdmissions = admissions.map((adm) =>
        (String(adm.patientId) === String(dischargeData.patientId) || String(adm.uhid) === String(dischargeData.uhid)) && adm.status === "Admitted"
            ? { ...adm, status: "Discharged" }
            : adm
    );
    writeStorage(ADMISSIONS_KEY, updatedAdmissions);

    // Critical Business Rule: Patient status becomes "Discharged", but permanent patient record remains active for future visits!
    updatePatient(dischargeData.patientId || dischargeData.uhid, {
        status: "Discharged",
        followUpDate: dischargeData.followUpDate || "",
    });

    return newDischarge;
}

/* ======================================================
   STAFF STORAGE
====================================================== */

export function getStaff() {
    return readStorage(STAFF_KEY);
}

export function getStaffById(staffId) {
    return getStaff().find((s) => String(s.id) === String(staffId));
}

export function saveStaff(staffData) {
    const staffList = getStaff();
    const staffNumber = generateSequenceID(STAFF_KEY, "STF", "staffNumber", 5);

    const newStaff = {
        ...staffData,
        id: crypto.randomUUID ? crypto.randomUUID() : `stf-${Date.now()}`,
        staffNumber,
        status: staffData.status || "Active",
        createdAt: new Date().toISOString(),
    };

    writeStorage(STAFF_KEY, [newStaff, ...staffList]);
    return newStaff;
}

export function updateStaff(staffId, changes) {
    const staffList = getStaff();
    const updated = staffList.map((s) =>
        String(s.id) === String(staffId) ? { ...s, ...changes } : s
    );
    writeStorage(STAFF_KEY, updated);
    return updated.find((s) => String(s.id) === String(staffId));
}

export function deleteStaff(staffId) {
    const staffList = getStaff();
    const updated = staffList.filter((s) => String(s.id) !== String(staffId));
    writeStorage(STAFF_KEY, updated);
}

export function getDoctors() {
    return getStaff().filter(
        (s) => s.profession === "Doctor" && s.status === "Active"
    );
}

/* ======================================================
   PATIENT COMPLETE LIFECYCLE HISTORY BY UHID
====================================================== */

export function getPatientFullHistory(uhidOrId) {
    const patient = getPatientById(uhidOrId);
    if (!patient) return null;

    const uhid = patient.uhid;
    const visits = getVisitsByPatient(uhid);
    const consultations = getConsultationsByPatient(uhid);
    const admissions = getAdmissionsByPatient(uhid);
    const bills = getBillsByPatient(uhid);
    const discharges = getDischargesByPatient(uhid);

    return {
        patient,
        uhid,
        visits,
        consultations,
        admissions,
        bills,
        discharges
    };
}

/* ======================================================
   BACKUP & RESET UTILITIES
====================================================== */

export function clearHospitalData() {
    localStorage.removeItem(PATIENTS_KEY);
    localStorage.removeItem(VISITS_KEY);
    localStorage.removeItem(CONSULTATIONS_KEY);
    localStorage.removeItem(ADMISSIONS_KEY);
    localStorage.removeItem(BILLS_KEY);
    localStorage.removeItem(DISCHARGES_KEY);
    localStorage.removeItem(STAFF_KEY);
}

export function exportBackupData() {
    const backup = {
        patients: getPatients(),
        visits: getVisits(),
        consultations: getConsultations(),
        admissions: getAdmissions(),
        bills: getBills(),
        discharges: getDischarges(),
        staff: getStaff(),
        exportedAt: new Date().toISOString()
    };
    return JSON.stringify(backup, null, 2);
}

export function importBackupData(jsonString) {
    try {
        const data = JSON.parse(jsonString);
        if (data.patients) writeStorage(PATIENTS_KEY, data.patients);
        if (data.visits) writeStorage(VISITS_KEY, data.visits);
        if (data.consultations) writeStorage(CONSULTATIONS_KEY, data.consultations);
        if (data.admissions) writeStorage(ADMISSIONS_KEY, data.admissions);
        if (data.bills) writeStorage(BILLS_KEY, data.bills);
        if (data.discharges) writeStorage(DISCHARGES_KEY, data.discharges);
        if (data.staff) writeStorage(STAFF_KEY, data.staff);
        return true;
    } catch (err) {
        console.error("Failed to import backup", err);
        return false;
    }
}