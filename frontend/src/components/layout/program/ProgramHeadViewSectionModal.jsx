import { createPortal } from "react-dom";
import { X, BookOpen, CalendarDays, Users, Clock } from "lucide-react";

const formatSemester = (semester) => {
    switch (semester) {
        case "FIRST":
            return "1st Semester";
        case "SECOND":
            return "2nd Semester";
        case "SUMMER":
            return "Summer";
        default:
            return semester || "-";
    }
};

const formatStatus = (status) => {
    switch (status) {
        case "ACTIVE":
            return "Active";
        case "ARCHIVED":
            return "Archived";
        default:
            return status || "-";
    }
};

const formatTime = (time) => {
    if (!time) {
        return "-";
    }

    const [hours, minutes] = String(time).split(":");
    const hour = Number(hours);

    if (Number.isNaN(hour)) {
        return time;
    }

    const period = hour >= 12 ? "PM" : "AM";
    const displayHour =
        hour % 12 === 0 ? 12 : hour % 12;

    return `${displayHour}:${minutes} ${period}`;
};

const formatDay = (day) => {
    if (!day) {
        return "-";
    }

    return day.charAt(0) + day.slice(1).toLowerCase();
};

const ProgramHeadViewSectionModal = ({
    section,
    loading = false,
    error = "",
    onClose
}) => {
    const schedules = section?.schedules || [];

    const totalSchedules = schedules.length;

    const totalHours = schedules.reduce(
        (total, schedule) => {
            if (!schedule.startTime || !schedule.endTime) {
                return total;
            }

            const [startHour, startMinute] =
                String(schedule.startTime)
                    .split(":")
                    .map(Number);

            const [endHour, endMinute] =
                String(schedule.endTime)
                    .split(":")
                    .map(Number);

            const start =
                startHour * 60 + startMinute;

            const end =
                endHour * 60 + endMinute;

            if (end <= start) {
                return total;
            }

            return total + (end - start) / 60;
        },
        0
    );

    const modal = (
        <div
            className="modal-overlay"
            onMouseDown={(event) => {
                if (
                    event.target ===
                    event.currentTarget
                ) {
                    onClose();
                }
            }}
        >
            <div
                className="program-head-section-modal"
                onMouseDown={(event) =>
                    event.stopPropagation()
                }
            >
                <div className="program-head-section-modal-header">
                    <div>
                        <span>SECTION DETAILS</span>
                        <h2>
                            {section?.name || "-"}
                        </h2>
                    </div>

                    <button
                        type="button"
                        className="program-head-section-modal-close"
                        onClick={onClose}
                        aria-label="Close"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="program-head-section-modal-body">
                    {loading ? (
                        <div className="program-head-section-modal-loading">
                            <div className="program-head-section-modal-spinner" />
                            <p>
                                Loading section details...
                            </p>
                        </div>
                    ) : error ? (
                        <div className="program-head-section-modal-error">
                            {error}
                        </div>
                    ) : section ? (
                        <>
                            <div className="program-head-section-modal-summary">
                                <div className="program-head-section-detail-card">
                                    <BookOpen size={18} />

                                    <div>
                                        <span>
                                            CURRICULUM
                                        </span>

                                        <strong>
                                            {section.curriculum
                                                ?.name ||
                                                "-"}
                                        </strong>

                                        {section.curriculum
                                            ?.versionName && (
                                            <small>
                                                {
                                                    section
                                                        .curriculum
                                                        .versionName
                                                }
                                            </small>
                                        )}
                                    </div>
                                </div>

                                <div className="program-head-section-detail-card">
                                    <CalendarDays size={18} />

                                    <div>
                                        <span>
                                            SCHOOL YEAR
                                        </span>

                                        <strong>
                                            {section
                                                .curriculum
                                                ?.schoolYear ||
                                                section
                                                    .academicPeriod
                                                    ?.schoolYear ||
                                                "-"}
                                        </strong>

                                        <small>
                                            {formatSemester(
                                                section
                                                    .academicPeriod
                                                    ?.semester
                                            )}
                                        </small>
                                    </div>
                                </div>

                                <div className="program-head-section-detail-card">
                                    <Users size={18} />

                                    <div>
                                        <span>
                                            SCHEDULES
                                        </span>

                                        <strong>
                                            {totalSchedules}
                                        </strong>

                                        <small>
                                            scheduled classes
                                        </small>
                                    </div>
                                </div>

                                <div className="program-head-section-detail-card">
                                    <Clock size={18} />

                                    <div>
                                        <span>
                                            WEEKLY HOURS
                                        </span>

                                        <strong>
                                            {totalHours.toFixed(
                                                1
                                            )}
                                        </strong>

                                        <small>
                                            total hours
                                        </small>
                                    </div>
                                </div>
                            </div>

                            <div className="program-head-section-info-grid">
                                <div>
                                    <span>
                                        SECTION NAME
                                    </span>

                                    <strong>
                                        {section.name ||
                                            "-"}
                                    </strong>
                                </div>

                                <div>
                                    <span>
                                        PROGRAM
                                    </span>

                                    <strong>
                                        {section.program
                                            ?.name ||
                                            "-"}
                                    </strong>
                                </div>

                                <div>
                                    <span>
                                        CURRICULUM
                                    </span>

                                    <strong>
                                        {section.curriculum
                                            ?.name ||
                                            "-"}
                                    </strong>
                                </div>

                                <div>
                                    <span>
                                        SCHOOL YEAR
                                    </span>

                                    <strong>
                                        {section.curriculum
                                            ?.schoolYear ||
                                            section
                                                .academicPeriod
                                                ?.schoolYear ||
                                            "-"}
                                    </strong>
                                </div>

                                <div>
                                    <span>
                                        SEMESTER
                                    </span>

                                    <strong>
                                        {formatSemester(
                                            section
                                                .academicPeriod
                                                ?.semester
                                        )}
                                    </strong>
                                </div>

                                <div>
                                    <span>
                                        STATUS
                                    </span>

                                    <strong>
                                        {formatStatus(
                                            section.status
                                        )}
                                    </strong>
                                </div>
                            </div>

                            <div className="program-head-section-schedule">
                                <div className="program-head-section-schedule-header">
                                    <div>
                                        <span>
                                            CLASS SCHEDULE
                                        </span>

                                        <h3>
                                            Assigned Schedule
                                        </h3>
                                    </div>
                                </div>

                                {schedules.length ===
                                0 ? (
                                    <div className="program-head-section-no-schedules">
                                        No schedules have
                                        been assigned to
                                        this section.
                                    </div>
                                ) : (
                                    <div className="program-head-section-schedule-table-wrapper">
                                        <table className="program-head-section-schedule-table">
                                            <thead>
                                                <tr>
                                                    <th>
                                                        DAY
                                                    </th>
                                                    <th>
                                                        TIME
                                                    </th>
                                                    <th>
                                                        SUBJECT
                                                    </th>
                                                    <th>
                                                        FACULTY
                                                    </th>
                                                    <th>
                                                        ROOM
                                                    </th>
                                                </tr>
                                            </thead>

                                            <tbody>
                                                {schedules.map(
                                                    (
                                                        schedule
                                                    ) => (
                                                        <tr
                                                            key={
                                                                schedule.id
                                                            }
                                                        >
                                                            <td>
                                                                {formatDay(
                                                                    schedule.day
                                                                )}
                                                            </td>

                                                            <td>
                                                                {formatTime(
                                                                    schedule.startTime
                                                                )}{" "}
                                                                -{" "}
                                                                {formatTime(
                                                                    schedule.endTime
                                                                )}
                                                            </td>

                                                            <td>
                                                                <strong>
                                                                    {schedule
                                                                        .course
                                                                        ?.code ||
                                                                        "-"}
                                                                </strong>

                                                                <div>
                                                                    {schedule
                                                                        .course
                                                                        ?.name ||
                                                                        "-"}
                                                                </div>
                                                            </td>

                                                            <td>
                                                                {schedule
                                                                    .faculty
                                                                    ?.name ||
                                                                    "-"}
                                                            </td>

                                                            <td>
                                                                {schedule
                                                                    .room
                                                                    ?.name ||
                                                                    schedule
                                                                        .room
                                                                        ?.roomNumber ||
                                                                    "-"}
                                                            </td>
                                                        </tr>
                                                    )
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        </>
                    ) : null}
                </div>

                <div className="program-head-section-modal-footer">
                    <button
                        type="button"
                        onClick={onClose}
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );

    return createPortal(
        modal,
        document.body
    );
};

export default ProgramHeadViewSectionModal;