import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

import { updateProgramHeadFaculty } from "../../../services/facultyService";
import {
    sanitizePersonName,
    sanitizeTextInput
} from "../../../utils/sanitizeInput";
import { getCurrentUser } from "../../../services/authService";
import { getProgramById } from "../../../services/programService";

import "../../../styles/programHead/faculty.css";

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

const formatDay = (day) =>
    day.charAt(0) + day.slice(1).toLowerCase();

function ProgramHeadEditFacultyModal({
    faculty,
    onClose,
    onUpdated
}) {
    const [currentUser, setCurrentUser] = useState(null);
    const [program, setProgram] = useState(null);

    const [form, setForm] = useState({
        name: "",
        email: "",
        classification: "FULL_TIME",
        availability: createDefaultAvailability()
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const availabilityLocked =
        Boolean(faculty?.hasActiveSchedules);

    useEffect(() => {
        if (!faculty) return;

        setForm({
            name: faculty.name || "",
            email: faculty.email || "",
            classification:
                faculty.classification || "FULL_TIME",
            availability: DAYS.map((day) => {
                const existing = (faculty.availabilities || []).find(
                    (item) => item.day === day
                );

                return existing
                    ? {
                        day,
                        available: true,
                        startTime: existing.startTime || "",
                        endTime: existing.endTime || ""
                    }
                    : {
                        day,
                        available: false,
                        startTime: "",
                        endTime: ""
                    };
            })
        });
    }, [faculty]);

    useEffect(() => {
        const loadData = async () => {
            try {
                const user = await getCurrentUser();

                setCurrentUser(user);

                if (user?.programId) {
                    const programData =
                        await getProgramById(user.programId);

                    setProgram(programData);
                }
            } catch (error) {
                console.error(error);

                setError(
                    error.message ||
                    "Failed to load program information."
                );
            }
        };

        loadData();
    }, []);

    const handleChange = (event) => {
        const { name, value } = event.target;

        const sanitizedValue =
            name === "name"
                ? sanitizePersonName(value)
                : name === "email"
                    ? sanitizeTextInput(value)
                    : value;

        setForm((previous) => ({
            ...previous,
            [name]: sanitizedValue
        }));
    };

    const toggleDay = (index) => {
        setForm((previous) => ({
            ...previous,
            availability: previous.availability.map(
                (item, itemIndex) =>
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
        }));
    };

    const updateAvailability = (index, field, value) => {
        setForm((previous) => ({
            ...previous,
            availability: previous.availability.map(
                (item, itemIndex) =>
                    itemIndex === index
                        ? { ...item, [field]: value }
                        : item
            )
        }));
    };

    const validateAvailability = () => {
        const selectedDays = form.availability.filter(
            (day) => day.available
        );

        if (selectedDays.length === 0) {
            return "Please provide at least one available day.";
        }

        for (const day of selectedDays) {
            if (!day.startTime || !day.endTime) {
                return `Please provide the start and end time for ${formatDay(day.day)}.`;
            }

            if (day.startTime >= day.endTime) {
                return `End time must be later than start time for ${formatDay(day.day)}.`;
            }
        }

        return "";
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");

        if (!availabilityLocked) {
            const availabilityError = validateAvailability();

            if (availabilityError) {
                setError(availabilityError);
                return;
            }
        }

        try {
            setLoading(true);

            const updatedFaculty =
                await updateProgramHeadFaculty(
                    faculty.id,
                    {
                        name: form.name,
                        email: form.email,
                        classification:
                            form.classification,

                        ...(availabilityLocked
                            ? {}
                            : {
                                availability:
                                    form.availability
                            })
                    }
                );

            onUpdated(updatedFaculty);

        } catch (error) {
            console.error(error);

            setError(
                error.message ||
                "Failed to update faculty."
            );

        } finally {
            setLoading(false);
        }
    };

    if (!faculty) return null;

    return createPortal(
        <div className="program-head-edit-faculty-overlay">

            <div className="program-head-edit-faculty-modal">

                {/* HEADER */}

                <div className="program-head-edit-faculty-header">

                    <div>
                        <h2>
                            Edit Faculty
                        </h2>

                        <p>
                            Update faculty information for your
                            program.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="program-head-edit-faculty-close"
                        onClick={onClose}
                        disabled={loading}
                    >
                        <X size={20} />
                    </button>

                </div>


                {/* FORM */}

                <form
                    className="program-head-edit-faculty-form"
                    onSubmit={handleSubmit}
                >

                    {error && (
                        <div className="program-head-edit-faculty-error">
                            {error}
                        </div>
                    )}



                    {/* ==================================================
    FACULTY INFORMATION
================================================== */}

                    <section className="faculty-form-section">

                        <h3>Faculty Information</h3>

                        {/* NAME */}

                        <div className="program-head-edit-faculty-form-group">

                            <label htmlFor="faculty-name">
                                Full Name
                            </label>

                            <input
                                id="faculty-name"
                                name="name"
                                type="text"
                                value={form.name}
                                onChange={handleChange}
                                required
                                disabled={loading}
                            />

                        </div>

                        {/* DEPARTMENT + PROGRAM */}

                        <div className="program-head-edit-faculty-form-row">

                            <div className="program-head-edit-faculty-form-group">

                                <label>Department</label>

                                <input
                                    type="text"
                                    value={
                                        currentUser?.department ||
                                        faculty.department ||
                                        "-"
                                    }
                                    disabled
                                />

                            </div>

                            <div className="program-head-edit-faculty-form-group">

                                <label>Program</label>

                                <input
                                    type="text"
                                    value={
                                        program
                                            ? `${program.code} - ${program.name}`
                                            : "Loading program..."
                                    }
                                    disabled
                                />

                            </div>

                        </div>

                        {/* CLASSIFICATION */}

                        <div className="program-head-edit-faculty-form-group">

                            <label htmlFor="faculty-classification">
                                Classification
                            </label>

                            <select
                                id="faculty-classification"
                                name="classification"
                                value={form.classification}
                                onChange={handleChange}
                                disabled={loading}
                            >
                                <option value="FULL_TIME">Full Time</option>
                                <option value="PART_TIME">Part Time</option>
                            </select>

                        </div>

                    </section>


                    {/* ==================================================
    ACCOUNT CREDENTIALS
================================================== */}

                    <section className="faculty-form-section">

                        <div className="section-heading-row">
                            <div>
                                <h3>Account Credentials</h3>
                                <span>
                                    Update the faculty member's login email address.
                                </span>
                            </div>
                        </div>

                        <div className="program-head-edit-faculty-form-group">

                            <label htmlFor="faculty-email">
                                Email Address
                            </label>

                            <input
                                id="faculty-email"
                                name="email"
                                type="email"
                                value={form.email}
                                onChange={handleChange}
                                required
                                disabled={loading}
                            />

                        </div>

                    </section>

                    {/* AVAILABILITY */}

                    <section className="faculty-form-section">

                        <div className="section-heading-row">
                            <div>
                                <h3>Availability Scheduler</h3>
                                <span>
                                    Update the faculty member's available teaching hours.
                                </span>
                            </div>
                        </div>

                        {availabilityLocked && (
                            <div className="availability-lock-notice">
                                <strong>Availability Locked</strong>
                                <p>
                                    This faculty member already has schedules
                                    in the active academic period. Availability
                                    can no longer be modified.
                                </p>
                            </div>
                        )}

                        <div className="availability-table">

                            <div className="availability-header">
                                <span>AVAILABLE</span>
                                <span>DAY</span>
                                <span>START TIME</span>
                                <span>END TIME</span>
                            </div>

                            {form.availability.map((item, index) => (
                                <div className="availability-row" key={item.day}>

                                    <div>
                                        <input
                                            type="checkbox"
                                            checked={item.available}
                                            onChange={() => toggleDay(index)}
                                            disabled={loading || availabilityLocked}
                                        />
                                    </div>

                                    <strong>{formatDay(item.day)}</strong>

                                    <input
                                        type="time"
                                        value={item.startTime}
                                        disabled={
                                            !item.available ||
                                            loading ||
                                            availabilityLocked
                                        }
                                        onChange={(event) =>
                                            updateAvailability(
                                                index,
                                                "startTime",
                                                event.target.value
                                            )
                                        }
                                    />

                                    <input
                                        type="time"
                                        value={item.endTime}
                                        disabled={
                                            !item.available ||
                                            loading ||
                                            availabilityLocked
                                        }
                                        onChange={(event) =>
                                            updateAvailability(
                                                index,
                                                "endTime",
                                                event.target.value
                                            )
                                        }
                                    />

                                </div>
                            ))}

                        </div>

                    </section>

                    {/* FOOTER */}

                    <div className="program-head-edit-faculty-footer">

                        <button
                            type="button"
                            className="program-head-edit-faculty-cancel"
                            onClick={onClose}
                            disabled={loading}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="program-head-edit-faculty-submit"
                            disabled={loading}
                        >
                            {loading
                                ? "Saving..."
                                : "Save Changes"}
                        </button>

                    </div>

                </form>

            </div>

        </div>,
        document.body
    );
}

export default ProgramHeadEditFacultyModal;