import { useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { createFaculty } from "../../../services/facultyService";
import {
    sanitizePersonName,
    isValidPersonName,
    sanitizeTextInput
} from "../../../utils/sanitizeInput";

const DAYS = [
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY"
];

const DEPARTMENTS = [
    {
        value: "ICT and Engineering",
        label: "ICT and Engineering"
    },
    {
        value: "Business Management",
        label: "Business Management"
    },
    {
        value: "General Education",
        label: "General Education"
    },
    {
        value: "Criminology",
        label: "Criminology"
    },
    {
        value: "TMHM",
        label: "TMHM"
    }
];

const ROLES = [
    {
        value: "FACULTY",
        label: "Faculty"
    },
    {
        value: "PROGRAM_HEAD",
        label: "Program Head"
    }
]

const createDefaultAvailability = () =>
    DAYS.map((day) => ({
        day,
        available: false,
        startTime: "",
        endTime: ""
    }));

const getPasswordRequirements = (password) => ({
    minLength: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[^A-Za-z0-9\s]/.test(password)
});

const isValidName = isValidPersonName;

function AddFacultyModal({
    programs,
    onClose,
    onCreated
}) {
    const [formData, setFormData] = useState({
        firstName: "",
        lastName: "",
        email: "",
        password: "",
        department: "",
        programId: "",
        classification: "FULL_TIME",
        role: "FACULTY"
    });

    const [availability, setAvailability] =
        useState(createDefaultAvailability());

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const passwordRequirements =
        getPasswordRequirements(formData.password);

    const isPasswordValid =
        Object.values(passwordRequirements).every(Boolean);

    // --------------------------------
    // FORM HANDLING
    // --------------------------------

    const handleChange = (event) => {
        const {
            name,
            value
        } = event.target;

        const sanitizedValue =
            name === "firstName" || name === "lastName"
                ? sanitizePersonName(value)
                : name === "email"
                    ? sanitizeTextInput(value)
                    : value;

        setFormData((previous) => ({
            ...previous,
            [name]: sanitizedValue
        }));
    };

    // --------------------------------
    // AVAILABILITY
    // --------------------------------

    const toggleDay = (index) => {
        setAvailability((previous) =>
            previous.map((item, itemIndex) =>
                itemIndex === index
                    ? {
                        ...item,
                        available:
                            !item.available,

                        ...(item.available
                            ? {
                                startTime: "",
                                endTime: ""
                            }
                            : {})
                    }
                    : item
            )
        );
    };

    const updateAvailability = (
        index,
        field,
        value
    ) => {
        setAvailability((previous) =>
            previous.map((item, itemIndex) =>
                itemIndex === index
                    ? {
                        ...item,
                        [field]: value
                    }
                    : item
            )
        );
    };

    // --------------------------------
    // VALIDATION
    // --------------------------------

    const validateAvailability = () => {
        const selectedDays =
            availability.filter(
                (day) => day.available
            );

        if (selectedDays.length === 0) {
            return "Please provide at least one available day.";
        }

        for (const day of selectedDays) {
            if (
                !day.startTime ||
                !day.endTime
            ) {
                return `Please provide the start and end time for ${formatDay(
                    day.day
                )}.`;
            }

            if (
                day.startTime >=
                day.endTime
            ) {
                return `End time must be later than start time for ${formatDay(
                    day.day
                )}.`;
            }
        }

        return "";
    };

    // --------------------------------
    // SUBMIT
    // --------------------------------

    const handleSubmit = async (event) => {
        event.preventDefault();

        setError("");

        // Basic validation
        if (!formData.firstName.trim()) {
            setError("First name is required.");
            return;
        }

        if (!formData.lastName.trim()) {
            setError("Last name is required.");
            return;
        }

        if (!isValidName(formData.firstName)) {
            setError("First name contains invalid characters.");
            return;
        }

        if (!isValidName(formData.lastName)) {
            setError("Last name contains invalid characters.");
            return;
        }

        if (!formData.email.trim()) {
            setError("Email is required.");
            return;
        }

        if (!formData.password) {
            setError(
                "Temporary password is required."
            );
            return;
        }

        if (!isPasswordValid) {
            setError(
                "Temporary password does not meet all password requirements."
            );
            return;
        }

        if (!formData.department) {
            setError("Please select a department.");
            return;
        }

        if (!formData.programId) {
            setError("Please select a program.");
            return;
        }

        if (
            formData.classification !==
            "FULL_TIME" &&
            formData.classification !==
            "PART_TIME"
        ) {
            setError(
                "Please select a valid faculty classification."
            );
            return;
        }

        if (formData.role !== "FACULTY" && formData.role !== "PROGRAM_HEAD") {
            setError("Please select a valid user role");
            return;
        }

        const availabilityError =
            validateAvailability();

        if (availabilityError) {
            setError(availabilityError);
            return;
        }

        try {
            setLoading(true);

            const facultyData = {
                name: `${formData.firstName.trim()} ${formData.lastName.trim()}`,

                email:
                    formData.email.trim(),

                password:
                    formData.password,

                department:
                    formData.department,

                // Faculty role is handled
                // by facultyService
                programId:
                    Number(formData.programId),

                classification:
                    formData.classification,

                role: formData.role,

                availability
            };

            const newFaculty =
                await createFaculty(
                    facultyData
                );

            onCreated(newFaculty);
            onClose();

        } catch (error) {
            console.error(error);

            setError(
                error.message ||
                "Failed to create faculty member."
            );

        } finally {
            setLoading(false);
        }
    };

    // --------------------------------
    // MODAL CONTENT
    // --------------------------------

    const modalContent = (
        <div className="modal-overlay">

            <div className="faculty-modal">

                {/* HEADER */}

                <div className="modal-header">

                    <div>

                        <h2>
                            Add Faculty Member
                        </h2>

                        <p>
                            Add a faculty member and configure
                            their scheduling availability.
                        </p>

                    </div>

                    <button
                        type="button"
                        className="modal-close"
                        onClick={onClose}
                        disabled={loading}
                    >
                        <X size={24} />
                    </button>

                </div>

                <form onSubmit={handleSubmit}>

                    <div className="modal-body">

                        {/* FACULTY INFORMATION */}

                        <section className="faculty-form-section">

                            <h3>
                                Faculty Information
                            </h3>

                            <div className="faculty-form-grid">

                                {/* FIRST NAME */}

                                <div className="form-group">

                                    <label>
                                        FIRST NAME
                                    </label>

                                    <input
                                        name="firstName"
                                        type="text"
                                        placeholder="e.g. John Vincent"
                                        value={formData.firstName}
                                        onChange={handleChange}
                                        disabled={loading}
                                    />

                                </div>

                                {/* LAST NAME */}

                                <div className="form-group">

                                    <label>
                                        LAST NAME
                                    </label>

                                    <input
                                        name="lastName"
                                        type="text"
                                        placeholder="e.g. Malquisto"
                                        value={formData.lastName}
                                        onChange={handleChange}
                                        disabled={loading}
                                    />

                                </div>

                                {/* DEPARTMENT */}

                                <div className="form-group">

                                    <label>
                                        DEPARTMENT
                                    </label>

                                    <select
                                        name="department"
                                        value={formData.department}
                                        onChange={handleChange}
                                        disabled={loading}
                                    >

                                        <option value="">
                                            Select Department
                                        </option>

                                        {DEPARTMENTS.map(
                                            (department) => (
                                                <option
                                                    key={
                                                        department.value
                                                    }
                                                    value={
                                                        department.value
                                                    }
                                                >
                                                    {
                                                        department.label
                                                    }
                                                </option>
                                            )
                                        )}

                                    </select>

                                </div>

                                {/* PROGRAM */}

                                <div className="form-group">

                                    <label>
                                        PROGRAM
                                    </label>

                                    <select
                                        name="programId"
                                        value={
                                            formData.programId
                                        }
                                        onChange={
                                            handleChange
                                        }
                                        disabled={loading}
                                    >

                                        <option value="">
                                            Select Program
                                        </option>

                                        {programs.map(
                                            (program) => (
                                                <option
                                                    key={
                                                        program.id
                                                    }
                                                    value={
                                                        program.id
                                                    }
                                                >
                                                    {
                                                        program.name
                                                    }
                                                </option>
                                            )
                                        )}

                                    </select>

                                </div>

                                {/* CLASSIFICATION */}

                                <div className="form-group">

                                    <label>
                                        CLASSIFICATION
                                    </label>

                                    <select
                                        name="classification"
                                        value={
                                            formData.classification
                                        }
                                        onChange={
                                            handleChange
                                        }
                                        disabled={loading}
                                    >

                                        <option value="FULL_TIME">
                                            Full-Time
                                        </option>

                                        <option value="PART_TIME">
                                            Part-Time
                                        </option>

                                    </select>

                                </div>

                                {/* ROLE */}

                                <div className="form-group">

                                    <label>
                                        ROLE
                                    </label>

                                    <select
                                        name="role"
                                        value={formData.role}
                                        onChange={handleChange}
                                        disabled={loading}>

                                        <option value="">Select Role</option>

                                        {ROLES.map(
                                            (role) => (
                                                <option
                                                    key={role.value}
                                                    value={role.value}>
                                                    {role.label}
                                                </option>
                                            )
                                        )}

                                    </select>
                                </div>

                            </div>


                        </section>

                        {/* ACCOUNT CREDENTIALS */}

                        <section className="faculty-form-section">

                            <div className="section-heading-row">
                                <div>
                                    <h3>Account Credentials</h3>
                                </div>
                            </div>

                            <div className="faculty-form-grid">

                                {/* EMAIL ADDRESS */}

                                <div className="form-group">
                                    <label>EMAIL ADDRESS</label>

                                    <input
                                        name="email"
                                        type="email"
                                        placeholder="faculty@sti.edu.ph"
                                        value={formData.email}
                                        onChange={handleChange}
                                        disabled={loading}
                                    />
                                </div>

                                {/* TEMPORARY PASSWORD */}

                                <div className="form-group">
                                    <label>TEMPORARY PASSWORD</label>

                                    <input
                                        name="password"
                                        type="password"
                                        placeholder="Enter temporary password"
                                        value={formData.password}
                                        onChange={handleChange}
                                        disabled={loading}
                                    />

                                    <div className="password-requirements">

                                        <span>Password must contain:</span>

                                        <ul>
                                            <li className={passwordRequirements.minLength ? "valid" : ""}>
                                                At least 8 characters
                                            </li>

                                            <li className={passwordRequirements.uppercase ? "valid" : ""}>
                                                At least one uppercase letter (A-Z)
                                            </li>

                                            <li className={passwordRequirements.lowercase ? "valid" : ""}>
                                                At least one lowercase letter (a-z)
                                            </li>

                                            <li className={passwordRequirements.number ? "valid" : ""}>
                                                At least one number (0-9)
                                            </li>

                                            <li className={passwordRequirements.special ? "valid" : ""}>
                                                At least one special character (!@#$%)
                                            </li>
                                        </ul>

                                    </div>
                                </div>

                            </div>

                        </section>

                        {/* AVAILABILITY */}

                        <section className="faculty-form-section">

                            <div className="section-heading-row">

                                <div>

                                    <h3>
                                        Availability Scheduler
                                    </h3>

                                    <span>
                                        Set the faculty member's
                                        available teaching hours.
                                    </span>

                                </div>

                            </div>

                            <div className="availability-table">

                                <div className="availability-header">

                                    <span>
                                        AVAILABLE
                                    </span>

                                    <span>
                                        DAY
                                    </span>

                                    <span>
                                        START TIME
                                    </span>

                                    <span>
                                        END TIME
                                    </span>

                                </div>

                                {availability.map(
                                    (item, index) => (
                                        <div
                                            className="availability-row"
                                            key={item.day}
                                        >

                                            {/* CHECKBOX */}

                                            <div>

                                                <input
                                                    type="checkbox"
                                                    checked={
                                                        item.available
                                                    }
                                                    onChange={() =>
                                                        toggleDay(
                                                            index
                                                        )
                                                    }
                                                    disabled={
                                                        loading
                                                    }
                                                />

                                            </div>

                                            {/* DAY */}

                                            <strong>
                                                {formatDay(
                                                    item.day
                                                )}
                                            </strong>

                                            {/* START */}

                                            <input
                                                type="time"
                                                disabled={
                                                    !item.available ||
                                                    loading
                                                }
                                                value={
                                                    item.startTime
                                                }
                                                onChange={(
                                                    event
                                                ) =>
                                                    updateAvailability(
                                                        index,
                                                        "startTime",
                                                        event.target.value
                                                    )
                                                }
                                            />

                                            {/* END */}

                                            <input
                                                type="time"
                                                disabled={
                                                    !item.available ||
                                                    loading
                                                }
                                                value={
                                                    item.endTime
                                                }
                                                onChange={(
                                                    event
                                                ) =>
                                                    updateAvailability(
                                                        index,
                                                        "endTime",
                                                        event.target.value
                                                    )
                                                }
                                            />

                                        </div>
                                    )
                                )}

                            </div>

                        </section>

                        {/* ERROR */}

                        {error && (
                            <div className="form-error">
                                {error}
                            </div>
                        )}

                    </div>

                    {/* FOOTER */}

                    <div className="modal-footer">

                        <button
                            type="button"
                            className="modal-cancel"
                            onClick={onClose}
                            disabled={loading}
                        >
                            CANCEL
                        </button>

                        <button
                            type="submit"
                            className="modal-submit"
                            disabled={loading}
                        >
                            {loading
                                ? "SAVING..."
                                : "SAVE FACULTY"}
                        </button>

                    </div>

                </form>

            </div>

        </div>
    );

    // --------------------------------
    // RENDER THROUGH BODY
    // --------------------------------

    return createPortal(
        modalContent,
        document.body
    );
}

// --------------------------------
// HELPER
// --------------------------------

function formatDay(day) {
    return (
        day.charAt(0) +
        day.slice(1).toLowerCase()
    );
}

export default AddFacultyModal;