import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

import { createFaculty } from "../../../services/facultyService";
import {
    sanitizePersonName,
    sanitizeTextInput
} from "../../../utils/sanitizeInput";
import { getCurrentUser } from "../../../services/authService";
import { getProgramById } from "../../../services/programService";

// Use the exact Admin Faculty modal design
import "../../../styles/admin/faculty.css";

const DAYS = [
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY"
];

const createDefaultAvailability = () =>
    DAYS.map((day) => ({
        day,
        available: false,
        startTime: "",
        endTime: ""
    }));

function ProgramHeadAddFacultyModal({
    onClose,
    onCreated
}) {
    const [currentUser, setCurrentUser] = useState(null);
    const [program, setProgram] = useState(null);

    const [formData, setFormData] = useState({
        name: "",
        email: "",
        password: "",
        classification: "FULL_TIME"
    });

    const [availability, setAvailability] =
        useState(createDefaultAvailability());

    const [loading, setLoading] = useState(false);
    const [loadingProfile, setLoadingProfile] = useState(true);
    const [error, setError] = useState("");

    // ========================================================
    // LOAD PROGRAM HEAD INFORMATION
    // ========================================================

    useEffect(() => {
        loadProgramHeadInfo();
    }, []);

    const loadProgramHeadInfo = async () => {
        try {
            setLoadingProfile(true);
            setError("");

            const user = await getCurrentUser();

            setCurrentUser(user);

            if (!user?.programId) {
                setError(
                    "You are not assigned to a program. Please contact an administrator."
                );
                return;
            }

            const programData =
                await getProgramById(user.programId);

            setProgram(programData);

        } catch (error) {
            console.error(error);

            setError(
                error.message ||
                "Failed to load your program information."
            );
        } finally {
            setLoadingProfile(false);
        }
    };

    // ========================================================
    // FORM CHANGE
    // ========================================================

    const handleChange = (event) => {
        const {
            name,
            value
        } = event.target;

        const sanitizedValue =
            name === "name"
                ? sanitizePersonName(value)
                : name === "email"
                    ? sanitizeTextInput(value)
                    : value;

        setFormData((previous) => ({
            ...previous,
            [name]: sanitizedValue
        }));
    };

    // ========================================================
    // AVAILABILITY
    // ========================================================

    const toggleDay = (index) => {
        setAvailability((previous) =>
            previous.map((item, itemIndex) =>
                itemIndex === index
                    ? {
                        ...item,
                        available: !item.available,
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
                return `Please provide the start and end time for ${formatDay(day.day)}.`;
            }

            if (
                day.startTime >= day.endTime
            ) {
                return `End time must be later than start time for ${formatDay(day.day)}.`;
            }
        }

        return "";
    };

    // ========================================================
    // SUBMIT
    // ========================================================

    const handleSubmit = async (event) => {
        event.preventDefault();

        setError("");

        if (loadingProfile) {
            return;
        }

        if (!currentUser?.programId) {
            setError(
                "You are not assigned to a program."
            );
            return;
        }

        if (!formData.name.trim()) {
            setError("Name is required.");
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

        if (formData.password.length < 6) {
            setError(
                "Temporary password must be at least 6 characters."
            );
            return;
        }

        if (
            formData.classification !== "FULL_TIME" &&
            formData.classification !== "PART_TIME"
        ) {
            setError(
                "Please select a valid faculty classification."
            );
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
                name: formData.name.trim(),
                email: formData.email.trim(),
                password: formData.password,

                // Program Head can ONLY create Faculty.
                role: "FACULTY",

                // Department comes from the authenticated
                // Program Head's account.
                department:
                    currentUser.department,

                classification:
                    formData.classification,

                availability

                // IMPORTANT:
                // Do not send programId.
                //
                // The backend automatically assigns
                // req.user.programId for Program Heads.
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

    // ========================================================
    // MODAL
    // ========================================================

    const modalContent = (
        <div className="modal-overlay">

            <div className="faculty-modal">

                {/* ==================================================
                    HEADER
                ================================================== */}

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

                        {/* ==================================================
                            FACULTY INFORMATION
                        ================================================== */}

                        <section className="faculty-form-section">

                            <h3>
                                Faculty Information
                            </h3>

                            <div className="faculty-form-grid">

                                {/* NAME */}

                                <div className="form-group">

                                    <label>
                                        FULL NAME
                                    </label>

                                    <input
                                        type="text"
                                        name="name"
                                        value={
                                            formData.name
                                        }
                                        onChange={
                                            handleChange
                                        }
                                        placeholder="Enter full name"
                                        disabled={loading}
                                    />

                                </div>

                                {/* DEPARTMENT */}

                                <div className="form-group">

                                    <label>
                                        DEPARTMENT
                                    </label>

                                    <input
                                        type="text"
                                        value={
                                            currentUser?.department ||
                                            "Loading..."
                                        }
                                        disabled
                                    />

                                </div>

                                {/* PROGRAM */}

                                <div className="form-group">

                                    <label>
                                        PROGRAM
                                    </label>

                                    <input
                                        type="text"
                                        value={
                                            program
                                                ? `${program.code} - ${program.name}`
                                                : "Loading..."
                                        }
                                        disabled
                                    />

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
                                            Full Time
                                        </option>

                                        <option value="PART_TIME">
                                            Part Time
                                        </option>

                                    </select>

                                </div>

                            </div>

                        </section>


                        {/* ==================================================
    ACCOUNT CREDENTIALS
================================================== */}

                        <section className="faculty-form-section">

                            <div className="section-heading-row">
                                <div>
                                    <h3>Account Credentials</h3>
                                </div>
                            </div>

                            <div className="faculty-form-grid">

                                {/* EMAIL ADDRESS */}

                                <div className="form-group">

                                    <label>
                                        EMAIL ADDRESS
                                    </label>

                                    <input
                                        type="email"
                                        name="email"
                                        value={formData.email}
                                        onChange={handleChange}
                                        placeholder="Enter email address"
                                        disabled={loading}
                                    />

                                </div>

                                {/* TEMPORARY PASSWORD */}

                                <div className="form-group">

                                    <label>
                                        TEMPORARY PASSWORD
                                    </label>

                                    <input
                                        type="password"
                                        name="password"
                                        value={formData.password}
                                        onChange={handleChange}
                                        placeholder="Enter temporary password"
                                        disabled={loading}
                                    />

                                </div>

                            </div>

                        </section>

                        {/* ==================================================
                            AVAILABILITY
                        ================================================== */}

                        <section className="faculty-form-section">

                            <div className="section-heading-row">

                                <div>

                                    <h3>
                                        Availability Scheduler
                                    </h3>

                                    <span>
                                        Set the faculty member's available teaching hours.
                                    </span>

                                </div>

                            </div>

                            <div className="availability-table">

                                <div className="availability-header">

                                    <span>
                                        DAY
                                    </span>

                                    <span>
                                        AVAILABLE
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

                                            <strong>
                                                {formatDay(
                                                    item.day
                                                )}
                                            </strong>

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

                                            <input
                                                type="time"
                                                value={
                                                    item.startTime
                                                }
                                                onChange={(event) =>
                                                    updateAvailability(
                                                        index,
                                                        "startTime",
                                                        event.target.value
                                                    )
                                                }
                                                disabled={
                                                    !item.available ||
                                                    loading
                                                }
                                            />

                                            <input
                                                type="time"
                                                value={
                                                    item.endTime
                                                }
                                                onChange={(event) =>
                                                    updateAvailability(
                                                        index,
                                                        "endTime",
                                                        event.target.value
                                                    )
                                                }
                                                disabled={
                                                    !item.available ||
                                                    loading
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

                    {/* ==================================================
                        FOOTER
                    ================================================== */}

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
                            disabled={
                                loading ||
                                loadingProfile
                            }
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

    return createPortal(
        modalContent,
        document.body
    );
}

function formatDay(day) {
    return (
        day.charAt(0) +
        day.slice(1).toLowerCase()
    );
}

export default ProgramHeadAddFacultyModal;