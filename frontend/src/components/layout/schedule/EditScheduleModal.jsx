import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X, Trash2 } from "lucide-react";

import {
    updateSchedule,
    deleteSchedule,
    getSchedules
} from "../../../services/scheduleService";

import { getCourses } from "../../../services/courseService";
import { getFaculty } from "../../../services/facultyService";
import { getPrograms } from "../../../services/programService";
import { getSections } from "../../../services/sectionService";
import { getRooms } from "../../../services/roomService";
import { formatTime } from "../../../utils/timeFormatter";

// ============================================================
// DAYS
// ============================================================

const DAYS = [
    { value: "MONDAY", label: "Monday" },
    { value: "TUESDAY", label: "Tuesday" },
    { value: "WEDNESDAY", label: "Wednesday" },
    { value: "THURSDAY", label: "Thursday" },
    { value: "FRIDAY", label: "Friday" },
    { value: "SATURDAY", label: "Saturday" }
];

// ============================================================
// HELPERS
// ============================================================

const normalizeTime = (time) => {
    if (!time) return "";

    // Handles both "08:00" and serialized date/time values.
    const match = String(time).match(/(\d{2}):(\d{2})/);

    return match
        ? `${match[1]}:${match[2]}`
        : "";
};

const timeToMinutes = (time) => {
    const normalized = normalizeTime(time);

    if (!normalized) return null;

    const [hours, minutes] = normalized
        .split(":")
        .map(Number);

    return hours * 60 + minutes;
};

const timesOverlap = (
    startA,
    endA,
    startB,
    endB
) => {
    const startAMinutes = timeToMinutes(startA);
    const endAMinutes = timeToMinutes(endA);
    const startBMinutes = timeToMinutes(startB);
    const endBMinutes = timeToMinutes(endB);

    if (
        startAMinutes === null ||
        endAMinutes === null ||
        startBMinutes === null ||
        endBMinutes === null
    ) {
        return false;
    }

    return (
        startAMinutes < endBMinutes &&
        endAMinutes > startBMinutes
    );
};

const getFreeTimeSlots = (
    availability,
    existingSchedules,
    facultyId,
    day,
    excludedScheduleId
) => {
    if (!availability) {
        return [];
    }

    const availabilityStart = timeToMinutes(availability.startTime);
    const availabilityEnd = timeToMinutes(availability.endTime);

    const occupiedSlots = existingSchedules
        .filter((item) =>
            Number(item.id) !== Number(excludedScheduleId) &&
            Number(item.facultyId ?? item.faculty?.id) === Number(facultyId) &&
            item.day === day
        )
        .map((item) => ({
            start: Math.max(
                availabilityStart,
                timeToMinutes(item.startTime)
            ),
            end: Math.min(
                availabilityEnd,
                timeToMinutes(item.endTime)
            )
        }))
        .filter((slot) => slot.start < slot.end)
        .sort((a, b) => a.start - b.start);

    // Merge overlapping occupied intervals.
    const mergedSlots = [];

    occupiedSlots.forEach((slot) => {
        const lastSlot = mergedSlots[mergedSlots.length - 1];

        if (lastSlot && slot.start <= lastSlot.end) {
            lastSlot.end = Math.max(lastSlot.end, slot.end);
        } else {
            mergedSlots.push({ ...slot });
        }
    });

    // Subtract occupied intervals from faculty availability.
    const freeSlots = [];
    let currentTime = availabilityStart;

    mergedSlots.forEach((slot) => {
        if (currentTime < slot.start) {
            freeSlots.push({
                start: currentTime,
                end: slot.start
            });
        }

        currentTime = Math.max(currentTime, slot.end);
    });

    if (currentTime < availabilityEnd) {
        freeSlots.push({
            start: currentTime,
            end: availabilityEnd
        });
    }

    return freeSlots;
};

const formatTimeSlot = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    return formatTime(
        `${String(hours).padStart(2, "0")}:${String(remainingMinutes).padStart(2, "0")}`,
        "12-hour"
    );
};

const formatDay = (day) => {
    if (!day) return "";

    return (
        day.charAt(0) +
        day.slice(1).toLowerCase()
    );
};

const getSectionAcademicPeriodId = (section) => {
    return Number(
        section?.curriculum?.academicPeriod?.id ??
        section?.academicPeriodId ??
        section?.curriculum?.academicPeriodId
    );
};

const getSectionSemester = (section) => {
    return (
        section?.curriculum?.academicPeriod?.semester ??
        section?.academicPeriod?.semester ??
        ""
    );
};

const formatSemester = (semester) => {
    if (semester === "FIRST") return "1st Semester";
    if (semester === "SECOND") return "2nd Semester";
    if (semester === "SUMMER") return "Summer";
    return semester || "";
};

// ============================================================
// COMPONENT
// ============================================================

function EditScheduleModal({
    schedule,
    onClose,
    onUpdated,
    onDeleted
}) {

    // ========================================================
    // DATA
    // ========================================================

    const [programs, setPrograms] = useState([]);
    const [courses, setCourses] = useState([]);
    const [sections, setSections] = useState([]);
    const [faculty, setFaculty] = useState([]);
    const [rooms, setRooms] = useState([]);
    const [schedules, setSchedules] = useState([]);

    // ========================================================
    // LOADING
    // ========================================================

    const [loadingData, setLoadingData] = useState(true);
    const [loading, setLoading] = useState(false);
    const [deleting, setDeleting] = useState(false);

    // ========================================================
    // FORM
    // ========================================================

    const [formData, setFormData] = useState({
        programId: "",
        courseId: "",
        sectionId: "",
        sectionIds: [],
        facultyId: "",
        roomId: "",
        day: "MONDAY",
        startTime: "",
        endTime: ""
    });

    // ========================================================
    // ERROR / DELETE CONFIRMATION
    // ========================================================

    const [error, setError] = useState("");
    const [confirmDelete, setConfirmDelete] = useState(false);

    // ========================================================
    // LOAD DATA AND POPULATE FORM
    // ========================================================

    useEffect(() => {

        const loadData = async () => {

            try {

                setLoadingData(true);
                setError("");

                const [
                    programData,
                    courseData,
                    sectionData,
                    facultyData,
                    roomData,
                    scheduleData
                ] = await Promise.all([
                    getPrograms(),
                    getCourses(),
                    getSections(),
                    getFaculty(),
                    getRooms(),
                    getSchedules()
                ]);

                const loadedPrograms =
                    Array.isArray(programData) ? programData : [];

                const loadedCourses =
                    Array.isArray(courseData) ? courseData : [];

                const loadedSections =
                    Array.isArray(sectionData) ? sectionData : [];

                const loadedFaculty =
                    Array.isArray(facultyData) ? facultyData : [];

                const loadedRooms =
                    Array.isArray(roomData) ? roomData : [];

                const loadedSchedules =
                    Array.isArray(scheduleData) ? scheduleData : [];

                setPrograms(loadedPrograms);
                setCourses(loadedCourses);
                setSections(loadedSections);
                setFaculty(loadedFaculty);
                setRooms(loadedRooms);
                setSchedules(loadedSchedules);

                // --------------------------------------------
                // PREPOPULATE FORM
                // --------------------------------------------

                const programId =
                    schedule.section?.programId ??
                    schedule.section?.program?.id ??
                    "";

                setFormData({
                    programId: String(programId),
                    courseId: String(
                        schedule.courseId ??
                        schedule.course?.id ??
                        ""
                    ),
                    sectionId: String(
                        schedule.sectionId ??
                        schedule.section?.id ??
                        ""
                    ),
                    sectionIds: [
                        Number(
                            schedule.sectionId ??
                            schedule.section?.id
                        ),
                        ...(schedule.mergedSections || []).map(
                            (item) => Number(
                                item.sectionId ??
                                item.section?.id
                            )
                        )
                    ].filter((id, index, array) =>
                        id && array.indexOf(id) === index
                    ),
                    facultyId: String(
                        schedule.facultyId ??
                        schedule.faculty?.id ??
                        ""
                    ),
                    roomId: String(
                        schedule.roomId ??
                        schedule.room?.id ??
                        ""
                    ),
                    day: schedule.day || "MONDAY",
                    startTime: normalizeTime(schedule.startTime),
                    endTime: normalizeTime(schedule.endTime)
                });

            } catch (err) {

                console.error(
                    "Failed to load scheduling data:",
                    err
                );

                setError(
                    err.message ||
                    "Failed to load scheduling data."
                );

            } finally {

                setLoadingData(false);

            }

        };

        loadData();

    }, [schedule]);

    // ========================================================
    // HANDLE CHANGE
    // ========================================================

    const handleChange = (event) => {

        const { name, value } = event.target;

        setFormData((previous) => {

            const updated = {
                ...previous,
                [name]: value
            };

            // --------------------------------------------
            // PROGRAM CHANGE
            // --------------------------------------------

            if (name === "programId") {
                updated.courseId = "";
                updated.sectionId = "";
                updated.sectionIds = [];
            }

            if (name === "courseId") {
                updated.sectionId = "";
                updated.sectionIds = [];
            }

            // --------------------------------------------
            // FACULTY CHANGE
            // --------------------------------------------

            if (name === "facultyId") {
                updated.startTime = "";
                updated.endTime = "";
                updated.roomId = "";
            }

            // --------------------------------------------
            // DAY CHANGE
            // --------------------------------------------

            if (name === "day") {
                updated.startTime = "";
                updated.endTime = "";
                updated.roomId = "";
            }

            return updated;

        });

        setError("");
    };

    const handleSectionToggle = (sectionId) => {

        const numericId = Number(sectionId);

        setFormData((previous) => {

            const isSelected =
                previous.sectionIds.includes(numericId);

            const updatedSectionIds = isSelected
                ? previous.sectionIds.filter(
                    (id) => id !== numericId
                )
                : [...previous.sectionIds, numericId];

            return {
                ...previous,
                sectionIds: updatedSectionIds,
                sectionId: updatedSectionIds[0]
                    ? String(updatedSectionIds[0])
                    : ""
            };

        });

        setError("");

    };

    // ========================================================
    // SELECTED PROGRAM / SEMESTER CONTEXT
    // ========================================================

    const selectedProgramId = Number(formData.programId);

    const selectedSections = sections.filter((section) =>
        formData.sectionIds.includes(Number(section.id))
    );

    const primarySelectedSection =
        selectedSections[0] ||
        sections.find(
            (section) =>
                Number(section.id) === Number(formData.sectionId)
        ) ||
        null;

    const scheduleAcademicPeriodId =
        getSectionAcademicPeriodId(primarySelectedSection) ||
        Number(
            schedule.academicPeriodId ??
            schedule.academicPeriod?.id
        ) ||
        null;

    const scheduleSemester =
        getSectionSemester(primarySelectedSection) ||
        schedule.academicPeriod?.semester ||
        schedule.semester ||
        "";

    const activePeriodSchedules = schedules.filter((item) => {
        if (scheduleAcademicPeriodId) {
            return (
                Number(item.academicPeriodId) ===
                scheduleAcademicPeriodId
            );
        }

        if (scheduleSemester) {
            return (
                (item.academicPeriod?.semester || item.semester) ===
                scheduleSemester
            );
        }

        return true;
    });

    // ========================================================
    // FILTER SECTIONS
    // ========================================================

    const filteredSections = sections.filter((section) => {
        if (formData.sectionIds.includes(Number(section.id))) {
            return true;
        }

        if (section.status && section.status !== "ACTIVE") {
            return false;
        }

        if (
            scheduleAcademicPeriodId &&
            getSectionAcademicPeriodId(section) !==
            scheduleAcademicPeriodId
        ) {
            return false;
        }

        if (
            !scheduleAcademicPeriodId &&
            scheduleSemester &&
            getSectionSemester(section) !== scheduleSemester
        ) {
            return false;
        }

        return true;
    });

    // ========================================================
    // FILTER COURSES
    // ========================================================

    const filteredCourses = courses.filter((course) => {
        const isCurrentCourse =
            Number(course.id) === Number(formData.courseId);

        if (
            !isCurrentCourse &&
            course.status &&
            course.status !== "ACTIVE"
        ) {
            return false;
        }

        if (selectedSections.length > 0) {
            const matchesSelectedSections = selectedSections.every(
                (section) => {
                    const sectionCurriculumId = Number(
                        section.curriculum?.id ?? section.curriculumId
                    );
                    const targetSemester =
                        getSectionSemester(section) || scheduleSemester;

                    return course.curriculumCourses?.some((item) => {
                        const courseCurriculumId = Number(
                            item.curriculum?.id ?? item.curriculumId
                        );

                        const sameCurriculum =
                            courseCurriculumId === sectionCurriculumId;

                        const sameYearLevel =
                            item.yearLevel == null ||
                            Number(item.yearLevel) === Number(section.yearLevel);

                        const sameSemester =
                            !targetSemester ||
                            item.semester === targetSemester;

                        return (
                            sameCurriculum &&
                            sameYearLevel &&
                            sameSemester
                        );
                    });
                }
            );

            return isCurrentCourse || matchesSelectedSections;
        }

        if (formData.programId) {
            const matchesProgramAndSemester =
                course.curriculumCourses?.some((item) => {
                    const sameProgram =
                        Number(item.curriculum?.program?.id) ===
                        selectedProgramId;
                    const sameSemester =
                        !scheduleSemester ||
                        item.semester === scheduleSemester;

                    return sameProgram && sameSemester;
                });

            return isCurrentCourse || matchesProgramAndSemester;
        }

        return true;
    });

    // ========================================================
    // SELECTED FACULTY
    // ========================================================

    const selectedFaculty = faculty.find(
        (member) =>
            Number(member.id) === Number(formData.facultyId)
    );

    // ========================================================
    // FACULTY AVAILABILITIES
    // ========================================================

    const facultyAvailabilities =
        selectedFaculty?.availabilities || [];

    // ========================================================
    // SELECTED DAY AVAILABILITY
    // ========================================================

    const selectedAvailability =
        facultyAvailabilities.find(
            (availability) =>
                availability.day === formData.day
        );

    const facultyFreeTimeSlots = selectedAvailability
        ? getFreeTimeSlots(
            selectedAvailability,
            activePeriodSchedules,
            formData.facultyId,
            formData.day,
            schedule.id
        )
        : [];

    // ========================================================
    // ROOM AVAILABILITY
    // ========================================================

    const isRoomUnavailable = (room) => {

        if (
            !formData.day ||
            !formData.startTime ||
            !formData.endTime
        ) {
            return false;
        }

        return room.schedules?.some((roomSchedule) => {

            // Ignore the schedule currently being edited.
            if (
                Number(roomSchedule.id) ===
                Number(schedule.id)
            ) {
                return false;
            }

            if (roomSchedule.day !== formData.day) {
                return false;
            }

            return timesOverlap(
                formData.startTime,
                formData.endTime,
                roomSchedule.startTime,
                roomSchedule.endTime
            );

        }) || false;

    };

    // ========================================================
    // SELECTED ROOM
    // ========================================================

    const selectedRoom = rooms.find(
        (room) =>
            Number(room.id) === Number(formData.roomId)
    );

    // ========================================================
    // SELECTED ROOM AVAILABILITY
    // ========================================================

    const selectedRoomUnavailable = selectedRoom
        ? isRoomUnavailable(selectedRoom)
        : false;

    // ========================================================
    // CLEAR INVALID ROOM
    // ========================================================

    useEffect(() => {

        if (selectedRoomUnavailable) {

            setFormData((previous) => ({
                ...previous,
                roomId: ""
            }));

        }

    }, [selectedRoomUnavailable]);

    // ========================================================
    // SUBMIT / UPDATE SCHEDULE
    // ========================================================

    const handleSubmit = async (event) => {

        event.preventDefault();
        setError("");

        // ----------------------------------------------------
        // COURSE
        // ----------------------------------------------------

        if (!formData.courseId) {
            setError("Please select a course.");
            return;
        }

        // ----------------------------------------------------
        // SECTION
        // ----------------------------------------------------

        if (formData.sectionIds.length === 0) {
            setError("Please select at least one section.");
            return;
        }

        // ----------------------------------------------------
        // FACULTY
        // ----------------------------------------------------

        if (!formData.facultyId) {
            setError("Please select a faculty member.");
            return;
        }

        // ----------------------------------------------------
        // FACULTY AVAILABILITY
        // ----------------------------------------------------

        if (!selectedAvailability) {
            setError(
                `Faculty is not available on ${formatDay(formData.day)}.`
            );
            return;
        }

        // ----------------------------------------------------
        // ROOM
        // ----------------------------------------------------

        if (!formData.roomId) {
            setError("Please select a room.");
            return;
        }

        // ----------------------------------------------------
        // TIME
        // ----------------------------------------------------

        if (!formData.startTime || !formData.endTime) {
            setError("Please provide the schedule time.");
            return;
        }

        // ----------------------------------------------------
        // TIME ORDER
        // ----------------------------------------------------

        const requestedStart =
            timeToMinutes(formData.startTime);

        const requestedEnd =
            timeToMinutes(formData.endTime);

        if (requestedStart >= requestedEnd) {
            setError(
                "End time must be later than start time."
            );
            return;
        }

        // ----------------------------------------------------
        // ROOM AVAILABILITY
        // ----------------------------------------------------

        if (selectedRoomUnavailable) {
            setError(
                "The selected room is unavailable during this time."
            );
            return;
        }

        // ----------------------------------------------------
        // FACULTY AVAILABILITY TIME CHECK
        // ----------------------------------------------------

        const availableStart =
            timeToMinutes(selectedAvailability.startTime);

        const availableEnd =
            timeToMinutes(selectedAvailability.endTime);

        if (
            requestedStart < availableStart ||
            requestedEnd > availableEnd
        ) {
            setError(
                `Schedule must be within the faculty's availability (${formatTime(selectedAvailability.startTime, "12-hour")} - ${formatTime(selectedAvailability.endTime, "12-hour")}).`
            );
            return;
        }

        // ====================================================
        // UPDATE SCHEDULE
        // ====================================================

        try {

            setLoading(true);

            const selectedSection = sections.find(
                (section) =>
                    Number(section.id) ===
                    Number(formData.sectionId)
            );

            const semester =
                selectedSection?.curriculum?.academicPeriod?.semester ??
                selectedSection?.academicPeriod?.semester ??
                schedule.academicPeriod?.semester ??
                schedule.semester;

            if (!semester) {
                throw new Error(
                    "Unable to determine the semester for the selected section."
                );
            }

            const response = await updateSchedule(
                schedule.id,
                {
                    courseId: Number(formData.courseId),
                    facultyId: Number(formData.facultyId),
                    sectionId: Number(formData.sectionId),
                    sectionIds: [...formData.sectionIds],
                    roomId: Number(formData.roomId),
                    semester,
                    day: formData.day,
                    startTime: formData.startTime,
                    endTime: formData.endTime
                }
            );

            onUpdated(response.schedule ?? response);

        } catch (err) {

            console.error(
                "Failed to update schedule:",
                err
            );

            setError(
                err.message ||
                "Failed to update schedule."
            );

        } finally {

            setLoading(false);

        }

    };

    // ========================================================
    // DELETE SCHEDULE
    // ========================================================

    const handleDelete = async () => {

        try {

            setDeleting(true);
            setError("");

            await deleteSchedule(schedule.id);

            onDeleted();

        } catch (err) {

            console.error(
                "Failed to delete schedule:",
                err
            );

            setError(
                err.message ||
                "Failed to delete schedule."
            );

            setConfirmDelete(false);

        } finally {

            setDeleting(false);

        }

    };

    // ========================================================
    // MODAL
    // ========================================================

    const modal = (

        <div className="modal-overlay">

            <div className="schedule-modal">

                {/* =================================================
                    HEADER
                ================================================= */}

                <div className="modal-header">

                    <div>

                        <h2>
                            Edit Schedule
                        </h2>

                        <p>
                            Update the details of this class schedule.
                        </p>

                    </div>

                    <button
                        type="button"
                        className="modal-close"
                        onClick={onClose}
                        disabled={loading || deleting}
                    >
                        <X size={24} />
                    </button>

                </div>

                {/* =================================================
                    FORM
                ================================================= */}

                <form onSubmit={handleSubmit}>

                    <div className="modal-body">

                        {loadingData ? (

                            <div className="schedule-loading">
                                Loading scheduling data...
                            </div>

                        ) : (

                            <div className="schedule-form-grid">

                                {/* ---------------------------------
                                    PROGRAM
                                --------------------------------- */}

                                <div className="form-group">

                                    <label>
                                        PROGRAM
                                    </label>

                                    <select
                                        name="programId"
                                        value={formData.programId}
                                        onChange={handleChange}
                                        disabled={loading || deleting}
                                    >

                                        <option value="">
                                            Select Program
                                        </option>

                                        {programs.map((program) => (

                                            <option
                                                key={program.id}
                                                value={program.id}
                                            >
                                                {program.code}
                                                {" - "}
                                                {program.name}
                                            </option>

                                        ))}

                                    </select>

                                </div>

                                {/* ---------------------------------
                                    COURSE
                                --------------------------------- */}

                                <div className="form-group">

                                    <label>
                                        COURSE
                                    </label>

                                    <select
                                        name="courseId"
                                        value={formData.courseId}
                                        onChange={handleChange}
                                        disabled={loading || deleting}
                                    >

                                        <option value="">
                                            Select Course
                                        </option>

                                        {filteredCourses.map((course) => (

                                            <option
                                                key={course.id}
                                                value={course.id}
                                            >
                                                {course.code}
                                                {" - "}
                                                {course.name}
                                            </option>

                                        ))}

                                    </select>

                                    {scheduleSemester && (
                                        <span className="availability-hint">
                                            Filtered to {formatSemester(scheduleSemester)} subjects.
                                        </span>
                                    )}

                                </div>

                                {/* ---------------------------------
    SECTIONS TO MERGE
--------------------------------- */}

                                <div className="form-group">

                                    <label>
                                        SECTIONS TO MERGE
                                    </label>

                                    <div className="section-selection-list">

                                        {filteredSections.map((section) => (

                                            <label
                                                key={section.id}
                                                className="section-selection-item"
                                            >

                                                <input
                                                    type="checkbox"
                                                    checked={formData.sectionIds.includes(
                                                        Number(section.id)
                                                    )}
                                                    onChange={() =>
                                                        handleSectionToggle(section.id)
                                                    }
                                                    disabled={loading || deleting}
                                                />

                                                <span>
                                                    {section.name}
                                                </span>

                                            </label>

                                        ))}

                                        {filteredSections.length === 0 && (
                                            <p>No sections available.</p>
                                        )}

                                    </div>

                                    <span className="availability-hint">
                                        Select one or more sections to assign to this schedule.
                                        The first selected section will be the primary section.
                                    </span>

                                </div>

                                {/* ---------------------------------
                                    FACULTY
                                --------------------------------- */}

                                <div className="form-group">

                                    <label>
                                        FACULTY
                                    </label>

                                    <select
                                        name="facultyId"
                                        value={formData.facultyId}
                                        onChange={handleChange}
                                        disabled={loading || deleting}
                                    >

                                        <option value="">
                                            Select Faculty
                                        </option>

                                        {faculty.map((member) => (

                                            <option
                                                key={member.id}
                                                value={member.id}
                                            >
                                                {member.name}
                                                {" ("}
                                                {member.classification === "PART_TIME"
                                                    ? "Part-Time"
                                                    : "Full-Time"}
                                                {")"}
                                            </option>

                                        ))}

                                    </select>

                                </div>

                                {/* ---------------------------------
                                    FACULTY AVAILABILITY
                                --------------------------------- */}

                                {selectedFaculty && (

                                    <div className="faculty-availability">

                                        <div className="faculty-availability-header">

                                            <strong>
                                                Faculty Availability
                                            </strong>

                                        </div>

                                        {facultyAvailabilities.length === 0 ? (

                                            <div className="faculty-availability-empty">
                                                No availability has been configured
                                                for this faculty member.
                                            </div>

                                        ) : (

                                            <div className="faculty-availability-list">

                                                {DAYS.map((day) => {

                                                    const availability =
                                                        facultyAvailabilities.find(
                                                            (item) =>
                                                                item.day === day.value
                                                        );

                                                    return (

                                                        <div
                                                            key={day.value}
                                                            className={`
                                                                availability-item
                                                                ${day.value === formData.day
                                                                    ? "selected"
                                                                    : ""
                                                                }
                                                                ${availability
                                                                    ? ""
                                                                    : "unavailable"
                                                                }
                                                            `}
                                                        >

                                                            <span>
                                                                {day.label}
                                                            </span>

                                                            <span>

                                                                {availability ? (
                                                                    <>
                                                                        {formatTime(availability.startTime, "12-hour")}
                                                                        {" - "}
                                                                        {formatTime(availability.endTime, "12-hour")}
                                                                    </>
                                                                ) : (
                                                                    "Unavailable"
                                                                )}

                                                            </span>

                                                        </div>

                                                    );

                                                })}

                                            </div>

                                        )}

                                    </div>

                                )}

                                {/* ---------------------------------
                                    DAY
                                --------------------------------- */}

                                <div className="form-group">

                                    <label>
                                        DAY
                                    </label>

                                    <select
                                        name="day"
                                        value={formData.day}
                                        onChange={handleChange}
                                        disabled={loading || deleting}
                                    >

                                        {DAYS.map((day) => (

                                            <option
                                                key={day.value}
                                                value={day.value}
                                            >
                                                {day.label}
                                            </option>

                                        ))}

                                    </select>

                                </div>

                                {/* ---------------------------------
    SELECTED DAY FREE TIME
--------------------------------- */}

                                {formData.facultyId && (

                                    selectedAvailability ? (

                                        <div className="selected-day-availability">

                                            <strong>
                                                Available on {formatDay(formData.day)}
                                            </strong>

                                            {facultyFreeTimeSlots.length === 0 ? (

                                                <span>
                                                    No free time remaining
                                                </span>

                                            ) : (

                                                <span>
                                                    {facultyFreeTimeSlots.map((slot, index) => (
                                                        <span key={index}>
                                                            {index > 0 && " | "}
                                                            {formatTimeSlot(slot.start)}
                                                            {" - "}
                                                            {formatTimeSlot(slot.end)}
                                                        </span>
                                                    ))}
                                                </span>

                                            )}

                                        </div>

                                    ) : (

                                        <div className="selected-day-unavailable">
                                            Faculty is not available on {formatDay(formData.day)}.
                                        </div>

                                    )

                                )}

                                {/* ---------------------------------
                                    START TIME
                                --------------------------------- */}

                                <div className="form-group">

                                    <label>
                                        START TIME
                                    </label>

                                    <input
                                        type="time"
                                        name="startTime"
                                        value={formData.startTime}
                                        onChange={handleChange}
                                        min={selectedAvailability?.startTime}
                                        max={selectedAvailability?.endTime}
                                        disabled={
                                            loading ||
                                            deleting ||
                                            !selectedAvailability
                                        }
                                    />

                                </div>

                                {/* ---------------------------------
                                    END TIME
                                --------------------------------- */}

                                <div className="form-group">

                                    <label>
                                        END TIME
                                    </label>

                                    <input
                                        type="time"
                                        name="endTime"
                                        value={formData.endTime}
                                        onChange={handleChange}
                                        min={selectedAvailability?.startTime}
                                        max={selectedAvailability?.endTime}
                                        disabled={
                                            loading ||
                                            deleting ||
                                            !selectedAvailability
                                        }
                                    />

                                </div>

                                {/* ---------------------------------
                                    ROOM
                                --------------------------------- */}

                                <div className="form-group">

                                    <label>
                                        ROOM
                                    </label>

                                    <select
                                        name="roomId"
                                        value={formData.roomId}
                                        onChange={handleChange}
                                        disabled={loading || deleting}
                                    >

                                        <option value="">
                                            Select Room
                                        </option>

                                        {rooms.map((room) => {

                                            const unavailable =
                                                isRoomUnavailable(room);

                                            return (

                                                <option
                                                    key={room.id}
                                                    value={room.id}
                                                    disabled={unavailable}
                                                >
                                                    {room.name}
                                                    {unavailable && " (Unavailable)"}
                                                </option>

                                            );

                                        })}

                                    </select>

                                    <span className="availability-hint">
                                        Rooms marked as unavailable already
                                        have a schedule during the selected
                                        day and time.
                                    </span>

                                </div>

                            </div>

                        )}

                        {/* =================================================
                            DELETE CONFIRMATION
                        ================================================= */}

                        {confirmDelete && (

                            <div
                                className="schedule-delete-confirmation"
                                role="alert"
                            >

                                <strong>
                                    Delete this schedule?
                                </strong>

                                <p>
                                    This action cannot be undone.
                                </p>

                                <div>

                                    <button
                                        type="button"
                                        className="modal-cancel"
                                        onClick={() => setConfirmDelete(false)}
                                        disabled={deleting}
                                    >
                                        KEEP SCHEDULE
                                    </button>

                                    <button
                                        type="button"
                                        className="schedule-delete-confirm-button"
                                        onClick={handleDelete}
                                        disabled={deleting}
                                    >
                                        {deleting
                                            ? "DELETING..."
                                            : "CONFIRM DELETE"
                                        }
                                    </button>

                                </div>

                            </div>

                        )}

                        {/* =================================================
                            ERROR
                        ================================================= */}

                        {error && (

                            <div className="form-error">
                                {error}
                            </div>

                        )}

                    </div>

                    {/* =================================================
                        FOOTER
                    ================================================= */}

                    <div className="modal-footer">

                        <button
                            type="button"
                            className="schedule-delete-button"
                            onClick={() => {
                                setError("");
                                setConfirmDelete(true);
                            }}
                            disabled={
                                loading ||
                                deleting ||
                                loadingData ||
                                confirmDelete
                            }
                        >
                            <Trash2 size={15} />
                            DELETE
                        </button>

                        <button
                            type="button"
                            className="modal-cancel"
                            onClick={onClose}
                            disabled={loading || deleting}
                        >
                            CANCEL
                        </button>

                        <button
                            type="submit"
                            className="modal-submit"
                            disabled={
                                loading ||
                                deleting ||
                                loadingData ||
                                confirmDelete
                            }
                        >
                            {loading
                                ? "SAVING..."
                                : "UPDATE SCHEDULE"
                            }
                        </button>

                    </div>

                </form>

            </div>

        </div>

    );

    // ========================================================
    // PORTAL
    // ========================================================

    return createPortal(
        modal,
        document.body
    );

}

export default EditScheduleModal;