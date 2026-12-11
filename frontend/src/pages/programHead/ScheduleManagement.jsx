import { useEffect, useMemo, useState } from "react";
import {
    CalendarDays,
    Printer
} from "lucide-react";
import api from "../../services/api";
import "../../styles/programHead/scheduleManagement.css";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";


/* ============================================================
   CONSTANTS
============================================================ */

const DAYS = [
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY"
];

const DAY_LABELS = {
    MONDAY: "MONDAY",
    TUESDAY: "TUESDAY",
    WEDNESDAY: "WEDNESDAY",
    THURSDAY: "THURSDAY",
    FRIDAY: "FRIDAY",
    SATURDAY: "SATURDAY"
};

const SEMESTER_OPTIONS = [
    { value: "FIRST", label: "1st Semester" },
    { value: "SECOND", label: "2nd Semester" },
    { value: "SUMMER", label: "Summer" }
];

const formatSemesterLabel = (semester) => {
    if (semester === "FIRST") return "1st Semester";
    if (semester === "SECOND") return "2nd Semester";
    if (semester === "SUMMER") return "Summer";
    return semester || "";
};

const getScheduleSemester = (schedule) => {
    return (
        schedule?.academicPeriod?.semester ||
        schedule?.semester ||
        ""
    );
};

const getScheduleSchoolYear = (schedule, section) => {
    return (
        schedule?.academicPeriod?.schoolYear ||
        section?.curriculum?.schoolYear ||
        ""
    );
};

const CALENDAR_START_MINUTES = 7 * 60;
const CALENDAR_END_MINUTES = 21 * 60;

const HOUR_HEIGHT = 60;
const SLOT_MINUTES = 15;
const SLOT_HEIGHT = HOUR_HEIGHT * (SLOT_MINUTES / 60);


/* ============================================================
   TIME SLOTS
============================================================ */

const TIME_SLOTS = [];

for (
    let minutes = CALENDAR_START_MINUTES;
    minutes < CALENDAR_END_MINUTES;
    minutes += SLOT_MINUTES
) {
    TIME_SLOTS.push(minutes);
}


/* ============================================================
   HELPERS
============================================================ */

const timeToMinutes = (time) => {

    if (!time) {
        return 0;
    }

    const parts = time.split(":");

    const hours = Number(parts[0]);
    const minutes = Number(parts[1]);

    if (
        Number.isNaN(hours) ||
        Number.isNaN(minutes)
    ) {
        return 0;
    }

    return hours * 60 + minutes;
};


const formatTime = (time) => {

    if (!time) {
        return "";
    }

    const totalMinutes =
        timeToMinutes(time);

    const hours =
        Math.floor(totalMinutes / 60);

    const minutes =
        totalMinutes % 60;

    const date = new Date();

    date.setHours(
        hours,
        minutes,
        0,
        0
    );

    return date.toLocaleTimeString(
        "en-US",
        {
            hour: "numeric",
            minute: "2-digit"
        }
    );
};


const formatTimeLabel = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const minute = minutes % 60;

    const suffix = hours >= 12 ? "PM" : "AM";

    let displayHour = hours % 12;

    if (displayHour === 0) {
        displayHour = 12;
    }

    return `${String(displayHour).padStart(2, "0")}:${String(minute).padStart(2, "0")} ${suffix}`;
};


/* ============================================================
   COMPONENT
============================================================ */

function ScheduleManagement() {

    /* ==========================================================
       DATA
    ========================================================== */

    const [
        schedules,
        setSchedules
    ] = useState([]);

    const [
        academicPeriods,
        setAcademicPeriods
    ] = useState([]);

    const [
        currentUser,
        setCurrentUser
    ] = useState(null);

    const [
        loading,
        setLoading
    ] = useState(true);

    const [
        error,
        setError
    ] = useState("");

    const [activeView, setActiveView] = useState("TIMETABLE");

    const [lastUpdated, setLastUpdated] = useState(null);


    /* ==========================================================
       FILTERS
    ========================================================== */

    const [
        selectedSection,
        setSelectedSection
    ] = useState("");

    const [
        selectedAcademicYear,
        setSelectedAcademicYear
    ] = useState("");

    const [
        selectedSemester,
        setSelectedSemester
    ] = useState("");

    /* ==========================================================
       LOAD DATA
    ========================================================== */

    useEffect(() => {

        loadData();

    }, []);


    const loadData = async () => {

        try {

            setLoading(true);
            setError("");

            const [
                userResponse,
                schedulesResponse,
                periodsResponse
            ] = await Promise.all([
                api("/auth/me"),
                api("/schedules"),
                api("/academic-periods").catch(() => [])
            ]);


            /*
             * /auth/me currently returns:
             *
             * {
             *     message,
             *     user: {
             *         userId,
             *         role,
             *         programId
             *     }
             * }
             */

            setCurrentUser(
                userResponse?.user || null
            );


            const scheduleData =
                Array.isArray(schedulesResponse)
                    ? schedulesResponse
                    : schedulesResponse?.data ||
                    schedulesResponse?.schedules ||
                    [];


            setSchedules(
                Array.isArray(scheduleData)
                    ? scheduleData
                    : []
            );

            setAcademicPeriods(
                Array.isArray(periodsResponse)
                    ? periodsResponse.filter((period) => period.status === "ACTIVE")
                    : []
            );

            setLastUpdated(new Date());

        } catch (err) {

            console.error(
                "Failed to load program head schedule:",
                err
            );

            setError(
                err.message ||
                "Failed to load master schedule."
            );

        } finally {

            setLoading(false);

        }

    };


    /* ==========================================================
       PROGRAM HEAD PROGRAM
    ========================================================== */

    const programId =
        currentUser?.programId;


    /* ==========================================================
       PROGRAM
    ========================================================== */

    const program = useMemo(() => {

        if (!programId) {
            return null;
        }

        const matchingSchedule =
            schedules.find(
                (schedule) =>
                    String(
                        schedule.section?.programId
                    ) === String(programId)
            );

        return (
            matchingSchedule?.section?.program ||
            null
        );

    }, [
        schedules,
        programId
    ]);


    /* ==========================================================
       PROGRAM-SCOPED SCHEDULES
    ========================================================== */

    const programSchedules = useMemo(() => {

        if (!programId) {
            return [];
        }

        return schedules.filter(
            (schedule) => {

                const scheduleProgramId =
                    schedule.section?.programId;

                return (
                    String(scheduleProgramId) ===
                    String(programId)
                );

            }
        );

    }, [
        schedules,
        programId
    ]);


    /* ==========================================================
       ACADEMIC YEARS
    ========================================================== */

    const academicYears = useMemo(() => {

        const years =
            new Set();

        academicPeriods.forEach((period) => {
            if (period.schoolYear) {
                years.add(period.schoolYear);
            }
        });

        programSchedules.forEach(
            (schedule) => {

                const schoolYear =
                    getScheduleSchoolYear(
                        schedule,
                        schedule.section
                    );

                if (schoolYear) {

                    years.add(
                        schoolYear
                    );

                }

            }
        );

        return Array.from(years).sort();

    }, [
        programSchedules,
        academicPeriods
    ]);


    /* ==========================================================
       SECTIONS
    ========================================================== */

    const sections = useMemo(() => {

        const map =
            new Map();

        programSchedules.forEach(
            (schedule) => {

                const section =
                    schedule.section;

                if (!section) {
                    return;
                }

                const scheduleSemester =
                    getScheduleSemester(schedule);

                if (
                    selectedSemester &&
                    scheduleSemester !==
                    selectedSemester
                ) {
                    return;
                }


                const schoolYear =
                    getScheduleSchoolYear(
                        schedule,
                        section
                    );


                if (
                    selectedAcademicYear &&
                    schoolYear !==
                    selectedAcademicYear
                ) {
                    return;
                }


                if (!map.has(section.id)) {

                    map.set(
                        section.id,
                        section
                    );

                }

            }
        );

        return Array.from(
            map.values()
        ).sort(
            (a, b) =>
                (a.name || "")
                    .localeCompare(
                        b.name || ""
                    )
        );

    }, [
        programSchedules,
        selectedAcademicYear,
        selectedSemester
    ]);


    /* ==========================================================
       FILTERED SCHEDULES
    ========================================================== */

    const filteredSchedules =
        useMemo(() => {

            return programSchedules.filter(
                (schedule) => {

                    const section =
                        schedule.section;

                    if (!section) {
                        return false;
                    }

                    const scheduleSemester =
                        getScheduleSemester(schedule);

                    if (
                        selectedSemester &&
                        scheduleSemester !==
                        selectedSemester
                    ) {
                        return false;
                    }


                    if (
                        selectedSection &&
                        String(section.id) !==
                        String(selectedSection)
                    ) {
                        return false;
                    }


                    const schoolYear =
                        getScheduleSchoolYear(
                            schedule,
                            section
                        );


                    if (
                        selectedAcademicYear &&
                        schoolYear !==
                        selectedAcademicYear
                    ) {
                        return false;
                    }


                    return true;

                }
            );

        }, [
            programSchedules,
            selectedSection,
            selectedAcademicYear,
            selectedSemester
        ]);

    const sortedSchedules = useMemo(() => {
        const dayOrder = {
            MONDAY: 1,
            TUESDAY: 2,
            WEDNESDAY: 3,
            THURSDAY: 4,
            FRIDAY: 5,
            SATURDAY: 6
        };

        return [...filteredSchedules].sort((a, b) => {
            const dayDifference =
                (dayOrder[a.day] || 99) -
                (dayOrder[b.day] || 99);

            if (dayDifference !== 0) {
                return dayDifference;
            }

            return (
                timeToMinutes(a.startTime) -
                timeToMinutes(b.startTime)
            );
        });
    }, [filteredSchedules]);


    /* ==========================================================
       SELECTED SECTION
    ========================================================== */

    const selectedSectionData =
        useMemo(() => {

            if (!selectedSection) {
                return null;
            }

            return sections.find(
                (section) =>
                    String(section.id) ===
                    String(selectedSection)
            ) || null;

        }, [
            sections,
            selectedSection
        ]);


    /* ==========================================================
       DISPLAY INFORMATION
    ========================================================== */

    const displayProgram =
        program?.code ||
        program?.name ||
        "Program";


    const displaySection =
        selectedSectionData?.name ||
        "All Sections";


    const displayAcademicYear =
        selectedAcademicYear ||
        filteredSchedules[0]?.academicPeriod?.schoolYear ||
        selectedSectionData
            ?.curriculum
            ?.schoolYear ||
        academicPeriods[0]?.schoolYear ||
        "2025-2026";

    const displaySemester =
        formatSemesterLabel(
            selectedSemester ||
            getScheduleSemester(filteredSchedules[0]) ||
            (academicPeriods.length === 1 ? academicPeriods[0].semester : "")
        ) || "All Semesters";


    /* ==========================================================
       FILTER CHANGES
    ========================================================== */

    const handleAcademicYearChange =
        (event) => {

            setSelectedAcademicYear(
                event.target.value
            );

            setSelectedSection("");

        };

    const handleSemesterChange =
        (event) => {

            setSelectedSemester(
                event.target.value
            );

            setSelectedSection("");

        };


    const handleSectionChange =
        (event) => {

            setSelectedSection(
                event.target.value
            );

        };


    /* ==========================================================
       PRINT
    ========================================================== */


    const handlePrint = () => {
        try {
            setError("");

            if (!selectedSectionData) {
                setError("Please select a section before exporting the PDF.");
                return;
            }

            if (filteredSchedules.length === 0) {
                setError("There are no schedules to export for the selected section.");
                return;
            }

            const doc = new jsPDF({
                orientation: "landscape",
                unit: "mm",
                format: "a4"
            });

            const pageWidth = doc.internal.pageSize.getWidth();
            const pageHeight = doc.internal.pageSize.getHeight();

            const section = selectedSectionData;
            const programData = section.program || program;

            const schoolYear =
                section.curriculum?.schoolYear ||
                selectedAcademicYear ||
                "—";

            const semesterValue =
                selectedSemester ||
                filteredSchedules[0]?.academicPeriod?.semester ||
                filteredSchedules[0]?.semester ||
                null;

            const semesterLabel = {
                FIRST: "1st Semester",
                SECOND: "2nd Semester",
                SUMMER: "Summer"
            }[semesterValue] || semesterValue || "—";

            const programName = programData
                ? `${programData.code ? `${programData.code} - ` : ""}${programData.name || ""}`.trim()
                : "—";

            const sectionName =
                section.name || "—";

            const generatedDate = new Date().toLocaleDateString(
                "en-PH",
                {
                    month: "long",
                    day: "numeric",
                    year: "numeric"
                }
            );

            const dayOrder = {
                MONDAY: 1,
                TUESDAY: 2,
                WEDNESDAY: 3,
                THURSDAY: 4,
                FRIDAY: 5,
                SATURDAY: 6
            };

            const sortedSchedules = [...filteredSchedules].sort(
                (a, b) => {
                    const dayDifference =
                        (dayOrder[a.day] || 99) -
                        (dayOrder[b.day] || 99);

                    if (dayDifference !== 0) {
                        return dayDifference;
                    }

                    return (
                        timeToMinutes(a.startTime) -
                        timeToMinutes(b.startTime)
                    );
                }
            );

            const drawHeader = (title) => {
                doc.setTextColor(6, 40, 78);
                doc.setFont("helvetica", "bold");
                doc.setFontSize(15);

                doc.text(
                    "STI COLLEGE BALAGTAS",
                    pageWidth / 2,
                    12,
                    { align: "center" }
                );

                doc.setFontSize(10);

                doc.text(
                    title,
                    pageWidth / 2,
                    18,
                    { align: "center" }
                );

                doc.setDrawColor(6, 40, 78);
                doc.setLineWidth(0.5);
                doc.line(12, 22, pageWidth - 12, 22);

                doc.setTextColor(45, 55, 72);
                doc.setFont("helvetica", "normal");
                doc.setFontSize(8);

                doc.text(`Program: ${programName}`, 14, 28);
                doc.text(`Section: ${sectionName}`, 14, 33);

                doc.text(
                    `Academic Year: ${schoolYear}`,
                    pageWidth / 2,
                    28
                );

                doc.text(
                    `Semester: ${semesterLabel}`,
                    pageWidth / 2,
                    33
                );
            };

            /*
             * PAGE 1 — WEEKLY TIMETABLE
             */

            drawHeader("MASTER SCHEDULE — WEEKLY TIMETABLE");

            const gridLeft = 14;
            const gridTop = 38;
            const timeColumnWidth = 19;
            const gridWidth = pageWidth - gridLeft - 14;
            const dayColumnWidth =
                (gridWidth - timeColumnWidth) / DAYS.length;

            const timetableStart = 7 * 60;
            const timetableEnd = 21 * 60;
            const hourCount = (timetableEnd - timetableStart) / 60;

            const headerHeight = 7;
            const gridHeight = 132;
            const hourHeight = gridHeight / hourCount;

            const actualGridTop = gridTop + headerHeight;
            const actualGridBottom = actualGridTop + gridHeight;

            /*
             * TIME and DAY HEADERS
             */

            doc.setFillColor(6, 40, 78);
            doc.rect(
                gridLeft,
                gridTop,
                timeColumnWidth,
                headerHeight,
                "F"
            );

            doc.setTextColor(255, 255, 255);
            doc.setFont("helvetica", "bold");
            doc.setFontSize(7);

            doc.text(
                "TIME",
                gridLeft + timeColumnWidth / 2,
                gridTop + 4.5,
                { align: "center" }
            );

            DAYS.forEach((day, index) => {
                const x =
                    gridLeft +
                    timeColumnWidth +
                    index * dayColumnWidth;

                doc.setFillColor(6, 40, 78);
                doc.rect(
                    x,
                    gridTop,
                    dayColumnWidth,
                    headerHeight,
                    "F"
                );

                doc.setTextColor(255, 255, 255);
                doc.text(
                    DAY_LABELS[day] || day,
                    x + dayColumnWidth / 2,
                    gridTop + 4.5,
                    { align: "center" }
                );
            });

            /*
 * 15-MINUTE GRID
 */

            const totalSlots =
                ((timetableEnd - timetableStart) / SLOT_MINUTES);

            const slotHeight =
                gridHeight / totalSlots;

            const dayStartX =
                gridLeft + timeColumnWidth;

            for (let index = 0; index <= totalSlots; index++) {
                const minutes =
                    timetableStart + index * SLOT_MINUTES;

                const y =
                    actualGridTop + index * slotHeight;

                const isFullHour = index % 4 === 0;
                const isHalfHour = index % 2 === 0;

                // Draw horizontal grid lines only across the day columns.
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
                    gridLeft + gridWidth,
                    y
                );

                // Center each time label between its two grid lines.
                if (index < totalSlots) {
                    doc.setTextColor(60, 68, 80);
                    doc.setFont(
                        "helvetica",
                        isFullHour ? "bold" : "normal"
                    );
                    doc.setFontSize(4.5);

                    doc.text(
                        formatTimeLabel(minutes),
                        gridLeft + timeColumnWidth / 2,
                        y + slotHeight / 2 + 0.5,
                        { align: "center" }
                    );
                }
            }

            /*
             * GRID BORDERS
             */

            doc.setDrawColor(180, 190, 203);
            doc.setLineWidth(0.2);

            for (let index = 0; index <= DAYS.length; index++) {
                const x =
                    gridLeft +
                    timeColumnWidth +
                    index * dayColumnWidth;

                doc.line(
                    x,
                    gridTop,
                    x,
                    actualGridBottom
                );
            }

            doc.line(
                gridLeft,
                gridTop,
                gridLeft,
                actualGridBottom
            );

            doc.line(
                gridLeft + timeColumnWidth,
                gridTop,
                gridLeft + timeColumnWidth,
                actualGridBottom
            );

            doc.line(
                gridLeft,
                actualGridBottom,
                gridLeft + gridWidth,
                actualGridBottom
            );

            /*
             * SCHEDULE BLOCKS
             */

            sortedSchedules.forEach((schedule) => {
                const dayIndex = DAYS.indexOf(schedule.day);

                if (dayIndex === -1) return;

                const start = timeToMinutes(schedule.startTime);
                const end = timeToMinutes(schedule.endTime);

                if (end <= timetableStart || start >= timetableEnd) {
                    return;
                }

                const clippedStart = Math.max(start, timetableStart);
                const clippedEnd = Math.min(end, timetableEnd);

                const x =
                    gridLeft +
                    timeColumnWidth +
                    dayIndex * dayColumnWidth +
                    0.4;

                const y =
                    actualGridTop +
                    ((clippedStart - timetableStart) / 60) * hourHeight +
                    0.3;

                const width = dayColumnWidth - 0.8;
                const height =
                    ((clippedEnd - clippedStart) / 60) * hourHeight - 0.6;

                if (height <= 0) return;

                const isLaboratory =
                    getMeetingType(schedule) === "LABORATORY";

                if (isLaboratory) {
                    doc.setFillColor(237, 229, 255);
                    doc.setDrawColor(124, 58, 237);
                    doc.setTextColor(76, 29, 149);
                } else {
                    doc.setFillColor(219, 234, 254);
                    doc.setDrawColor(37, 99, 235);
                    doc.setTextColor(30, 64, 175);
                }

                doc.setLineWidth(0.3);
                doc.roundedRect(x, y, width, height, 1, 1, "FD");

                const textX = x + 1;
                const textWidth = width - 2;
                let textY = y + 2.5;

                const addBlockText = (value, fontSize, bold = false) => {
                    doc.setFont(
                        "helvetica",
                        bold ? "bold" : "normal"
                    );

                    doc.setFontSize(fontSize);

                    const lines = doc.splitTextToSize(
                        String(value),
                        textWidth
                    );

                    const lineHeight = fontSize * 0.42;

                    if (
                        textY + lines.length * lineHeight >
                        y + height - 0.5
                    ) {
                        return;
                    }

                    doc.text(lines, textX, textY, {
                        lineHeightFactor: 1.05
                    });

                    textY += lines.length * lineHeight + 0.4;
                };

                const course = schedule.course || {};

                addBlockText(
                    course.code || course.name || "Untitled Course",
                    6,
                    true
                );

                if (height >= 8) {
                    addBlockText(course.name || "Untitled Course", 5.5);
                }

                if (height >= 13) {
                    addBlockText(
                        `${formatTime(schedule.startTime)} - ${formatTime(schedule.endTime)}`,
                        5
                    );
                }

                if (height >= 18) {
                    addBlockText(
                        `Room: ${schedule.room?.name || "Unassigned"}`,
                        5
                    );
                }

                if (height >= 23) {
                    addBlockText(
                        schedule.faculty?.name || "Unassigned",
                        5
                    );
                }
            });

            /*
             * LEGEND AND TIMETABLE SUMMARY
             */

            const legendY = actualGridBottom + 5;

            doc.setFillColor(219, 234, 254);
            doc.setDrawColor(37, 99, 235);
            doc.rect(18, legendY, 4, 3, "FD");

            doc.setTextColor(45, 55, 72);
            doc.setFont("helvetica", "normal");
            doc.setFontSize(7);
            doc.text("Lecture", 24, legendY + 2.5);

            doc.setFillColor(237, 229, 255);
            doc.setDrawColor(124, 58, 237);
            doc.rect(47, legendY, 4, 3, "FD");

            doc.text("Laboratory", 53, legendY + 2.5);

            doc.text(
                `Total schedules: ${sortedSchedules.length}`,
                pageWidth - 14,
                legendY + 2.5,
                { align: "right" }
            );

            /*
             * PAGE 2 — DETAILED SCHEDULE TABLE
             */

            doc.addPage("a4", "landscape");

            drawHeader("MASTER SCHEDULE — DETAILED LIST");

            doc.setFontSize(8);
            doc.text(`Generated: ${generatedDate}`, pageWidth - 14, 33, {
                align: "right"
            });

            const tableRows = sortedSchedules.map((schedule) => [
                DAY_LABELS[schedule.day] || schedule.day || "—",
                `${formatTime(schedule.startTime)} - ${formatTime(schedule.endTime)}`,
                schedule.course?.code || "—",
                schedule.course?.name || "Untitled Course",
                schedule.faculty?.name || "Unassigned",
                schedule.room?.name || "Unassigned",
                getMeetingType(schedule) === "LABORATORY"
                    ? "Laboratory"
                    : "Lecture"
            ]);

            autoTable(doc, {
                startY: 39,
                head: [[
                    "DAY",
                    "TIME",
                    "COURSE CODE",
                    "COURSE NAME",
                    "FACULTY",
                    "ROOM",
                    "TYPE"
                ]],
                body: tableRows,
                theme: "grid",
                styles: {
                    font: "helvetica",
                    fontSize: 8,
                    cellPadding: 2.5,
                    valign: "middle",
                    overflow: "linebreak",
                    textColor: [45, 55, 72],
                    lineColor: [210, 218, 228],
                    lineWidth: 0.15
                },
                headStyles: {
                    fontStyle: "bold",
                    halign: "center",
                    fillColor: [6, 40, 78],
                    textColor: [255, 255, 255]
                },
                alternateRowStyles: {
                    fillColor: [245, 248, 252]
                },
                columnStyles: {
                    0: { cellWidth: 25 },
                    1: { cellWidth: 37 },
                    2: { cellWidth: 27 },
                    3: { cellWidth: 62 },
                    4: { cellWidth: 48 },
                    5: { cellWidth: 30 },
                    6: { cellWidth: 25 }
                },
                didParseCell: (data) => {
                    if (data.section === "head") {
                        data.cell.styles.halign = "center";
                    }

                    if (
                        data.section === "body" &&
                        [0, 1, 2, 6].includes(data.column.index)
                    ) {
                        data.cell.styles.fontStyle = "bold";
                    }
                },
                margin: {
                    left: 14,
                    right: 14,
                    bottom: 15
                }
            });

            /*
             * SCHEDULE SUMMARY
             */

            const totalMinutes = sortedSchedules.reduce(
                (total, schedule) => {
                    const duration =
                        timeToMinutes(schedule.endTime) -
                        timeToMinutes(schedule.startTime);

                    return total + Math.max(duration, 0);
                },
                0
            );

            let summaryY = doc.lastAutoTable.finalY + 9;

            if (summaryY > pageHeight - 25) {
                doc.addPage("a4", "landscape");
                summaryY = 20;
            }

            doc.setTextColor(6, 40, 78);
            doc.setFont("helvetica", "bold");
            doc.setFontSize(10);
            doc.text("SCHEDULE SUMMARY", 14, summaryY);

            doc.setTextColor(45, 55, 72);
            doc.setFont("helvetica", "normal");
            doc.setFontSize(9);

            doc.text(
                `Total Scheduled Hours: ${(totalMinutes / 60).toFixed(1)}`,
                14,
                summaryY + 7
            );

            doc.text(
                `Lecture: ${sortedSchedules.filter(
                    (schedule) => getMeetingType(schedule) === "LECTURE"
                ).length}`,
                100,
                summaryY + 7
            );

            doc.text(
                `Laboratory: ${sortedSchedules.filter(
                    (schedule) => getMeetingType(schedule) === "LABORATORY"
                ).length}`,
                155,
                summaryY + 7
            );

            /*
             * FOOTERS AND PAGE NUMBERS
             */

            const pageCount = doc.internal.getNumberOfPages();

            for (let page = 1; page <= pageCount; page++) {
                doc.setPage(page);

                doc.setDrawColor(210, 218, 228);
                doc.setLineWidth(0.2);
                doc.line(14, pageHeight - 12, pageWidth - 14, pageHeight - 12);

                doc.setFont("helvetica", "normal");
                doc.setFontSize(7);
                doc.setTextColor(100, 110, 125);

                doc.text(
                    "ScheduLogic — Academic Scheduling System",
                    14,
                    pageHeight - 7
                );

                doc.text(
                    `Page ${page} of ${pageCount}`,
                    pageWidth - 14,
                    pageHeight - 7,
                    { align: "right" }
                );
            }

            const safeSectionName = String(sectionName)
                .replace(/[^a-z0-9]+/gi, "-")
                .replace(/^-+|-+$/g, "");

            const safeSchoolYear = String(schoolYear)
                .replace(/[^a-z0-9]+/gi, "-")
                .replace(/^-+|-+$/g, "");

            doc.save(
                `Master-Schedule-${safeSectionName}-${safeSchoolYear || "Academic-Year"}.pdf`
            );
        } catch (err) {
            console.error("Failed to generate schedule PDF:", err);

            setError(
                "Failed to generate the schedule PDF. Please try again."
            );
        }
    };



    /* ==========================================================
       SCHEDULE POSITION
    ========================================================== */

    const getScheduleStyle =
        (schedule) => {

            const start =
                timeToMinutes(
                    schedule.startTime
                );

            const end =
                timeToMinutes(
                    schedule.endTime
                );


            const safeStart =
                Math.max(
                    start,
                    CALENDAR_START_MINUTES
                );


            const safeEnd =
                Math.min(
                    end,
                    CALENDAR_END_MINUTES
                );


            const top =
                (
                    safeStart -
                    CALENDAR_START_MINUTES
                ) / 60 *
                HOUR_HEIGHT;


            const height =
                (
                    safeEnd -
                    safeStart
                ) / 60 *
                HOUR_HEIGHT;


            return {
                top: `${Math.max(top, 0)}px`,
                height: `${Math.max(height, 45)}px`
            };

        };


    /* ==========================================================
       MEETING TYPE
    ========================================================== */

    const getMeetingType =
        (schedule) => {

            if (schedule.component) {
                return schedule.component;
            }

            const course =
                schedule.course;


            if (
                course?.laboratoryHours > 0 &&
                course?.lectureHours === 0
            ) {
                return "LABORATORY";
            }


            return "LECTURE";

        };


    /* ==========================================================
       COURSE NAME
    ========================================================== */

    const getCourseName =
        (schedule) => {

            return (
                schedule.course?.name ||
                schedule.course?.code ||
                "Untitled Course"
            );

        };


    /* ==========================================================
       RENDER
    ========================================================== */

    return (

        <div className="ph-schedule-page">


            {/* ==================================================
                HEADER
            ================================================== */}

            <div className="ph-schedule-header">

                <div>

                    <div className="ph-schedule-title-row">

                        <CalendarDays
                            size={28}
                        />

                        <h1>
                            Master Schedule
                        </h1>

                    </div>


                    <div className="ph-schedule-subtitle">

                        <span>
                            Program:{" "}

                            <strong>
                                {displayProgram}
                            </strong>
                        </span>


                        <span>
                            Section:{" "}

                            <strong>
                                {displaySection}
                            </strong>
                        </span>


                        <span>
                            A.Y.{" "}
                            {displayAcademicYear}
                            , {displaySemester}
                        </span>

                    </div>

                </div>

                <div className="ph-schedule-header-actions">

                    <button
                        type="button"
                        className="ph-schedule-print-button"
                        onClick={handlePrint}
                        disabled={!selectedSection || filteredSchedules.length === 0}
                    >
                        <Printer size={17} />
                        Print Schedule
                    </button>

                </div>
            </div>


            {/* ==================================================
                ERROR
            ================================================== */}

            {error && (

                <div className="ph-schedule-error">
                    {error}
                </div>

            )}


            {/* ==================================================
                FILTER CARD
            ================================================== */}

            <div className="ph-schedule-filter-card">


                <div className="ph-schedule-view-tabs">
                    <button
                        type="button"
                        className={activeView === "TABLE" ? "active" : ""}
                        onClick={() => setActiveView("TABLE")}
                    >
                        Table View
                    </button>

                    <button
                        type="button"
                        className={activeView === "TIMETABLE" ? "active" : ""}
                        onClick={() => setActiveView("TIMETABLE")}
                    >
                        Timetable View
                    </button>
                </div>


                <div className="ph-schedule-filter">


                    {/* PROGRAM */}

                    <label>

                        Program

                        <div className="ph-schedule-readonly-field">
                            {displayProgram}
                        </div>

                    </label>


                    {/* ACADEMIC YEAR */}

                    <label htmlFor="ph-schedule-academic-year">

                        Academic Year

                        <select
                            id="ph-schedule-academic-year"
                            name="academicYear"
                            value={
                                selectedAcademicYear
                            }
                            onChange={
                                handleAcademicYearChange
                            }
                        >

                            <option value="">
                                Select Academic Year
                            </option>

                            {academicYears.map(
                                (year) => (

                                    <option
                                        key={year}
                                        value={year}
                                    >
                                        {year}
                                    </option>

                                )
                            )}

                        </select>

                    </label>


                    {/* SEMESTER */}

                    <label htmlFor="ph-schedule-semester">

                        Semester

                        <select
                            id="ph-schedule-semester"
                            name="semester"
                            value={
                                selectedSemester
                            }
                            onChange={
                                handleSemesterChange
                            }
                        >

                            <option value="">
                                All Semesters
                            </option>

                            {SEMESTER_OPTIONS.map(
                                (option) => (

                                    <option
                                        key={option.value}
                                        value={option.value}
                                    >
                                        {option.label}
                                    </option>

                                )
                            )}

                        </select>

                    </label>


                    {/* SECTION */}

                    <label>

                        Select Section

                        <select
                            value={
                                selectedSection
                            }
                            onChange={
                                handleSectionChange
                            }
                            disabled={
                                sections.length === 0
                            }
                        >

                            <option value="">
                                All Sections
                            </option>

                            {sections.map(
                                (section) => (

                                    <option
                                        key={
                                            section.id
                                        }
                                        value={
                                            section.id
                                        }
                                    >

                                        {section.name}

                                    </option>

                                )
                            )}

                        </select>

                    </label>

                </div>

            </div>


            {/* ==================================================
                MASTER SCHEDULE
            ================================================== */}

            <div className="ph-master-schedule-card">


                {loading ? (

                    <div className="ph-schedule-loading">

                        <div className="ph-loading-spinner" />

                        Loading master schedule...

                    </div>

                ) : !programId ? (

                    <div className="ph-schedule-prompt">

                        <CalendarDays
                            size={42}
                        />

                        <h3>
                            No Program Assigned
                        </h3>

                        <p>
                            Your Program Head account
                            is not currently assigned
                            to a program.
                        </p>

                    </div>

                ) : programSchedules.length === 0 ? (

                    <div className="ph-schedule-prompt">

                        <CalendarDays
                            size={42}
                        />

                        <h3>
                            No Schedules Available
                        </h3>

                        <p>
                            There are currently no
                            schedules assigned to
                            your program.
                        </p>

                    </div>

                ) : (

                    activeView === "TABLE" ? (

                        <div className="ph-schedule-table-wrapper">
                            <table className="ph-schedule-table">
                                <thead>
                                    <tr>
                                        <th>DAY</th>
                                        <th>TIME</th>
                                        <th>COURSE CODE</th>
                                        <th>COURSE NAME</th>
                                        <th>SECTION</th>
                                        <th>FACULTY</th>
                                        <th>ROOM</th>
                                        <th>TYPE</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {sortedSchedules.length > 0 ? (
                                        sortedSchedules.map((schedule) => (
                                            <tr key={schedule.id}>
                                                <td className="ph-table-day">
                                                    {DAY_LABELS[schedule.day] || schedule.day}
                                                </td>

                                                <td className="ph-table-time">
                                                    {formatTime(schedule.startTime)}
                                                    {" - "}
                                                    {formatTime(schedule.endTime)}
                                                </td>

                                                <td className="ph-table-code">
                                                    {schedule.course?.code || "—"}
                                                </td>

                                                <td className="ph-table-course">
                                                    {schedule.course?.name || "Untitled Course"}
                                                </td>

                                                <td>
                                                    {schedule.section?.name || "—"}
                                                </td>

                                                <td>
                                                    {schedule.faculty?.name || "Unassigned"}
                                                </td>

                                                <td>
                                                    {schedule.room?.name || "Unassigned"}
                                                </td>

                                                <td>
                                                    <span
                                                        className={`ph-table-type ${getMeetingType(schedule) === "LABORATORY"
                                                            ? "laboratory"
                                                            : "lecture"
                                                            }`}
                                                    >
                                                        {getMeetingType(schedule) === "LABORATORY"
                                                            ? "Laboratory"
                                                            : "Lecture"}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="8" className="ph-table-empty">
                                                No schedules found for the selected filters.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                    ) : (

                        <div className="ph-master-schedule">


                            {/* TIME HEADER */}

                            <div className="ph-schedule-time-header">
                                TIME
                            </div>


                            {/* DAY HEADERS */}

                            {DAYS.map(
                                (day) => (

                                    <div
                                        key={day}
                                        className="ph-schedule-day-header"
                                    >
                                        {DAY_LABELS[day]}
                                    </div>

                                )
                            )}


                            {/* TIME COLUMN */}

                            <div className="ph-schedule-time-column">

                                {TIME_SLOTS.map(
                                    (minutes) => (

                                        <div
                                            key={minutes}
                                            className="ph-schedule-time-label"
                                        >
                                            {
                                                formatTimeLabel(
                                                    minutes
                                                )
                                            }
                                        </div>

                                    )
                                )}

                            </div>


                            {/* DAY COLUMNS */}

                            {DAYS.map(
                                (day) => {

                                    const daySchedules =
                                        sortedSchedules.filter(
                                            (schedule) =>
                                                schedule.day === day
                                        );


                                    return (

                                        <div
                                            key={day}
                                            className="ph-schedule-day-column"
                                        >


                                            {/* GRID */}

                                            {TIME_SLOTS.map((minutes) => (
                                                <div
                                                    key={minutes}
                                                    className={`ph-schedule-hour-line ${minutes % 60 === 0
                                                        ? "full-hour"
                                                        : minutes % 30 === 0
                                                            ? "half-hour"
                                                            : ""
                                                        }`}
                                                />
                                            ))}

                                            {/* EVENTS */}

                                            {daySchedules.map(
                                                (schedule) => {

                                                    const type =
                                                        getMeetingType(
                                                            schedule
                                                        );


                                                    return (

                                                        <div
                                                            key={
                                                                schedule.id
                                                            }
                                                            className={
                                                                `ph-schedule-event ${type ===
                                                                    "LABORATORY"
                                                                    ? "laboratory"
                                                                    : "lecture"
                                                                }`
                                                            }
                                                            style={
                                                                getScheduleStyle(
                                                                    schedule
                                                                )
                                                            }
                                                        >


                                                            <div className="ph-schedule-event-section">

                                                                {
                                                                    schedule
                                                                        .section
                                                                        ?.name ||
                                                                    "-"
                                                                }

                                                            </div>


                                                            <div className="ph-schedule-event-course">

                                                                {
                                                                    getCourseName(
                                                                        schedule
                                                                    )
                                                                }

                                                            </div>


                                                            <div className="ph-schedule-event-details">

                                                                <span>
                                                                    {schedule.room?.name || "No Room"}
                                                                </span>

                                                                <span>
                                                                    {" • "}
                                                                </span>

                                                                <span>
                                                                    {
                                                                        schedule
                                                                            .faculty
                                                                            ?.name ||
                                                                        "No Faculty"
                                                                    }
                                                                </span>

                                                            </div>


                                                            <div className="ph-schedule-event-time">

                                                                {
                                                                    formatTime(
                                                                        schedule.startTime
                                                                    )
                                                                }

                                                                {" - "}

                                                                {
                                                                    formatTime(
                                                                        schedule.endTime
                                                                    )
                                                                }

                                                            </div>

                                                        </div>

                                                    );

                                                }
                                            )}

                                        </div>

                                    );

                                }
                            )}

                        </div>
                    )
                )}
            </div>

            {/* ==================================================
                EMPTY FILTER RESULT
            ================================================== */}

            {!loading &&
                programSchedules.length > 0 &&
                filteredSchedules.length === 0 && (

                    <div className="ph-schedule-empty-message">

                        <CalendarDays
                            size={20}
                        />

                        <span>
                            No schedules match the
                            selected filters.
                        </span>

                    </div>

                )}


            {/* ==================================================
                LEGEND
            ================================================== */}

            <div className="ph-schedule-legend">

                <div>

                    <span className="ph-legend-color lecture" />

                    Lecture Hours

                </div>


                <div>

                    <span className="ph-legend-color laboratory" />

                    Laboratory Hours

                </div>


                <span className="ph-schedule-last-updated">
                    LAST UPDATED: TODAY
                </span>

            </div>

        </div>

    );

}


export default ScheduleManagement;