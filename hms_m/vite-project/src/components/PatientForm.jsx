export default function PatientForm({
    formData,
    setFormData,
    patientType,
    onSubmit,
    submitLabel,
}) {
    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    return (
        <form className="hospital-form" onSubmit={onSubmit}>
            <div className="form-section">
                <div className="section-heading">
                    <div>
                        <span className="section-label">Patient information</span>
                        <h2>Basic Details</h2>
                    </div>
                </div>

                <div className="form-grid">
                    <div className="form-group">
                        <label htmlFor="firstName">
                            First Name <span>*</span>
                        </label>

                        <input
                            id="firstName"
                            name="firstName"
                            type="text"
                            value={formData.firstName}
                            onChange={handleChange}
                            placeholder="Enter first name"
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="lastName">
                            Last Name <span>*</span>
                        </label>

                        <input
                            id="lastName"
                            name="lastName"
                            type="text"
                            value={formData.lastName}
                            onChange={handleChange}
                            placeholder="Enter last name"
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="age">
                            Age <span>*</span>
                        </label>

                        <input
                            id="age"
                            name="age"
                            type="number"
                            min="0"
                            max="120"
                            value={formData.age}
                            onChange={handleChange}
                            placeholder="Enter age"
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="gender">
                            Gender <span>*</span>
                        </label>

                        <select
                            id="gender"
                            name="gender"
                            value={formData.gender}
                            onChange={handleChange}
                            required
                        >
                            <option value="">Select gender</option>
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                            <option value="Other">Other</option>
                        </select>
                    </div>

                    <div className="form-group">
                        <label htmlFor="mobile">
                            Mobile Number <span>*</span>
                        </label>

                        <input
                            id="mobile"
                            name="mobile"
                            type="tel"
                            maxLength="10"
                            pattern="[0-9]{10}"
                            value={formData.mobile}
                            onChange={handleChange}
                            placeholder="10-digit mobile number"
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="bloodGroup">Blood Group</label>

                        <select
                            id="bloodGroup"
                            name="bloodGroup"
                            value={formData.bloodGroup}
                            onChange={handleChange}
                        >
                            <option value="">Select blood group</option>
                            <option value="A+">A+</option>
                            <option value="A-">A-</option>
                            <option value="B+">B+</option>
                            <option value="B-">B-</option>
                            <option value="AB+">AB+</option>
                            <option value="AB-">AB-</option>
                            <option value="O+">O+</option>
                            <option value="O-">O-</option>
                        </select>
                    </div>

                    <div className="form-group">
                        <label htmlFor="emergencyContact">
                            Emergency Contact
                        </label>

                        <input
                            id="emergencyContact"
                            name="emergencyContact"
                            type="tel"
                            value={formData.emergencyContact}
                            onChange={handleChange}
                            placeholder="Emergency contact number"
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="address">Address</label>

                        <input
                            id="address"
                            name="address"
                            type="text"
                            value={formData.address}
                            onChange={handleChange}
                            placeholder="Enter patient address"
                        />
                    </div>
                </div>
            </div>

            {patientType === "Regular" && (
                <div className="form-section">
                    <div className="section-heading">
                        <div>
                            <span className="section-label">OP details</span>
                            <h2>Appointment Information</h2>
                        </div>
                    </div>

                    <div className="form-grid">
                        <div className="form-group">
                            <label htmlFor="department">
                                Department <span>*</span>
                            </label>

                            <select
                                id="department"
                                name="department"
                                value={formData.department}
                                onChange={handleChange}
                                required
                            >
                                <option value="">Select department</option>
                                <option value="General Medicine">
                                    General Medicine
                                </option>
                                <option value="Cardiology">Cardiology</option>
                                <option value="Orthopedics">Orthopedics</option>
                                <option value="Pediatrics">Pediatrics</option>
                                <option value="Neurology">Neurology</option>
                                <option value="Gynecology">Gynecology</option>
                                <option value="Dermatology">Dermatology</option>
                                <option value="ENT">ENT</option>
                            </select>
                        </div>

                        <div className="form-group">
                            <label htmlFor="doctor">
                                Doctor <span>*</span>
                            </label>

                            <select
                                id="doctor"
                                name="doctor"
                                value={formData.doctor}
                                onChange={handleChange}
                                required
                            >
                                <option value="">Select doctor</option>
                                <option value="Dr. Anil Kumar">
                                    Dr. Anil Kumar
                                </option>
                                <option value="Dr. Priya Sharma">
                                    Dr. Priya Sharma
                                </option>
                                <option value="Dr. Ravi Teja">
                                    Dr. Ravi Teja
                                </option>
                                <option value="Dr. Sravani Reddy">
                                    Dr. Sravani Reddy
                                </option>
                            </select>
                        </div>

                        <div className="form-group">
                            <label htmlFor="visitReason">
                                Reason for Visit <span>*</span>
                            </label>

                            <input
                                id="visitReason"
                                name="visitReason"
                                type="text"
                                value={formData.visitReason}
                                onChange={handleChange}
                                placeholder="Describe the health problem"
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="consultationFee">
                                Consultation Fee
                            </label>

                            <input
                                id="consultationFee"
                                name="consultationFee"
                                type="number"
                                value={formData.consultationFee}
                                onChange={handleChange}
                                readOnly
                            />
                        </div>
                    </div>
                </div>
            )}

            {patientType === "Emergency" && (
                <div className="form-section emergency-form-section">
                    <div className="section-heading">
                        <div>
                            <span className="section-label">Emergency details</span>
                            <h2>Triage Information</h2>
                        </div>
                    </div>

                    <div className="form-grid">
                        <div className="form-group">
                            <label htmlFor="arrivalMode">
                                Arrival Mode <span>*</span>
                            </label>

                            <select
                                id="arrivalMode"
                                name="arrivalMode"
                                value={formData.arrivalMode}
                                onChange={handleChange}
                                required
                            >
                                <option value="">Select arrival mode</option>
                                <option value="Ambulance">Ambulance</option>
                                <option value="Walk-in">Walk-in</option>
                                <option value="Police">Brought by Police</option>
                                <option value="Relative">Brought by Relative</option>
                            </select>
                        </div>

                        <div className="form-group">
                            <label htmlFor="triageLevel">
                                Triage Level <span>*</span>
                            </label>

                            <select
                                id="triageLevel"
                                name="triageLevel"
                                value={formData.triageLevel}
                                onChange={handleChange}
                                required
                            >
                                <option value="">Select triage level</option>
                                <option value="Red">Red - Immediate</option>
                                <option value="Orange">Orange - Very Urgent</option>
                                <option value="Yellow">Yellow - Urgent</option>
                                <option value="Green">Green - Minor</option>
                                <option value="Black">Black - No signs of life</option>
                            </select>
                        </div>

                        <div className="form-group form-group-full">
                            <label htmlFor="emergencyCondition">
                                Emergency Condition <span>*</span>
                            </label>

                            <textarea
                                id="emergencyCondition"
                                name="emergencyCondition"
                                value={formData.emergencyCondition}
                                onChange={handleChange}
                                placeholder="Describe the patient's emergency condition"
                                rows="4"
                                required
                            />
                        </div>
                    </div>
                </div>
            )}

            <div className="form-actions">
                <button className="primary-button" type="submit">
                    {submitLabel}
                </button>
            </div>
        </form>
    );
}