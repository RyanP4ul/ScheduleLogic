import {
    useCallback,
    useEffect,
    useMemo,
    useState
} from "react";

import {
    CalendarDays,
    CalendarPlus,
    CalendarPlus2,
    Printer
} from "lucide-react";

import AddScheduleModal
    from "../../components/layout/schedule/AddScheduleModal";

import EditScheduleModal
    from "../../components/layout/schedule/EditScheduleModal";

import AutoGenerateScheduleModal
    from "../../components/layout/schedule/AutoGenerateScheduleModal";

import {
    getSchedules
} from "../../services/scheduleService";
import {
    getAcademicPeriods
} from "../../services/academicPeriodService";

import "../../styles/admin/scheduleManagement.css";
import usePageTracking from "../../hooks/usePageTracking";

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { useSettings } from "../../context/SettingsContext";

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


/*
 * Client design starts at 7:00 AM
 * and ends at 8:00 PM.
 */
const CALENDAR_START_MINUTES = 7 * 60;
const CALENDAR_END_MINUTES = 21 * 60;

const HOUR_HEIGHT = 60;
const SLOT_MINUTES = 15;


/*
 * Generate hourly time labels.
 */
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

    return (
        hours * 60 +
        minutes
    );
};

const formatTimeLabel = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const minute = minutes % 60;

    return `${String(hours).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
};

const getAssignedSections = (schedule) => {
    const assignedSections = [
        schedule.section,
        ...(schedule.mergedSections || []).map(
            (item) => item.section
        )
    ].filter(Boolean);

    return [
        ...new Map(
            assignedSections.map(
                (section) => [Number(section.id), section]
            )
        ).values()
    ];
};

/* ============================================================
   COMPONENT
============================================================ */

function ScheduleManagement() {

    const { formatTime } = useSettings();

    usePageTracking(
        "Schedule",
        "/admin/schedule"
    );

    const [activeView, setActiveView] = useState("timetable");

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

    const [selectedSchedule, setSelectedSchedule] = useState(null);

    const [
        loading,
        setLoading
    ] = useState(true);

    const [
        error,
        setError
    ] = useState("");


    /* ==========================================================
       FILTERS
    ========================================================== */

    const [
        selectedProgram,
        setSelectedProgram
    ] = useState("");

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
       MODALS
    ========================================================== */

    const [
        showAddModal,
        setShowAddModal
    ] = useState(false);

    const [
        showGenerateModal,
        setShowGenerateModal
    ] = useState(false);



    /* ============================================================
       LOAD SCHEDULES + AUTO REFRESH
    ============================================================ */

    const [lastUpdated, setLastUpdated] = useState(null);

    const loadSchedules = useCallback(async (showLoading = true) => {
        try {
            if (showLoading) {
                setLoading(true);
            }

            setError("");

            const [data, periodsData] = await Promise.all([
                getSchedules(),
                getAcademicPeriods().catch(() => [])
            ]);

            setSchedules(
                Array.isArray(data) ? data : []
            );

            setAcademicPeriods(
                Array.isArray(periodsData)
                    ? periodsData.filter((period) => period.status === "ACTIVE")
                    : []
            );

            setLastUpdated(new Date());
        } catch (err) {
            console.error("Failed to load schedules:", err);

            setError(
                err.message || "Failed to load schedules."
            );
        } finally {
            if (showLoading) {
                setLoading(false);
            }
        }
    }, []);

    useEffect(() => {
        // Load schedules when the page first opens.
        loadSchedules(true);

        // Refresh every 15 seconds without showing
        // the full-page loading indicator.
        const intervalId = window.setInterval(() => {
            if (document.visibilityState === "visible") {
                loadSchedules(false);
            }
        }, 15000);

        // Refresh immediately when returning to this tab.
        const handleVisibilityChange = () => {
            if (document.visibilityState === "visible") {
                loadSchedules(false);
            }
        };

        document.addEventListener(
            "visibilitychange",
            handleVisibilityChange
        );

        return () => {
            window.clearInterval(intervalId);

            document.removeEventListener(
                "visibilitychange",
                handleVisibilityChange
            );
        };
    }, [loadSchedules]);

    /* ==========================================================
       PROGRAM OPTIONS
    ========================================================== */

    const programs = useMemo(() => {

        const map =
            new Map();

        schedules.forEach(
            (schedule) => {

                getAssignedSections(schedule).forEach(
                    (section) => {
                        const program = section.program;

                        if (!program) {
                            return;
                        }

                        if (!map.has(program.id)) {
                            map.set(program.id, program);
                        }
                    }
                );

            }
        );

        return Array.from(
            map.values()
        ).sort(
            (a, b) => {

                const aName =
                    a.code ||
                    a.name ||
                    "";

                const bName =
                    b.code ||
                    b.name ||
                    "";

                return aName.localeCompare(
                    bName
                );

            }
        );

    }, [schedules]);


    /* ==========================================================
       ACADEMIC YEAR OPTIONS
    ========================================================== */

    const academicYears = useMemo(() => {

        const years =
            new Set();

        academicPeriods.forEach((period) => {
            if (period.schoolYear) {
                years.add(period.schoolYear);
            }
        });

        schedules.forEach((schedule) => {
            if (schedule.academicPeriod?.schoolYear) {
                years.add(schedule.academicPeriod.schoolYear);
            }

            getAssignedSections(schedule).forEach(
                (section) => {
                    const schoolYear =
                        section.curriculum?.schoolYear;

                    if (schoolYear) {
                        years.add(schoolYear);
                    }
                }
            );
        });

        return Array.from(
            years
        ).sort();

    }, [schedules, academicPeriods]);


    /* ==========================================================
       SECTION OPTIONS
    ========================================================== */

    const sections = useMemo(() => {

        const map =
            new Map();

        schedules.forEach((schedule) => {
            const scheduleSemester = getScheduleSemester(schedule);

            if (
                selectedSemester &&
                scheduleSemester !== selectedSemester
            ) {
                return;
            }

            getAssignedSections(schedule).forEach(
                (section) => {
                    if (
                        selectedProgram &&
                        String(section.programId) !==
                        String(selectedProgram)
                    ) {
                        return;
                    }

                    const schoolYear =
                        getScheduleSchoolYear(schedule, section);

                    if (
                        selectedAcademicYear &&
                        schoolYear !== selectedAcademicYear
                    ) {
                        return;
                    }

                    if (!map.has(section.id)) {
                        map.set(section.id, section);
                    }
                }
            );
        });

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
        schedules,
        selectedProgram,
        selectedAcademicYear,
        selectedSemester
    ]);


    /* ==========================================================
       SELECTED DATA
    ========================================================== */

    const selectedProgramData =
        useMemo(
            () => {

                if (!selectedProgram) {
                    return null;
                }

                return programs.find(
                    (program) =>
                        String(program.id) ===
                        String(selectedProgram)
                ) || null;

            },
            [
                programs,
                selectedProgram
            ]
        );


    const selectedSectionData =
        useMemo(
            () => {

                if (!selectedSection) {
                    return null;
                }

                return sections.find(
                    (section) =>
                        String(section.id) ===
                        String(selectedSection)
                ) || null;

            },
            [
                sections,
                selectedSection
            ]
        );


    /* ==========================================================
       FILTERED SCHEDULES
    ========================================================== */

    const filteredSchedules =
        useMemo(
            () => {
                if (!selectedSection) {
                    return [];
                }

                return schedules.filter((schedule) => {
                    const scheduleSemester =
                        getScheduleSemester(schedule);

                    if (
                        selectedSemester &&
                        scheduleSemester !== selectedSemester
                    ) {
                        return false;
                    }

                    const assignedSections =
                        getAssignedSections(schedule);

                    const matchingSection =
                        assignedSections.find(
                            (section) =>
                                String(section.id) ===
                                String(selectedSection)
                        );

                    if (!matchingSection) {
                        return false;
                    }

                    if (
                        selectedProgram &&
                        String(matchingSection.programId) !==
                        String(selectedProgram)
                    ) {
                        return false;
                    }

                    const schoolYear =
                        getScheduleSchoolYear(schedule, matchingSection);

                    if (
                        selectedAcademicYear &&
                        schoolYear !== selectedAcademicYear
                    ) {
                        return false;
                    }

                    return true;
                });
            },
            [
                schedules,
                selectedSection,
                selectedProgram,
                selectedAcademicYear,
                selectedSemester
            ]
        );


    /* ==========================================================
       DISPLAY INFORMATION
    ========================================================== */

    const displaySection =
        selectedSectionData?.name ||
        "Select Section";


    const displayProgram =
        selectedProgramData?.code ||
        selectedProgramData?.name ||
        "Select Program";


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
       PROGRAM CHANGE
    ========================================================== */

    const handleProgramChange =
        (event) => {

            const value =
                event.target.value;

            setSelectedProgram(value);

            /*
             * A section from the previous
             * program must not remain selected.
             */
            setSelectedSection("");

        };


    /* ==========================================================
       ACADEMIC YEAR CHANGE
    ========================================================== */

    const handleAcademicYearChange =
        (event) => {

            const value =
                event.target.value;

            setSelectedAcademicYear(value);

            /*
             * The selected section may no longer
             * belong to the selected academic year.
             */
            setSelectedSection("");

        };


    /* ==========================================================
       SEMESTER CHANGE
    ========================================================== */

    const handleSemesterChange =
        (event) => {

            const value =
                event.target.value;

            setSelectedSemester(value);

            /*
             * The selected section may no longer
             * belong to the selected semester.
             */
            setSelectedSection("");

        };


    /* ==========================================================
       SECTION CHANGE
    ========================================================== */

    const handleSectionChange =
        (event) => {

            const value =
                event.target.value;

            setSelectedSection(value);

        };


    /* ==========================================================
       CREATED
    ========================================================== */

    const handleCreated = () => {
        loadSchedules(false);
    };

    const handleScheduleUpdated = () => {
        setSelectedSchedule(null);
        loadSchedules(false);
    };

    const handleScheduleDeleted = () => {
        setSelectedSchedule(null);
        loadSchedules(false);
    };

    const handleEditSchedule = (schedule) => {
        setSelectedSchedule(schedule);
    };


    /* ==========================================================
       GENERATED
    ========================================================== */

    const handleGeneratedConfirmed = () => {
        loadSchedules(false);
    };


    /* ==========================================================
       PRINT
    ========================================================== */


    const handlePrint = () => {
        try {
            setError("");

            if (!selectedSectionData) {
                setError("Please select a section before printing.");
                return;
            }

            const doc = new jsPDF({
                orientation: "landscape",
                unit: "mm",
                format: "a4"
            });

            const pageWidth = doc.internal.pageSize.getWidth();
            const pageHeight = doc.internal.pageSize.getHeight();
            const marginX = 14;
            const contentWidth = pageWidth - marginX * 2;

            const section = selectedSectionData;
            const program = section.program || selectedProgramData;

            const schoolYear =
                section.curriculum?.schoolYear ||
                selectedAcademicYear ||
                "—";

            const semesterValue =
                selectedSemester ||
                filteredSchedules[0]?.academicPeriod?.semester ||
                filteredSchedules[0]?.semester;

            const printSemesterLabel = (semester) => {
                return formatSemesterLabel(semester) || "—";
            };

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

            const programName = program
                ? `${program.code ? `${program.code} - ` : ""}${program.name || ""}`
                : "—";

            const sectionName =
                section.name || "—";

            const generatedDate = new Date().toLocaleDateString(
                "en-US",
                {
                    month: "long",
                    day: "numeric",
                    year: "numeric"
                }
            );

            /*
             * PAGE 1: WEEKLY TIMETABLE
             */

            doc.setFont("helvetica", "bold");
            doc.setFontSize(15);

            doc.text(
                "STI COLLEGE BALAGTAS",
                pageWidth / 2,
                10,
                { align: "center" }
            );

            doc.setFontSize(11);

            doc.text(
                "MASTER SCHEDULE — WEEKLY TIMETABLE",
                pageWidth / 2,
                16,
                { align: "center" }
            );

            doc.setFont("helvetica", "normal");
            doc.setFontSize(8);

            doc.text(
                `Program: ${programName}`,
                marginX,
                23
            );

            doc.text(
                `Section: ${sectionName}`,
                marginX,
                28
            );

            doc.text(
                `Academic Year: ${schoolYear}`,
                pageWidth / 2,
                23
            );

            doc.text(
                `Semester: ${printSemesterLabel(semesterValue)}`,
                pageWidth / 2,
                28
            );

            /*
             * Grid dimensions.
             * Timetable runs from 7:00 AM to 8:00 PM.
             */

            const gridLeft = marginX;
            const gridTop = 35;
            const gridWidth = contentWidth;
            const timeColumnWidth = 15;
            const dayColumnWidth =
                (gridWidth - timeColumnWidth) / DAYS.length;

            const gridHeight = 156;
            const hourHeight = gridHeight / 14;
            const gridBottom = gridTop + gridHeight;

            const timetableStart = 7 * 60;
            const timetableEnd = 21 * 60;

            /*
             * Day headers
             */

            doc.setFillColor(6, 40, 78);
            doc.rect(
                gridLeft,
                gridTop,
                timeColumnWidth,
                7,
                "F"
            );

            doc.setTextColor(255, 255, 255);
            doc.setFont("helvetica", "bold");
            doc.setFontSize(7);

            doc.text(
                "TIME",
                gridLeft + timeColumnWidth / 2,
                gridTop + 4.6,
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
                    7,
                    "F"
                );

                doc.setTextColor(255, 255, 255);
                doc.setFontSize(7);

                doc.text(
                    DAY_LABELS[day] || day,
                    x + dayColumnWidth / 2,
                    gridTop + 4.6,
                    { align: "center" }
                );
            });

            /*
 * 15-MINUTE GRID AND TIME LABELS
 */

            const totalSlots =
                (timetableEnd - timetableStart) / SLOT_MINUTES;

            const slotHeight =
                gridHeight / totalSlots;

            const dayStartX =
                gridLeft + timeColumnWidth;

            for (let index = 0; index <= totalSlots; index++) {
                const minutes =
                    timetableStart + index * SLOT_MINUTES;

                const y =
                    gridTop + 7 + index * slotHeight;

                const isFullHour = index % 4 === 0;
                const isHalfHour = index % 2 === 0;

                // Full-hour, half-hour, and quarter-hour grid lines.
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

                // Draw grid lines only across the day columns.
                doc.line(
                    dayStartX,
                    y,
                    gridLeft + gridWidth,
                    y
                );

                // Center each time label between grid lines.
                if (index < totalSlots) {
                    doc.setTextColor(60, 68, 80);

                    doc.setFont(
                        "helvetica",
                        isFullHour ? "bold" : "normal"
                    );

                    doc.setFontSize(4.5);

                    doc.text(
                        formatTime(formatTimeLabel(minutes)),
                        gridLeft + timeColumnWidth / 2,
                        y + slotHeight / 2 + 0.5,
                        { align: "center" }
                    );
                }
            }

            const actualGridTop = gridTop + 7;
            const actualGridBottom = actualGridTop + gridHeight;

            /*
             * Vertical grid lines
             */

            doc.setDrawColor(180, 190, 203);
            doc.setLineWidth(0.2);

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

            for (let index = 1; index <= DAYS.length; index++) {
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
                actualGridBottom,
                gridLeft + gridWidth,
                actualGridBottom
            );

            /*
             * Schedule blocks
             */

            sortedSchedules.forEach((schedule) => {
                const dayIndex = DAYS.indexOf(schedule.day);

                if (dayIndex === -1) return;

                const start = timeToMinutes(schedule.startTime);
                const end = timeToMinutes(schedule.endTime);

                // Ignore schedules entirely outside the visible timetable.
                if (end <= timetableStart || start >= timetableEnd) {
                    return;
                }

                const clippedStart = Math.max(start, timetableStart);
                const clippedEnd = Math.min(end, timetableEnd);

                const x =
                    gridLeft +
                    timeColumnWidth +
                    dayIndex * dayColumnWidth +
                    0.5;

                const y =
                    actualGridTop +
                    ((clippedStart - timetableStart) / 60) * hourHeight +
                    0.3;

                const width = dayColumnWidth - 1;
                const height =
                    ((clippedEnd - clippedStart) / 60) * hourHeight - 0.6;

                if (height <= 0) return;

                const isLaboratory =
                    getMeetingType(schedule) === "LABORATORY";

                // Blue = lecture; purple = laboratory.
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
                doc.roundedRect(
                    x,
                    y,
                    width,
                    height,
                    1,
                    1,
                    "FD"
                );

                const course = schedule.course || {};
                const room =
                    schedule.room?.name ||
                    "No Room";

                const faculty =
                    schedule.faculty?.name ||
                    "Unassigned";

                const blockPadding = 1.2;
                const textX = x + blockPadding;
                const textWidth = width - blockPadding * 2;
                let textY = y + 3;

                const addBlockText = (text, fontSize, bold = false) => {
                    doc.setFont(
                        "helvetica",
                        bold ? "bold" : "normal"
                    );

                    doc.setFontSize(fontSize);

                    const lines = doc.splitTextToSize(
                        String(text),
                        textWidth
                    );

                    const lineHeight = fontSize * 0.42;

                    if (
                        textY + lines.length * lineHeight >
                        y + height - 0.5
                    ) {
                        return false;
                    }

                    doc.text(
                        lines,
                        textX,
                        textY,
                        { lineHeightFactor: 1.05 }
                    );

                    textY += lines.length * lineHeight + 0.5;

                    return true;
                };

                // Always prioritize the course code/name.
                addBlockText(
                    course.code || course.name || "Untitled Course",
                    6,
                    true
                );

                if (height >= 8) {
                    addBlockText(
                        course.name || "Untitled Course",
                        5.5
                    );
                }

                if (height >= 13) {
                    addBlockText(
                        `${formatTime(schedule.startTime)}-${formatTime(schedule.endTime)}`,
                        5
                    );
                }

                if (height >= 18) {
                    addBlockText(`Room: ${room}`, 5);
                }

                if (height >= 23) {
                    addBlockText(faculty, 5);
                }
            });

            /*
             * Legend
             */

            const legendY = actualGridBottom + 5;

            doc.setFillColor(219, 234, 254);
            doc.setDrawColor(37, 99, 235);
            doc.rect(marginX, legendY, 4, 3, "FD");

            doc.setTextColor(40, 40, 40);
            doc.setFont("helvetica", "normal");
            doc.setFontSize(7);

            doc.text("Lecture", marginX + 6, legendY + 2.5);

            doc.setFillColor(237, 229, 255);
            doc.setDrawColor(124, 58, 237);
            doc.rect(marginX + 28, legendY, 4, 3, "FD");

            doc.text("Laboratory", marginX + 34, legendY + 2.5);

            doc.setTextColor(60, 60, 60);
            doc.text(
                `Total schedules: ${sortedSchedules.length}`,
                pageWidth - marginX,
                legendY + 2.5,
                { align: "right" }
            );

            /*
             * PAGE 2 ONWARD: DETAILED SCHEDULE TABLE
             */

            doc.addPage("a4", "landscape");

            doc.setTextColor(0, 0, 0);
            doc.setFont("helvetica", "bold");
            doc.setFontSize(15);

            doc.text(
                "STI COLLEGE BALAGTAS",
                pageWidth / 2,
                15,
                { align: "center" }
            );

            doc.setFontSize(11);

            doc.text(
                "MASTER SCHEDULE — DETAILED LIST",
                pageWidth / 2,
                22,
                { align: "center" }
            );

            doc.setFont("helvetica", "normal");
            doc.setFontSize(9);

            doc.text(`Program: ${programName}`, marginX, 32);
            doc.text(`Section: ${sectionName}`, marginX, 38);
            doc.text(`Academic Year: ${schoolYear}`, marginX, 44);

            doc.text(
                `Semester: ${printSemesterLabel(semesterValue)}`,
                pageWidth / 2,
                32
            );

            doc.text(
                `Total Schedules: ${sortedSchedules.length}`,
                pageWidth / 2,
                38
            );

            doc.text(
                `Generated: ${generatedDate}`,
                pageWidth / 2,
                44
            );

            if (sortedSchedules.length > 0) {
                const tableRows = sortedSchedules.map((schedule) => {
                    const course = schedule.course || {};

                    return [
                        DAY_LABELS[schedule.day] || schedule.day || "—",
                        `${formatTime(schedule.startTime)} - ${formatTime(schedule.endTime)}`,
                        course.code || "—",
                        course.name || "Untitled Course",
                        schedule.faculty?.name || "Unassigned",
                        schedule.room?.code ||
                        schedule.room?.name ||
                        "Unassigned",
                        getMeetingType(schedule) === "LABORATORY"
                            ? "Laboratory"
                            : "Lecture"
                    ];
                });

                const detailColWidths = {
                    day: 26,
                    time: 39,
                    code: 29,
                    faculty: 50,
                    room: 31,
                    type: 26
                };
                const courseNameWidth =
                    contentWidth -
                    (detailColWidths.day +
                        detailColWidths.time +
                        detailColWidths.code +
                        detailColWidths.faculty +
                        detailColWidths.room +
                        detailColWidths.type);

                autoTable(doc, {
                    startY: 52,
                    tableWidth: contentWidth,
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
                        overflow: "linebreak"
                    },
                    headStyles: {
                        fontStyle: "bold",
                        halign: "center",
                        fillColor: [6, 40, 78],
                        textColor: [255, 255, 255]
                    },
                    columnStyles: {
                        0: { cellWidth: detailColWidths.day },
                        1: { cellWidth: detailColWidths.time },
                        2: { cellWidth: detailColWidths.code },
                        3: { cellWidth: courseNameWidth },
                        4: { cellWidth: detailColWidths.faculty },
                        5: { cellWidth: detailColWidths.room },
                        6: { cellWidth: detailColWidths.type }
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
                        left: marginX,
                        right: marginX,
                        bottom: 15
                    }
                });

                /*
                 * Summary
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

                const totalHours = totalMinutes / 60;
                let summaryY = doc.lastAutoTable.finalY + 9;

                if (summaryY > pageHeight - 25) {
                    doc.addPage("a4", "landscape");
                    summaryY = 20;
                }

                doc.setFont("helvetica", "bold");
                doc.setFontSize(10);
                doc.setTextColor(0, 0, 0);

                doc.text("SCHEDULE SUMMARY", 14, summaryY);

                doc.setFont("helvetica", "normal");
                doc.setFontSize(9);

                doc.text(
                    `Total Scheduled Hours: ${totalHours.toFixed(1)}`,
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
            } else {
                doc.setFont("helvetica", "italic");
                doc.setFontSize(10);

                doc.text(
                    "No schedules have been assigned to this section yet.",
                    14,
                    60
                );
            }

            /*
             * FOOTER AND PAGE NUMBERS
             */

            const pageCount = doc.internal.getNumberOfPages();

            for (let page = 1; page <= pageCount; page++) {
                doc.setPage(page);

                doc.setFont("helvetica", "normal");
                doc.setFontSize(7);
                doc.setTextColor(70, 70, 70);

                doc.text(
                    "ScheduLogic — Academic Scheduling System",
                    14,
                    pageHeight - 8
                );

                doc.text(
                    `Page ${page} of ${pageCount}`,
                    pageWidth - 14,
                    pageHeight - 8,
                    { align: "right" }
                );
            }

            /*
             * SAVE PDF
             */

            const safeSectionName = String(
                section.name || "Section"
            )
                .replace(/[^a-z0-9]+/gi, "-")
                .replace(/^-+|-+$/g, "");

            const safeSchoolYear = String(
                schoolYear || "Academic-Year"
            )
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


            /*
             * Prevent schedules outside the
             * visible calendar from breaking
             * the layout.
             */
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

    const getMeetingType = (schedule) => {
        return schedule.component || "LECTURE";
    };


    /* ==========================================================
       EVENT TITLE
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

        <div className="schedule-page">


            {/* ====================================================
                HEADER
            ==================================================== */}

            <div className="schedule-page-header">

                <div>

                    <div className="schedule-title-row">

                        <CalendarDays
                            size={28}
                        />

                        <h1>
                            Master Schedule
                        </h1>

                    </div>


                    <div className="schedule-subtitle">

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


                {/* HEADER ACTIONS */}

                <div className="schedule-header-actions">

                    <button
                        type="button"
                        className="schedule-add-button"
                        onClick={() => setShowAddModal(true)}
                    >
                        <CalendarPlus2 size={17} />
                        Add Schedule
                    </button>


                    <button
                        type="button"
                        className="schedule-generate-button"
                        onClick={() =>
                            setShowGenerateModal(
                                true
                            )
                        }
                    >

                        <CalendarPlus
                            size={17}
                        />

                        Generate Schedule

                    </button>


                    <button
                        type="button"
                        className="schedule-print-button"
                        onClick={handlePrint}
                        disabled={!selectedSection}
                    >
                        <Printer size={17} />
                        Print Schedule
                    </button>
                </div>

            </div>


            {/* ====================================================
                ERROR
            ==================================================== */}

            {
                error && (

                    <div className="schedule-error">

                        {error}

                    </div>

                )
            }


            {/* ====================================================
                FILTER CARD
            ==================================================== */}

            <div className="schedule-filter-card">


                {/* VIEW TABS */}

                <div className="schedule-view-tabs">
                    <button
                        type="button"
                        className={activeView === "table" ? "active" : ""}
                        onClick={() => setActiveView("table")}
                    >
                        Table View
                    </button>

                    <button
                        type="button"
                        className={activeView === "timetable" ? "active" : ""}
                        onClick={() => setActiveView("timetable")}
                    >
                        <CalendarDays size={14} />
                        Timetable View
                    </button>
                </div>


                {/* FILTERS */}

                <div className="schedule-filter">


                    {/* ACADEMIC YEAR */}

                    <label htmlFor="admin-schedule-academic-year">

                        Academic Year

                        <select
                            id="admin-schedule-academic-year"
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

                    <label htmlFor="admin-schedule-semester">

                        Semester

                        <select
                            id="admin-schedule-semester"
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


                    {/* PROGRAM */}

                    <label>

                        Select Program

                        <select
                            value={
                                selectedProgram
                            }
                            onChange={
                                handleProgramChange
                            }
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
                                            program.code ||
                                            program.name
                                        }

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
                                !selectedProgram &&
                                sections.length === 0
                            }
                        >

                            <option value="">
                                Select Section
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

                                        {
                                            section.name
                                        }

                                    </option>

                                )
                            )}

                        </select>

                    </label>

                </div>

            </div>


            {/* ====================================================
                MASTER SCHEDULE
            ==================================================== */}

            <div className="master-schedule-card">


                {loading ? (

                    <div className="schedule-calendar-loading">

                        <div className="schedule-loading-spinner" />

                        Loading schedule...

                    </div>

                ) : !selectedSection ? (

                    <div className="schedule-select-prompt">

                        <CalendarDays
                            size={42}
                        />

                        <h3>
                            Select a Section
                        </h3>

                        <p>
                            Select a program and section
                            above to view its master schedule.
                        </p>

                    </div>


                ) : (
                    activeView === "table" ? (
                        <div className="schedule-table-wrapper">
                            <table className="schedule-data-table">
                                <thead>
                                    <tr>
                                        <th>Day</th>
                                        <th>Time</th>
                                        <th>Course Code</th>
                                        <th>Course Name</th>
                                        <th>Faculty</th>
                                        <th>Room</th>
                                        <th>Type</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {[...filteredSchedules]
                                        .sort((a, b) => {
                                            const dayOrder = {
                                                MONDAY: 1,
                                                TUESDAY: 2,
                                                WEDNESDAY: 3,
                                                THURSDAY: 4,
                                                FRIDAY: 5,
                                                SATURDAY: 6
                                            };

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
                                        })
                                        .map((schedule) => (
                                            <tr
                                                key={schedule.id}
                                                onClick={() => handleEditSchedule(schedule)}
                                                className="schedule-clickable-row"
                                            >
                                                <td>
                                                    {DAY_LABELS[schedule.day] || schedule.day}
                                                </td>

                                                <td className="schedule-table-time">
                                                    {formatTime(schedule.startTime)}
                                                    {" – "}
                                                    {formatTime(schedule.endTime)}
                                                </td>

                                                <td className="schedule-table-code">
                                                    {schedule.course?.code || "—"}
                                                </td>

                                                <td>
                                                    {getCourseName(schedule)}
                                                </td>

                                                <td>
                                                    {schedule.faculty?.name || "Unassigned"}
                                                </td>

                                                <td>
                                                    {schedule.room?.name || "Unassigned"}
                                                </td>

                                                <td>
                                                    <span
                                                        className={`schedule-type-badge ${getMeetingType(schedule) === "LABORATORY"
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
                                        ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="master-schedule">



                            {/* ==================================================
                            TIME HEADER
                        ================================================== */}

                            <div className="schedule-time-header">
                                TIME
                            </div>


                            {/* ==================================================
                            DAY HEADERS
                        ================================================== */}

                            {DAYS.map(
                                (day) => (

                                    <div
                                        key={day}
                                        className="schedule-day-header"
                                    >

                                        {
                                            DAY_LABELS[day]
                                        }

                                    </div>

                                )
                            )}


                            {/* ==================================================
                            TIME COLUMN
                        ================================================== */}

                            <div className="schedule-time-column">

                                {TIME_SLOTS.map(
                                    (minutes) => (

                                        <div
                                            key={
                                                minutes
                                            }
                                            className="schedule-time-label"
                                        >

                                            {
                                                formatTime(formatTimeLabel(minutes))
                                            }

                                        </div>

                                    )
                                )}

                            </div>


                            {/* ==================================================
                            DAY COLUMNS
                        ================================================== */}

                            {DAYS.map(
                                (day) => {

                                    const daySchedules =
                                        filteredSchedules.filter(
                                            (schedule) =>
                                                schedule.day ===
                                                day
                                        );


                                    return (

                                        <div
                                            key={day}
                                            className="schedule-day-column"
                                        >


                                            {/* 15-MINUTE GRID */}

                                            {TIME_SLOTS.map((minutes) => (
                                                <div
                                                    key={minutes}
                                                    className={`schedule-hour-line ${minutes % 60 === 0
                                                        ? "full-hour"
                                                        : minutes % 30 === 0
                                                            ? "half-hour"
                                                            : ""
                                                        }`}
                                                />
                                            ))}

                                            {/* SCHEDULE EVENTS */}

                                            {daySchedules.map(
                                                (schedule) => {

                                                    const type =
                                                        getMeetingType(
                                                            schedule
                                                        );


                                                    return (

                                                        <div
                                                            key={schedule.id}
                                                            className={`schedule-event ${type === "LABORATORY"
                                                                ? "laboratory"
                                                                : "lecture"
                                                                }`}
                                                            style={getScheduleStyle(schedule)}
                                                            onClick={() => handleEditSchedule(schedule)}
                                                            role="button"
                                                            tabIndex={0}
                                                            title="Click to edit schedule"
                                                            onKeyDown={(event) => {
                                                                if (event.key === "Enter" || event.key === " ") {
                                                                    event.preventDefault();
                                                                    handleEditSchedule(schedule);
                                                                }
                                                            }}
                                                        >


                                                            {/* SECTION */}

                                                            <div className="schedule-event-section">
                                                                {selectedSectionData?.name || "-"}
                                                            </div>


                                                            {/* COURSE */}

                                                            <div className="schedule-event-course">

                                                                {
                                                                    getCourseName(
                                                                        schedule
                                                                    )
                                                                }

                                                            </div>


                                                            {/* DETAILS */}

                                                            <div className="schedule-event-details">

                                                                <span>
                                                                    {
                                                                        schedule.room?.name ||
                                                                        "No Room"
                                                                    }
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


                                                            {/* TIME */}

                                                            <div className="schedule-event-time">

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


            {/* ====================================================
                EMPTY SCHEDULE MESSAGE
            ==================================================== */}

            {
                !loading &&
                selectedSection &&
                filteredSchedules.length === 0 && (

                    <div className="schedule-empty-message">

                        <CalendarDays
                            size={20}
                        />

                        <span>
                            No schedules have been assigned
                            to this section yet.
                        </span>

                    </div>

                )
            }


            {/* ====================================================
                LEGEND
            ==================================================== */}

            <div className="schedule-legend">


                <div>

                    <span className="legend-color lecture" />

                    Lecture Hours

                </div>


                <div>

                    <span className="legend-color laboratory" />

                    Laboratory Hours

                </div>


                <span className="schedule-last-updated">
                    LAST UPDATED:{" "}
                    {lastUpdated
                        ? formatTime(
                            `${String(lastUpdated.getHours()).padStart(2, "0")}:${String(lastUpdated.getMinutes()).padStart(2, "0")}`
                        ) + `:${String(lastUpdated.getSeconds()).padStart(2, "0")}`
                        : "UPDATING..."}
                </span>

            </div>


            {/* ====================================================
                ADD SCHEDULE MODAL
            ==================================================== */}

            {
                showAddModal && (

                    <AddScheduleModal

                        initialSemester={
                            selectedSemester
                        }

                        onClose={() =>
                            setShowAddModal(
                                false
                            )
                        }

                        onCreated={
                            handleCreated
                        }

                    />

                )
            }

            {/* ====================================================
    EDIT SCHEDULE MODAL
==================================================== */}

            {
                selectedSchedule && (

                    <EditScheduleModal
                        schedule={selectedSchedule}

                        onClose={() =>
                            setSelectedSchedule(null)
                        }

                        onUpdated={
                            handleScheduleUpdated
                        }

                        onDeleted={
                            handleScheduleDeleted
                        }
                    />

                )
            }


            {/* ====================================================
                AUTO GENERATE MODAL
            ==================================================== */}

            {
                showGenerateModal && (

                    <AutoGenerateScheduleModal

                        initialSemester={
                            selectedSemester
                        }

                        onClose={() =>
                            setShowGenerateModal(
                                false
                            )
                        }

                        onConfirmed={
                            handleGeneratedConfirmed
                        }

                    />

                )
            }

        </div >

    );

}


export default ScheduleManagement;