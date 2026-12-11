import { useEffect, useMemo, useState } from "react";
import {
    ChevronDown,
    FileDown,
} from "lucide-react";

import jsPDF from "jspdf";

import {
    getMyFacultyProfile,
    getMyFacultySchedules,
} from "../../services/facultyService";

import "../../styles/faculty/mySchedule.css";

const DAYS = [
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY",
];

const DAY_LABELS = {
    MONDAY: "MON",
    TUESDAY: "TUE",
    WEDNESDAY: "WED",
    THURSDAY: "THU",
    FRIDAY: "FRI",
    SATURDAY: "SAT",
};

const DAY_INDEX = {
    MONDAY: 0,
    TUESDAY: 1,
    WEDNESDAY: 2,
    THURSDAY: 3,
    FRIDAY: 4,
    SATURDAY: 5,
};

const START_HOUR = 7;
const END_HOUR = 21;
const SLOT_MINUTES = 15;

const formatTime = (time) => {
    if (!time) return "";

    const [hourString, minuteString] = time.split(":");

    let hour = Number(hourString);
    const minute = Number(minuteString);

    const period = hour >= 12 ? "PM" : "AM";

    if (hour === 0) {
        hour = 12;
    } else if (hour > 12) {
        hour -= 12;
    }

    return `${hour}:${String(minute).padStart(2, "0")} ${period}`;
};

const minutesFromStart = (time) => {
    if (!time) return 0;

    const [hours, minutes] = time.split(":").map(Number);

    return hours * 60 + minutes - START_HOUR * 60;
};

const getDuration = (startTime, endTime) => {
    if (!startTime || !endTime) {
        return SLOT_MINUTES;
    }

    const start = minutesFromStart(startTime);
    const end = minutesFromStart(endTime);

    return Math.max(end - start, SLOT_MINUTES);
};

const getScheduleComponent = (schedule) => {
    return String(schedule?.component || "").toUpperCase();
};

const getCategoryClass = (schedule) => {
    return getScheduleComponent(schedule) === "LABORATORY"
        ? "laboratory"
        : "lecture";
};

const getCategoryLabel = (schedule) => {
    const component = getScheduleComponent(schedule);

    if (component === "LABORATORY") {
        return "Laboratory";
    }

    if (component === "LECTURE_AND_LAB") {
        return "Lecture + Lab";
    }

    return "Lecture";
};

const formatScheduleLocation = (schedule) => {
    const room = schedule.room;

    if (!room) {
        return "Room TBA";
    }

    return room.name || "Room TBA";
};

const getTodayName = () => {
    const day = new Date().getDay();

    const mapping = {
        0: null,
        1: "MONDAY",
        2: "TUESDAY",
        3: "WEDNESDAY",
        4: "THURSDAY",
        5: "FRIDAY",
        6: "SATURDAY",
    };

    return mapping[day];
};

function MySchedule() {
    const [faculty, setFaculty] = useState(null);
    const [schedules, setSchedules] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const today = getTodayName();

    useEffect(() => {
        const loadSchedule = async () => {
            try {
                setLoading(true);
                setError("");

                const profile = await getMyFacultyProfile();

                if (!profile) {
                    throw new Error(
                        "Faculty profile could not be found."
                    );
                }

                setFaculty(profile);

                const facultySchedules =
                    await getMyFacultySchedules(profile.id);

                setSchedules(
                    Array.isArray(facultySchedules)
                        ? facultySchedules
                        : facultySchedules?.schedules || []
                );
            } catch (err) {
                console.error(
                    "Failed to load faculty schedule:",
                    err
                );

                setError(
                    err.message ||
                    "Unable to load your schedule. Please try again."
                );
            } finally {
                setLoading(false);
            }
        };

        loadSchedule();
    }, []);

    const sortedSchedules = useMemo(() => {
        return [...schedules].sort((a, b) => {
            const dayA = DAY_INDEX[a.day] ?? 99;
            const dayB = DAY_INDEX[b.day] ?? 99;

            if (dayA !== dayB) {
                return dayA - dayB;
            }

            return (a.startTime || "").localeCompare(
                b.startTime || ""
            );
        });
    }, [schedules]);

    const academicPeriod = sortedSchedules.find(
        (schedule) => schedule.academicPeriod
    )?.academicPeriod;

    const semester =
        academicPeriod?.semester ||
        sortedSchedules.find((schedule) => schedule.semester)?.semester;

    const schoolYear = academicPeriod?.schoolYear;

    const totalClasses = schedules.length;

    const totalUnits = useMemo(() => {
        const uniqueCourses = new Map();

        schedules.forEach((schedule) => {
            if (schedule.course?.id) {
                uniqueCourses.set(
                    schedule.course.id,
                    Number(schedule.course.units) || 0
                );
            }
        });

        return [...uniqueCourses.values()].reduce(
            (total, units) => total + units,
            0
        );
    }, [schedules]);

    const weeklyHours = useMemo(() => {
        const minutes = schedules.reduce(
            (total, schedule) =>
                total +
                getDuration(
                    schedule.startTime,
                    schedule.endTime
                ),
            0
        );

        return minutes / 60;
    }, [schedules]);

    const todaySchedules = useMemo(() => {
        if (!today) {
            return [];
        }

        return sortedSchedules.filter(
            (schedule) => schedule.day === today
        );
    }, [sortedSchedules, today]);

    const getAvailabilityText = () => {
        if (!faculty?.availabilities?.length) {
            return "No availability information has been set.";
        }

        const availability = [...faculty.availabilities].sort(
            (a, b) =>
                (DAY_INDEX[a.day] ?? 99) -
                (DAY_INDEX[b.day] ?? 99)
        );

        return availability
            .map(
                (item) =>
                    `${DAY_LABELS[item.day]} ${formatTime(
                        item.startTime
                    )}–${formatTime(item.endTime)}`
            )
            .join(" • ");
    };

    const handleExportPdf = () => {
        const doc = new jsPDF({
            orientation: "landscape",
            unit: "mm",
            format: "a4",
        });

        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();

        const margin = 10;

        // Header
        doc.setFillColor(2, 11, 32);
        doc.rect(0, 0, pageWidth, 28, "F");

        doc.setTextColor(255, 255, 255);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(18);
        doc.text("ScheduLogic", margin, 11);

        doc.setFontSize(8);
        doc.setFont("helvetica", "normal");
        doc.text("FACULTY SCHEDULE", margin, 17);

        // Faculty information
        doc.setTextColor(7, 21, 47);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);

        doc.text(
            faculty?.name || "Faculty Schedule",
            margin,
            38
        );

        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);

        const facultyDetails = [
            faculty?.department
                ? faculty.department
                : null,
            faculty?.program?.code
                ? faculty.program.code
                : null,
            faculty?.classification
                ? faculty.classification.replace("_", " ")
                : null,
        ].filter(Boolean);

        if (facultyDetails.length > 0) {
            doc.text(
                facultyDetails.join("  •  "),
                margin,
                44
            );
        }

        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);
        doc.setTextColor(7, 21, 47);

        doc.text(
            `Semester: ${semester || "—"}    Academic Year: ${schoolYear || "—"}`,
            margin,
            50
        );

        // Calendar dimensions
        const calendarTop = 56;
        const timeColumnWidth = 20;
        const calendarWidth = pageWidth - margin * 2;
        const dayWidth =
            (calendarWidth - timeColumnWidth) / DAYS.length;

        const calendarHeight = 130;
        const hourHeight =
            calendarHeight / (END_HOUR - START_HOUR);

        // Header row
        doc.setFillColor(2, 11, 32);
        doc.rect(
            margin,
            calendarTop,
            calendarWidth,
            9,
            "F"
        );

        doc.setTextColor(255, 255, 255);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7);

        doc.text(
            "TIME",
            margin + 3,
            calendarTop + 6
        );

        DAYS.forEach((day, index) => {
            const x =
                margin +
                timeColumnWidth +
                index * dayWidth;

            doc.text(
                DAY_LABELS[day],
                x + dayWidth / 2,
                calendarTop + 6,
                {
                    align: "center",
                }
            );
        });

        // Calendar background
        doc.setFillColor(255, 255, 255);
        doc.rect(
            margin,
            calendarTop + 9,
            calendarWidth,
            calendarHeight,
            "F"
        );



        // Grid: 15-minute intervals
        const totalSlots =
            ((END_HOUR - START_HOUR) * 60) / SLOT_MINUTES;

        const slotHeight = calendarHeight / totalSlots;
        const dayStartX = margin + timeColumnWidth;

        for (let index = 0; index <= totalSlots; index++) {
            const totalMinutes = index * SLOT_MINUTES;

            const y =
                calendarTop +
                9 +
                index * slotHeight;

            const isFullHour = index % 4 === 0;
            const isHalfHour = index % 2 === 0;

            // Draw horizontal lines ONLY across the day columns.
            // The time column remains clear of horizontal lines.
            if (isFullHour) {
                doc.setDrawColor(190, 198, 208);
                doc.setLineWidth(0.35);
            } else if (isHalfHour) {
                doc.setDrawColor(220, 225, 232);
                doc.setLineWidth(0.25);
            } else {
                doc.setDrawColor(237, 240, 244);
                doc.setLineWidth(0.15);
            }

            doc.line(
                dayStartX,
                y,
                margin + calendarWidth,
                y
            );

            // Display every 15-minute time label
            // centered between two horizontal grid lines.
            if (index < totalSlots) {
                const currentMinutes =
                    START_HOUR * 60 + totalMinutes;

                const hour = Math.floor(currentMinutes / 60);
                const minute = currentMinutes % 60;

                const timeLabel = formatTime(
                    `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`
                );

                doc.setTextColor(60, 68, 80);
                doc.setFont(
                    "helvetica",
                    isFullHour ? "bold" : "normal"
                );
                doc.setFontSize(4.5);

                doc.text(
                    timeLabel,
                    margin + timeColumnWidth / 2,
                    y + slotHeight / 2 + 0.55,
                    {
                        align: "center",
                    }
                );
            }
        }


        // Vertical day lines
        for (let index = 0; index <= DAYS.length; index++) {
            const x =
                margin +
                timeColumnWidth +
                index * dayWidth;

            doc.line(
                x,
                calendarTop + 9,
                x,
                calendarTop + 9 + calendarHeight
            );
        }

        // Schedule events
        sortedSchedules.forEach((schedule) => {
            const dayIndex = DAY_INDEX[schedule.day];

            if (dayIndex === undefined) {
                return;
            }

            const startMinutes =
                minutesFromStart(schedule.startTime);

            const duration = getDuration(
                schedule.startTime,
                schedule.endTime
            );

            const eventX =
                margin +
                timeColumnWidth +
                dayIndex * dayWidth +
                1;

            const eventY =
                calendarTop +
                9 +
                (startMinutes / 60) * hourHeight +
                0.8;

            const eventWidth = dayWidth - 2;

            const eventHeight = Math.max(
                (duration / 60) * hourHeight - 1.6,
                7
            );

            const component = getScheduleComponent(schedule);

            if (component === "LABORATORY") {
                // Laboratory - Amber
                doc.setFillColor(255, 247, 229);
                doc.setDrawColor(232, 168, 0);
                doc.setTextColor(138, 75, 8);
            } else {
                // Lecture - Blue
                doc.setFillColor(237, 245, 255);
                doc.setDrawColor(67, 136, 232);
                doc.setTextColor(22, 78, 155);
            }

            doc.roundedRect(
                eventX,
                eventY,
                eventWidth,
                eventHeight,
                1,
                1,
                "FD"
            );

            const textX = eventX + 2;
            let textY = eventY + 4;

            doc.setFont("helvetica", "bold");
            doc.setFontSize(6.5);

            const subjectName =
                schedule.course?.name ||
                schedule.course?.code ||
                "Subject";
            const subjectLines = doc.splitTextToSize(
                subjectName,
                eventWidth - 4
            ).slice(0, 2);

            doc.text(
                subjectLines,
                textX,
                textY
            );

            textY += subjectLines.length * 3;

            doc.setFont("helvetica", "normal");
            doc.setFontSize(5.2);

            const categoryLabel =
                getCategoryLabel(schedule);

            if (eventHeight >= 14) {
                doc.text(
                    categoryLabel,
                    textX,
                    textY
                );

                textY += 3;

                if (eventHeight >= 20) {
                    doc.text(
                        formatScheduleLocation(schedule),
                        textX,
                        textY
                    );

                    textY += 3;

                    doc.text(
                        schedule.section?.name || "",
                        textX,
                        textY
                    );
                }
            }
        });

        // Footer
        const footerY = pageHeight - 8;

        doc.setDrawColor(220, 225, 232);
        doc.line(
            margin,
            footerY - 3,
            pageWidth - margin,
            footerY - 3
        );

        doc.setTextColor(140, 148, 160);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(6);

        doc.text(
            "Generated by ScheduLogic",
            margin,
            footerY
        );

        doc.text(
            `Total Classes: ${totalClasses}  •  Weekly Hours: ${weeklyHours}`,
            pageWidth - margin,
            footerY,
            {
                align: "right",
            }
        );

        const safeName = (
            faculty?.name || "Faculty"
        )
            .replace(/[^a-z0-9]+/gi, "-")
            .replace(/^-|-$/g, "");

        doc.save(`My-Schedule-${safeName}.pdf`);
    };

    if (loading) {
        return (
            <div className="faculty-schedule-page">
                <div className="faculty-schedule-loading">
                    <div className="faculty-loading-spinner" />
                    <p>Loading your schedule...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="faculty-schedule-page">
                <div className="faculty-schedule-error">
                    <h2>Unable to load schedule</h2>
                    <p>{error}</p>
                </div>
            </div>
        );
    }

    return (
        <div className="faculty-schedule-page">

            {/* PAGE HEADER */}

            <div className="faculty-content-header">
                <h1>
                    My Schedule
                    <span>
                        {" "}
                        — {faculty?.name || "Faculty"}
                    </span>
                </h1>

                <div className="faculty-header-actions">
                    <button
                        type="button"
                        className="print-schedule-button"
                        onClick={handleExportPdf}
                    >
                        <FileDown size={16} />
                        Print to PDF
                    </button>
                </div>
            </div>

            {/* SCHEDULE AREA */}

            <div className="faculty-schedule-layout">

                {/* LEFT INFORMATION PANEL */}

                <div className="faculty-info-column">

                    <section className="faculty-info-card">

                        <h2>FACULTY INFO</h2>

                        <div className="faculty-info-divider" />

                        <div className="faculty-info-field">
                            <span>NAME</span>

                            <strong>
                                {faculty?.name || "—"}
                            </strong>
                        </div>

                        <div className="faculty-info-field">
                            <span>
                                DEPARTMENT / PROGRAM
                            </span>

                            <strong>
                                {faculty?.program?.name ||
                                    faculty?.program?.code ||
                                    "—"}
                            </strong>
                        </div>

                        <div className="faculty-info-field">
                            <span>
                                FACULTY CLASSIFICATION
                            </span>

                            <strong>
                                {faculty?.classification ===
                                    "PART_TIME"
                                    ? "Part-Time"
                                    : "Full-Time"}
                            </strong>
                        </div>

                        <div className="faculty-info-field">
                            <span>CURRENT LOAD</span>

                            <div className="faculty-load">

                                <strong>
                                    {totalUnits}/30 units
                                </strong>

                                <div className="faculty-load-bar">
                                    <div
                                        className="faculty-load-fill"
                                        style={{
                                            width: `${Math.min(
                                                (totalUnits / 30) *
                                                100,
                                                100
                                            )}%`,
                                        }}
                                    />
                                </div>

                            </div>
                        </div>

                        <div className="faculty-info-field">
                            <span>TOTAL CLASSES</span>

                            <strong>
                                {totalClasses}
                            </strong>
                        </div>

                        <div className="faculty-info-field">
                            <span>
                                WEEKLY TEACHING HOURS
                            </span>

                            <strong>
                                {weeklyHours.toFixed(1)} hrs
                            </strong>
                        </div>

                        <div className="faculty-legend">

                            <span className="faculty-legend-title">
                                LEGEND
                            </span>

                            <div className="legend-item">
                                <span className="legend-box lecture" />
                                Lecture
                            </div>

                            <div className="legend-item">
                                <span className="legend-box laboratory" />
                                Laboratory
                            </div>

                        </div>

                    </section>

                    {/* AVAILABILITY */}

                    <section className="session-card">

                        <div>
                            <h3>
                                Session Availability
                            </h3>

                            <p>
                                {getAvailabilityText()}
                            </p>
                        </div>

                        <div className="session-decoration">
                            <span />
                            <span />
                            <span />
                        </div>

                    </section>

                </div>

                {/* CALENDAR */}

                <section className="calendar-card">

                    <div className="calendar-header">

                        <div className="calendar-time-header">
                            TIME
                        </div>

                        {DAYS.map((day) => (
                            <div
                                key={day}
                                className={`calendar-day-header ${today === day
                                    ? "today"
                                    : ""
                                    }`}
                            >
                                {DAY_LABELS[day]}
                            </div>
                        ))}

                    </div>

                    <div className="calendar-body">

                        {/* TIME COLUMN */}

                        <div className="calendar-time-column">

                            {Array.from(
                                {
                                    length:
                                        ((END_HOUR - START_HOUR) * 60) / SLOT_MINUTES + 1,
                                },
                                (_, index) => {
                                    const totalMinutes =
                                        START_HOUR * 60 + index * SLOT_MINUTES;

                                    const hour = Math.floor(totalMinutes / 60);
                                    const minute = totalMinutes % 60;

                                    return (
                                        <div
                                            key={`${hour}-${minute}`}
                                            className="calendar-time-label"
                                        >
                                            {formatTime(
                                                `${String(hour).padStart(2, "0")}:${String(
                                                    minute
                                                ).padStart(2, "0")}`
                                            )}
                                        </div>
                                    );
                                }
                            )}

                        </div>

                        {/* DAY COLUMNS */}

                        <div className="calendar-columns">

                            {DAYS.map((day) => (
                                <div
                                    key={day}
                                    className="calendar-day-column"
                                >

                                    {Array.from(
                                        {
                                            length:
                                                ((END_HOUR -
                                                    START_HOUR) *
                                                    60) /
                                                SLOT_MINUTES,
                                        },
                                        (_, index) => {
                                            const slotHour =
                                                START_HOUR +
                                                Math.floor(index / 4);

                                            const slotMinute = String(
                                                (index % 4) * 15
                                            ).padStart(2, "0");

                                            return (
                                                <div
                                                    key={`${day}-${slotHour}-${slotMinute}`}
                                                    className="calendar-slot"
                                                />
                                            );
                                        }
                                    )}

                                    {sortedSchedules
                                        .filter(
                                            (schedule) =>
                                                schedule.day ===
                                                day
                                        )
                                        .map((schedule) => {
                                            const duration =
                                                getDuration(
                                                    schedule.startTime,
                                                    schedule.endTime
                                                );

                                            const categoryClass =
                                                getCategoryClass(schedule);

                                            /*
                                             * The calendar has
                                             * 25.5px per 30-minute
                                             * slot, which equals
                                             * 51px per hour.
                                             */
                                            const PIXELS_PER_MINUTE =
                                                51 / 60;

                                            const top =
                                                minutesFromStart(
                                                    schedule.startTime
                                                ) *
                                                PIXELS_PER_MINUTE;

                                            const height =
                                                Math.max(
                                                    duration *
                                                    PIXELS_PER_MINUTE,
                                                    52
                                                );

                                            return (
                                                <div
                                                    key={
                                                        schedule.id
                                                    }
                                                    className={`schedule-event ${categoryClass}`}
                                                    style={{
                                                        top: `${top}px`,
                                                        height: `${height}px`,
                                                    }}
                                                >
                                                    <strong>
                                                        {
                                                            schedule
                                                                .course
                                                                ?.name ||
                                                            schedule
                                                                .course
                                                                ?.code ||
                                                            "Subject"
                                                        }
                                                    </strong>

                                                    <span>
                                                        {getCategoryLabel(schedule)}
                                                    </span>

                                                    <small>
                                                        {formatScheduleLocation(
                                                            schedule
                                                        )}
                                                    </small>

                                                    <small>
                                                        {
                                                            schedule
                                                                .section
                                                                ?.code
                                                        }
                                                    </small>
                                                </div>
                                            );
                                        })}

                                </div>
                            ))}

                        </div>

                    </div>

                </section>

            </div>

            {/* TODAY'S CLASSES */}

            <section className="today-classes-card">

                <div className="today-classes-header">

                    <div>
                        <span>QUICK VIEW</span>

                        <h2>
                            {today
                                ? "Today's Classes"
                                : "Upcoming Classes"}
                        </h2>
                    </div>

                    <strong>
                        {todaySchedules.length}{" "}
                        {todaySchedules.length === 1
                            ? "class"
                            : "classes"}
                    </strong>

                </div>

                {todaySchedules.length === 0 ? (
                    <div className="no-classes">
                        <p>
                            You have no classes scheduled
                            for today.
                        </p>
                    </div>
                ) : (
                    <div className="today-class-list">

                        {todaySchedules.map((schedule) => (
                            <div
                                key={schedule.id}
                                className={`today-class-item ${getCategoryClass(
                                    schedule
                                )}`}
                            >

                                <div>
                                    <strong>
                                        {
                                            schedule.course
                                                ?.code
                                        }
                                    </strong>

                                    <span>
                                        {
                                            schedule.course
                                                ?.name
                                        }
                                    </span>
                                </div>

                                <div>
                                    <strong>
                                        {formatTime(
                                            schedule.startTime
                                        )}{" "}
                                        –{" "}
                                        {formatTime(
                                            schedule.endTime
                                        )}
                                    </strong>

                                    <span>
                                        Section{" "}
                                        {schedule.section
                                            ?.code || "—"}{" "}
                                        •{" "}
                                        {formatScheduleLocation(
                                            schedule
                                        )}
                                    </span>
                                </div>

                            </div>
                        ))}

                    </div>
                )}

            </section>

        </div>
    );
}

export default MySchedule;