import {
    useEffect,
    useMemo,
    useState
} from "react";
import {
    BarChart3,
    BookOpen,
    CalendarDays,
    Download,
    FileText,
    Printer,
    School,
    Users,
    DoorOpen
} from "lucide-react";
import {
    getSchedules
} from "../../services/scheduleService";
import {
    getCurrentUser
} from "../../services/authService";
import api from "../../services/api";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import "../../styles/programHead/reports.css";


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
    MONDAY: "Monday",
    TUESDAY: "Tuesday",
    WEDNESDAY: "Wednesday",
    THURSDAY: "Thursday",
    FRIDAY: "Friday",
    SATURDAY: "Saturday"
};

const SEMESTER_LABELS = {
    FIRST: "1st Semester",
    SECOND: "2nd Semester",
    SUMMER: "Summer"
};


/* ============================================================
   HELPERS
============================================================ */

const timeToMinutes = (time) => {
    if (!time) {
        return 0;
    }

    const [
        hours,
        minutes
    ] = time
        .split(":")
        .map(Number);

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


const getScheduleHours = (schedule) => {
    const start =
        timeToMinutes(
            schedule.startTime
        );

    const end =
        timeToMinutes(
            schedule.endTime
        );

    if (end <= start) {
        return 0;
    }

    return (
        (end - start) / 60
    );
};


const formatHours = (hours) => {
    if (!hours) {
        return "0";
    }

    if (
        Number.isInteger(hours)
    ) {
        return String(hours);
    }

    return hours.toFixed(1);
};


const getProgramName = (schedule) => {
    const program =
        schedule.section?.program;

    if (!program) {
        return "Unassigned";
    }

    return (
        program.code ||
        program.name ||
        "Unassigned"
    );
};


const getSectionName = (schedule) => {
    return (
        schedule.section?.name ||
        "Unassigned"
    );
};


const getFacultyName = (schedule) => {
    return (
        schedule.faculty?.name ||
        "Unassigned"
    );
};


const getRoomName = (schedule) => {
    return (
        schedule.room?.name ||
        "Unassigned"
    );
};


const getCourseName = (schedule) => {
    return (
        schedule.course?.name ||
        schedule.course?.code ||
        "Untitled Course"
    );
};


/* ============================================================
   COMPONENT
============================================================ */

function Reports() {

    /* ==========================================================
       DATA
    ========================================================== */

    const [
        currentUser,
        setCurrentUser
    ] = useState(null);

    const [
        schedules,
        setSchedules
    ] = useState([]);

    const [
        faculty,
        setFaculty
    ] = useState([]);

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
        selectedAcademicYear,
        setSelectedAcademicYear
    ] = useState("ALL");

    const [
        selectedSemester,
        setSelectedSemester
    ] = useState("ALL");


    /* ==========================================================
       LOAD DATA
    ========================================================== */

    useEffect(() => {

        const loadReports = async () => {

            try {

                setLoading(true);
                setError("");

                const user =
                    await getCurrentUser();

                setCurrentUser(user);

                const [
                    schedulesResponse,
                    facultyResponse
                ] = await Promise.all([
                    getSchedules(),
                    api(
                        "/users/faculty/department"
                    )
                ]);

                const schedulesData =
                    Array.isArray(
                        schedulesResponse
                    )
                        ? schedulesResponse
                        : schedulesResponse?.data ||
                        schedulesResponse?.schedules ||
                        [];

                const facultyData =
                    Array.isArray(
                        facultyResponse
                    )
                        ? facultyResponse
                        : facultyResponse?.data ||
                        facultyResponse?.users ||
                        [];

                setSchedules(
                    schedulesData
                );

                setFaculty(
                    facultyData
                );

            } catch (err) {

                console.error(
                    "Failed to load Program Head reports:",
                    err
                );

                setError(
                    err.message ||
                    "Failed to load report data."
                );

            } finally {

                setLoading(false);

            }

        };

        loadReports();

    }, []);


    /* ============================================================
   PROGRAM-SCOPED SCHEDULES
============================================================ */

    const programSchedules =
        useMemo(() => {

            if (
                !currentUser?.programId
            ) {
                return [];
            }

            return schedules.filter(
                (schedule) => {

                    const programId =
                        schedule.section?.programId ??
                        schedule.section?.program?.id;

                    return (
                        String(programId) ===
                        String(
                            currentUser.programId
                        )
                    );

                }
            );

        }, [
            schedules,
            currentUser
        ]);


    /* ============================================================
       ACADEMIC YEAR OPTIONS
    ============================================================ */

    const academicYears =
        useMemo(() => {

            const years =
                new Set();

            programSchedules.forEach(
                (schedule) => {

                    const schoolYear =
                        schedule.section
                            ?.curriculum
                            ?.schoolYear;

                    if (schoolYear) {

                        years.add(
                            schoolYear
                        );

                    }

                }
            );

            return Array.from(
                years
            ).sort();

        }, [
            programSchedules
        ]);


    /* ============================================================
       SEMESTER OPTIONS
    ============================================================ */

    const semesters =
        useMemo(() => {

            const values =
                new Set();

            programSchedules.forEach(
                (schedule) => {

                    if (
                        schedule.semester
                    ) {

                        values.add(
                            schedule.semester
                        );

                    }

                }
            );

            return Array.from(
                values
            );

        }, [
            programSchedules
        ]);


    /* ============================================================
       FILTERED SCHEDULES
    ============================================================ */

    const filteredSchedules =
        useMemo(() => {

            return programSchedules.filter(
                (schedule) => {

                    const section =
                        schedule.section;


                    /* Academic Year */

                    if (
                        selectedAcademicYear !==
                        "ALL"
                    ) {

                        const schoolYear =
                            section
                                ?.curriculum
                                ?.schoolYear;

                        if (
                            schoolYear !==
                            selectedAcademicYear
                        ) {

                            return false;

                        }

                    }


                    /* Semester */

                    if (
                        selectedSemester !==
                        "ALL"
                    ) {

                        if (
                            schedule.semester !==
                            selectedSemester
                        ) {

                            return false;

                        }

                    }


                    return true;

                }
            );

        }, [
            programSchedules,
            selectedAcademicYear,
            selectedSemester
        ]);


    /* ============================================================
       PROGRAM
    ============================================================ */

    const programInfo =
        useMemo(() => {

            if (
                currentUser?.program
            ) {
                return currentUser.program;
            }

            const firstSchedule =
                filteredSchedules[0];

            return (
                firstSchedule
                    ?.section
                    ?.program ||
                null
            );

        }, [
            currentUser,
            filteredSchedules
        ]);


    const programName =
        programInfo?.code ||
        programInfo?.name ||
        "Your Assigned Program";


    /* ============================================================
       SUMMARY STATISTICS
    ============================================================ */

    const totalSchedules =
        filteredSchedules.length;


    const activeSections =
        useMemo(() => {

            const sections =
                new Set();

            filteredSchedules.forEach(
                (schedule) => {

                    if (
                        schedule.section?.id
                    ) {

                        sections.add(
                            schedule.section.id
                        );

                    }

                }
            );

            return sections.size;

        }, [filteredSchedules]);


    const assignedFaculty =
        useMemo(() => {

            const facultyIds =
                new Set();

            filteredSchedules.forEach(
                (schedule) => {

                    if (
                        schedule.faculty?.id
                    ) {

                        facultyIds.add(
                            schedule.faculty.id
                        );

                    }

                }
            );

            return facultyIds.size;

        }, [filteredSchedules]);


    const roomsUsed =
        useMemo(() => {

            const roomIds =
                new Set();

            filteredSchedules.forEach(
                (schedule) => {

                    if (
                        schedule.room?.id
                    ) {

                        roomIds.add(
                            schedule.room.id
                        );

                    }

                }
            );

            return roomIds.size;

        }, [filteredSchedules]);


    /* ============================================================
       TOTAL HOURS
    ============================================================ */

    const totalScheduledHours =
        useMemo(() => {

            return filteredSchedules.reduce(
                (
                    total,
                    schedule
                ) => {

                    return (
                        total +
                        getScheduleHours(
                            schedule
                        )
                    );

                },
                0
            );

        }, [filteredSchedules]);


    /* ============================================================
       COURSE COUNT
    ============================================================ */

    const courseCount =
        useMemo(() => {

            return new Set(
                filteredSchedules
                    .map(
                        (schedule) =>
                            schedule.course?.id
                    )
                    .filter(Boolean)
            ).size;

        }, [filteredSchedules]);


    /* ============================================================
       DAY DISTRIBUTION
    ============================================================ */

    const dayDistribution =
        useMemo(() => {

            const counts = {};

            DAYS.forEach(
                (day) => {
                    counts[day] = 0;
                }
            );

            filteredSchedules.forEach(
                (schedule) => {

                    if (
                        counts[
                        schedule.day
                        ] !== undefined
                    ) {

                        counts[
                            schedule.day
                        ] += 1;

                    }

                }
            );

            return DAYS.map(
                (day) => ({
                    day,
                    count:
                        counts[day]
                })
            );

        }, [filteredSchedules]);


    const maxDayCount =
        Math.max(
            ...dayDistribution.map(
                (item) =>
                    item.count
            ),
            1
        );


    /* ============================================================
       PROGRAM SUMMARY
    ============================================================ */

    const programSummary =
        useMemo(() => {

            if (
                filteredSchedules.length === 0
            ) {
                return [];
            }

            const map =
                new Map();

            filteredSchedules.forEach(
                (schedule) => {

                    const program =
                        schedule.section
                            ?.program;

                    if (!program) {
                        return;
                    }

                    const key =
                        program.id;

                    if (
                        !map.has(key)
                    ) {

                        map.set(
                            key,
                            {
                                id:
                                    program.id,
                                name:
                                    program.code ||
                                    program.name ||
                                    "Unknown",
                                schedules: 0,
                                sections:
                                    new Set(),
                                hours: 0
                            }
                        );

                    }

                    const item =
                        map.get(key);

                    item.schedules += 1;

                    if (
                        schedule.section?.id
                    ) {

                        item.sections.add(
                            schedule.section.id
                        );

                    }

                    item.hours +=
                        getScheduleHours(
                            schedule
                        );

                }
            );

            return Array.from(
                map.values()
            )
                .map(
                    (item) => ({
                        ...item,
                        sections:
                            item.sections.size
                    })
                )
                .sort(
                    (a, b) =>
                        b.schedules -
                        a.schedules
                );

        }, [filteredSchedules]);


    /* ============================================================
       FACULTY LOAD
    ============================================================ */

    const facultyLoad =
        useMemo(() => {

            const scheduleMap =
                new Map();

            filteredSchedules.forEach(
                (schedule) => {

                    const facultyMember =
                        schedule.faculty;

                    if (!facultyMember) {
                        return;
                    }

                    if (
                        !scheduleMap.has(
                            facultyMember.id
                        )
                    ) {

                        scheduleMap.set(
                            facultyMember.id,
                            {
                                id:
                                    facultyMember.id,
                                name:
                                    facultyMember.name ||
                                    "Unknown",
                                schedules: 0,
                                hours: 0,
                                programs:
                                    new Set()
                            }
                        );

                    }

                    const item =
                        scheduleMap.get(
                            facultyMember.id
                        );

                    item.schedules += 1;

                    item.hours +=
                        getScheduleHours(
                            schedule
                        );

                    const program =
                        getProgramName(
                            schedule
                        );

                    if (
                        program !==
                        "Unassigned"
                    ) {

                        item.programs.add(
                            program
                        );

                    }

                }
            );


            /*
             * Include faculty from the Program
             * Head's department even when they
             * currently have no schedule.
             */
            faculty.forEach(
                (facultyMember) => {

                    if (
                        !scheduleMap.has(
                            facultyMember.id
                        )
                    ) {

                        scheduleMap.set(
                            facultyMember.id,
                            {
                                id:
                                    facultyMember.id,
                                name:
                                    facultyMember.name ||
                                    "Unknown",
                                schedules: 0,
                                hours: 0,
                                programs:
                                    new Set()
                            }
                        );

                    }

                }
            );


            return Array.from(
                scheduleMap.values()
            )
                .map(
                    (item) => ({
                        ...item,
                        programs:
                            Array.from(
                                item.programs
                            ).join(", ") ||
                            "—"
                    })
                )
                .sort(
                    (a, b) =>
                        b.hours -
                        a.hours
                );

        }, [
            filteredSchedules,
            faculty
        ]);


    /* ============================================================
       ROOM UTILIZATION
    ============================================================ */

    const roomUtilization =
        useMemo(() => {

            const map =
                new Map();

            filteredSchedules.forEach(
                (schedule) => {

                    const room =
                        schedule.room;

                    if (!room) {
                        return;
                    }

                    const key =
                        room.id;

                    if (
                        !map.has(key)
                    ) {

                        map.set(
                            key,
                            {
                                id:
                                    room.id,
                                name:
                                    room.name ||
                                    "Unknown",
                                schedules: 0,
                                hours: 0
                            }
                        );

                    }

                    const item =
                        map.get(key);

                    item.schedules += 1;

                    item.hours +=
                        getScheduleHours(
                            schedule
                        );

                }
            );

            return Array.from(
                map.values()
            ).sort(
                (a, b) =>
                    b.schedules -
                    a.schedules
            );

        }, [filteredSchedules]);


    /* ============================================================
       SECTION SUMMARY
    ============================================================ */

    const sectionSummary =
        useMemo(() => {

            const map =
                new Map();

            filteredSchedules.forEach(
                (schedule) => {

                    const section =
                        schedule.section;

                    if (!section) {
                        return;
                    }

                    const key =
                        section.id;

                    if (
                        !map.has(key)
                    ) {

                        map.set(
                            key,
                            {
                                id:
                                    section.id,
                                name:
                                    section.name ||
                                    "Unknown",
                                program:
                                    getProgramName(
                                        schedule
                                    ),
                                schedules: 0,
                                hours: 0
                            }
                        );

                    }

                    const item =
                        map.get(key);

                    item.schedules += 1;

                    item.hours +=
                        getScheduleHours(
                            schedule
                        );

                }
            );

            return Array.from(
                map.values()
            ).sort(
                (a, b) =>
                    a.name.localeCompare(
                        b.name
                    )
            );

        }, [filteredSchedules]);


    /* ============================================================
       FILTER SUMMARY
    ============================================================ */

    const filterDescription =
        useMemo(() => {

            const parts = [];

            if (
                selectedAcademicYear !==
                "ALL"
            ) {

                parts.push(
                    selectedAcademicYear
                );

            }

            if (
                selectedSemester !==
                "ALL"
            ) {

                parts.push(
                    SEMESTER_LABELS[
                    selectedSemester
                    ] ||
                    selectedSemester
                );

            }

            if (
                parts.length === 0
            ) {

                return "All scheduling records";

            }

            return parts.join(
                " • "
            );

        }, [
            selectedAcademicYear,
            selectedSemester
        ]);


    /* ============================================================
       CSV EXPORT
    ============================================================ */

    /* ============================================================
   PDF EXPORT
============================================================ */

    const openPDFPreview = (
        doc,
        filename
    ) => {

        const blob =
            doc.output("blob");

        const url =
            URL.createObjectURL(blob);

        const previewWindow =
            window.open(
                url,
                "_blank"
            );

        if (!previewWindow) {

            URL.revokeObjectURL(url);
            return;

        }

        previewWindow.document.title =
            filename;

        setTimeout(() => {

            URL.revokeObjectURL(url);

        }, 60000);

    };


    const generateProgramHeadReportsPDF = () => {

        if (filteredSchedules.length === 0) {
            return;
        }

        const doc = new jsPDF({
            orientation: "landscape",
            unit: "mm",
            format: "a4"
        });

        const pageWidth =
            doc.internal.pageSize.getWidth();

        const pageHeight =
            doc.internal.pageSize.getHeight();

        /* ========================================================
           REPORT FILTER INFORMATION
        ======================================================== */

        const academicYearText =
            selectedAcademicYear === "ALL"
                ? "All Academic Years"
                : selectedAcademicYear;

        const semesterText =
            selectedSemester === "ALL"
                ? "All Semesters"
                : (
                    SEMESTER_LABELS[selectedSemester] ||
                    selectedSemester
                );


        /* ========================================================
           HEADER
        ======================================================== */

        doc.setFillColor(6, 40, 78);

        doc.rect(
            0,
            0,
            pageWidth,
            32,
            "F"
        );

        doc.setTextColor(255, 255, 255);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(18);

        doc.text(
            "ScheduLogic",
            15,
            13
        );

        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);

        doc.text(
            "STI College Balagtas",
            15,
            20
        );

        doc.text(
            "Program Head Reports",
            15,
            26
        );


        /* ========================================================
           REPORT INFORMATION
        ======================================================== */

        doc.setTextColor(40, 48, 60);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);

        doc.text(
            "Program Scheduling Overview",
            15,
            43
        );

        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);

        doc.text(
            `Academic Year: ${academicYearText}`,
            15,
            50
        );

        doc.text(
            `Semester: ${semesterText}`,
            15,
            56
        );

        doc.text(
            `Program: ${programName}`,
            15,
            62
        );

        doc.setFont("helvetica", "bold");

        doc.text(
            `Total Schedule Entries: ${totalSchedules}`,
            pageWidth - 15,
            50,
            {
                align: "right"
            }
        );


        /* ========================================================
           TABLE HELPER
        ======================================================== */

        const addReportTable = (
            title,
            headers,
            rows,
            startY
        ) => {

            let currentY = startY;

            // Keep the section title with its table.
            if (currentY > 175) {

                doc.addPage();
                currentY = 20;

            }

            doc.setFont("helvetica", "bold");
            doc.setFontSize(11);
            doc.setTextColor(40, 48, 60);

            doc.text(
                title,
                15,
                currentY
            );

            autoTable(
                doc,
                {
                    startY: currentY + 5,

                    head: [
                        headers
                    ],

                    body: rows.length > 0
                        ? rows
                        : [
                            [
                                "No data available",
                                ...headers.slice(1).map(() => "")
                            ]
                        ],

                    theme: "grid",

                    styles: {
                        font: "helvetica",
                        fontSize: 8,
                        cellPadding: 3,
                        textColor: [45, 55, 70],
                        lineColor: [215, 220, 226],
                        lineWidth: 0.2,
                        valign: "middle"
                    },

                    headStyles: {
                        fillColor: [6, 40, 78],
                        textColor: [255, 255, 255],
                        fontStyle: "bold",
                        halign: "center"
                    },

                    alternateRowStyles: {
                        fillColor: [247, 249, 251]
                    },

                    margin: {
                        top: 15,
                        left: 15,
                        right: 15,
                        bottom: 15
                    }
                }
            );

            return (
                doc.lastAutoTable.finalY + 10
            );

        };


        /* ========================================================
           SUMMARY STATISTICS
        ======================================================== */

        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);
        doc.setTextColor(40, 48, 60);

        doc.text(
            "Summary Statistics",
            15,
            73
        );

        autoTable(
            doc,
            {
                startY: 78,

                head: [[
                    "Total Schedules",
                    "Active Sections",
                    "Assigned Faculty",
                    "Rooms Used",
                    "Scheduled Hours",
                    "Courses"
                ]],

                body: [[
                    totalSchedules,
                    activeSections,
                    assignedFaculty,
                    roomsUsed,
                    formatHours(totalScheduledHours),
                    courseCount
                ]],

                theme: "grid",

                styles: {
                    font: "helvetica",
                    fontSize: 9,
                    cellPadding: 4,
                    textColor: [45, 55, 70],
                    halign: "center",
                    lineColor: [215, 220, 226],
                    lineWidth: 0.2
                },

                headStyles: {
                    fillColor: [6, 40, 78],
                    textColor: [255, 255, 255],
                    fontStyle: "bold",
                    halign: "center"
                },

                bodyStyles: {
                    fontStyle: "bold"
                },

                margin: {
                    left: 15,
                    right: 15
                }
            }
        );


        /* ========================================================
           DAY DISTRIBUTION
        ======================================================== */

        let nextY =
            doc.lastAutoTable.finalY + 12;

        nextY = addReportTable(
            "Schedule Distribution",
            [
                "Day",
                "Schedule Entries"
            ],
            dayDistribution.map((item) => [
                DAY_LABELS[item.day] || item.day,
                item.count
            ]),
            nextY
        );


        /* ========================================================
           PROGRAM SCHEDULE SUMMARY
        ======================================================== */

        nextY = addReportTable(
            "Program Schedule Summary",
            [
                "Program",
                "Sections",
                "Schedules",
                "Hours"
            ],
            programSummary.map((item) => [
                item.name,
                item.sections,
                item.schedules,
                formatHours(item.hours)
            ]),
            nextY
        );


        /* ========================================================
           FACULTY LOAD
        ======================================================== */

        nextY = addReportTable(
            "Faculty Load Report",
            [
                "Faculty",
                "Program",
                "Schedule Entries",
                "Total Hours"
            ],
            facultyLoad.map((member) => [
                member.name,
                member.programs,
                member.schedules,
                formatHours(member.hours)
            ]),
            nextY
        );


        /* ========================================================
           ROOM UTILIZATION
        ======================================================== */

        nextY = addReportTable(
            "Room Utilization",
            [
                "Room",
                "Schedules",
                "Hours"
            ],
            roomUtilization.map((room) => [
                room.name,
                room.schedules,
                formatHours(room.hours)
            ]),
            nextY
        );


        /* ========================================================
           SECTION SCHEDULE SUMMARY
        ======================================================== */

        nextY = addReportTable(
            "Section Schedule Summary",
            [
                "Section",
                "Program",
                "Schedules",
                "Hours"
            ],
            sectionSummary.map((section) => [
                section.name,
                section.program,
                section.schedules,
                formatHours(section.hours)
            ]),
            nextY
        );


        /* ========================================================
           DETAILED SCHEDULE ENTRIES
        ======================================================== */

        const scheduleRows =
            [...filteredSchedules]
                .sort((a, b) => {

                    const sectionCompare =
                        getSectionName(a).localeCompare(
                            getSectionName(b)
                        );

                    if (sectionCompare !== 0) {
                        return sectionCompare;
                    }

                    const dayCompare =
                        DAYS.indexOf(a.day) -
                        DAYS.indexOf(b.day);

                    if (dayCompare !== 0) {
                        return dayCompare;
                    }

                    return (
                        timeToMinutes(a.startTime) -
                        timeToMinutes(b.startTime)
                    );

                })
                .map((schedule) => [
                    getSectionName(schedule),
                    getCourseName(schedule),
                    DAY_LABELS[schedule.day] ||
                    schedule.day ||
                    "—",
                    `${schedule.startTime || "—"} - ${schedule.endTime || "—"}`,
                    getFacultyName(schedule),
                    getRoomName(schedule),
                    formatHours(
                        getScheduleHours(schedule)
                    )
                ]);

        addReportTable(
            "Detailed Schedule Entries",
            [
                "Section",
                "Course",
                "Day",
                "Time",
                "Faculty",
                "Room",
                "Hours"
            ],
            scheduleRows,
            nextY
        );


        /* ========================================================
           FOOTER / PAGE NUMBERS
        ======================================================== */

        const totalPages =
            doc.internal.getNumberOfPages();

        for (
            let page = 1;
            page <= totalPages;
            page++
        ) {

            doc.setPage(page);

            doc.setFont("helvetica", "normal");
            doc.setFontSize(8);
            doc.setTextColor(140, 145, 155);

            doc.text(
                "Generated by ScheduLogic",
                15,
                pageHeight - 8
            );

            doc.text(
                `Page ${page} of ${totalPages}`,
                pageWidth / 2,
                pageHeight - 8,
                {
                    align: "center"
                }
            );

            doc.text(
                new Date().toLocaleString(),
                pageWidth - 15,
                pageHeight - 8,
                {
                    align: "right"
                }
            );

        }


        /* ========================================================
           DOWNLOAD PDF
        ======================================================== */

        return doc;

    };


    /* ============================================================
   PRINT PDF
============================================================ */

    const handlePrint = () => {
        if (filteredSchedules.length === 0) {
            return;
        }

        const doc = generateProgramHeadReportsPDF();

        if (doc) {
            openPDFPreview(
                doc,
                "Program_Head_Reports.pdf"
            );
        }
    };

    const handleExport = () => {
        const doc = generateProgramHeadReportsPDF();

        if (doc) {
            doc.save("Program_Head_Reports.pdf");
        }
    };


    /* ============================================================
       RENDER
    ============================================================ */

    return (

        <div className="program-head-reports-page">

            {/* ====================================================
                HEADER
            ==================================================== */}

            <div className="program-head-reports-header">

                <div>

                    <div className="program-head-reports-title-row">

                        <BarChart3
                            size={28}
                        />

                        <h1>
                            Reports
                        </h1>

                    </div>

                    <p className="program-head-reports-subtitle">
                        Scheduling reports and summaries
                        for your assigned program.
                    </p>

                </div>


                <div className="program-head-reports-header-actions">

                    <button
                        type="button"
                        className="program-head-reports-print-button"
                        onClick={
                            handlePrint
                        }
                    >

                        <Printer
                            size={16}
                        />

                        Print Reports

                    </button>


                    <button
                        type="button"
                        className="program-head-reports-export-button"
                        onClick={
                            handleExport
                        }
                        disabled={
                            filteredSchedules.length === 0
                        }
                    >

                        <Download
                            size={16}
                        />

                        Export Report

                    </button>

                </div>

            </div>


            {/* ====================================================
                ERROR
            ==================================================== */}

            {error && (

                <div className="program-head-reports-error">
                    {error}
                </div>

            )}


            {/* ====================================================
                FILTERS
            ==================================================== */}

            <div className="program-head-reports-filter-card">

                <label className="program-head-reports-filter">

                    <span>
                        Academic Year
                    </span>

                    <select
                        value={
                            selectedAcademicYear
                        }
                        onChange={
                            (event) =>
                                setSelectedAcademicYear(
                                    event.target.value
                                )
                        }
                    >

                        <option value="ALL">
                            All Academic Years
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


                <label className="program-head-reports-filter">

                    <span>
                        Semester
                    </span>

                    <select
                        value={
                            selectedSemester
                        }
                        onChange={
                            (event) =>
                                setSelectedSemester(
                                    event.target.value
                                )
                        }
                    >

                        <option value="ALL">
                            All Semesters
                        </option>

                        {semesters.map(
                            (semester) => (

                                <option
                                    key={semester}
                                    value={semester}
                                >
                                    {
                                        SEMESTER_LABELS[
                                        semester
                                        ] ||
                                        semester
                                    }
                                </option>

                            )
                        )}

                    </select>

                </label>


                <div className="program-head-reports-program">

                    <span>
                        Program
                    </span>

                    <strong>
                        {programName}
                    </strong>

                </div>


                <div className="program-head-reports-filter-summary">

                    <span>
                        Showing
                    </span>

                    <strong>
                        {filterDescription}
                    </strong>

                </div>

            </div>


            {/* ====================================================
                LOADING
            ==================================================== */}

            {loading ? (

                <div className="program-head-reports-loading">

                    <div className="program-head-reports-spinner" />

                    Loading reports...

                </div>

            ) : (

                <>

                    {/* ==================================================
                        STAT CARDS
                    ================================================== */}

                    <div className="program-head-reports-stat-grid">

                        <div className="program-head-reports-stat-card">

                            <div className="program-head-reports-stat-icon">
                                <CalendarDays
                                    size={20}
                                />
                            </div>

                            <div>

                                <span className="program-head-reports-stat-label">
                                    Total Schedules
                                </span>

                                <strong className="program-head-reports-stat-value">
                                    {totalSchedules}
                                </strong>

                            </div>

                        </div>


                        <div className="program-head-reports-stat-card">

                            <div className="program-head-reports-stat-icon">
                                <School
                                    size={20}
                                />
                            </div>

                            <div>

                                <span className="program-head-reports-stat-label">
                                    Active Sections
                                </span>

                                <strong className="program-head-reports-stat-value">
                                    {activeSections}
                                </strong>

                            </div>

                        </div>


                        <div className="program-head-reports-stat-card">

                            <div className="program-head-reports-stat-icon">
                                <Users
                                    size={20}
                                />
                            </div>

                            <div>

                                <span className="program-head-reports-stat-label">
                                    Assigned Faculty
                                </span>

                                <strong className="program-head-reports-stat-value">
                                    {assignedFaculty}
                                </strong>

                            </div>

                        </div>


                        <div className="program-head-reports-stat-card">

                            <div className="program-head-reports-stat-icon">
                                <DoorOpen
                                    size={20}
                                />
                            </div>

                            <div>

                                <span className="program-head-reports-stat-label">
                                    Rooms Used
                                </span>

                                <strong className="program-head-reports-stat-value">
                                    {roomsUsed}
                                </strong>

                            </div>

                        </div>

                    </div>


                    {/* ==================================================
                        SECONDARY SUMMARY
                    ================================================== */}

                    <div className="program-head-reports-secondary-summary">

                        <div>

                            <span>
                                Scheduled Hours
                            </span>

                            <strong>
                                {
                                    formatHours(
                                        totalScheduledHours
                                    )
                                }
                            </strong>

                        </div>


                        <div>

                            <span>
                                Courses
                            </span>

                            <strong>
                                {courseCount}
                            </strong>

                        </div>


                        <div>

                            <span>
                                Faculty Department
                            </span>

                            <strong>
                                {
                                    currentUser?.department ||
                                    "—"
                                }
                            </strong>

                        </div>

                    </div>


                    {/* ==================================================
                        MAIN REPORT GRID
                    ================================================== */}

                    <div className="program-head-reports-main-grid">

                        {/* Schedule Distribution */}

                        <section className="program-head-report-panel">

                            <div className="program-head-report-panel-header">

                                <div>

                                    <h2>
                                        Schedule Distribution
                                    </h2>

                                    <p>
                                        Number of schedules assigned
                                        to each day.
                                    </p>

                                </div>

                                <CalendarDays
                                    size={19}
                                />

                            </div>


                            <div className="program-head-day-distribution">

                                {dayDistribution.map(
                                    (item) => {

                                        const percentage =
                                            (
                                                item.count /
                                                maxDayCount
                                            ) *
                                            100;

                                        return (

                                            <div
                                                key={
                                                    item.day
                                                }
                                                className="program-head-day-bar-row"
                                            >

                                                <span className="program-head-day-bar-label">
                                                    {
                                                        DAY_LABELS[
                                                        item.day
                                                        ]
                                                    }
                                                </span>

                                                <div className="program-head-day-bar-track">

                                                    <div
                                                        className="program-head-day-bar-fill"
                                                        style={{
                                                            width:
                                                                `${percentage}%`
                                                        }}
                                                    />

                                                </div>

                                                <strong className="program-head-day-bar-value">
                                                    {
                                                        item.count
                                                    }
                                                </strong>

                                            </div>

                                        );

                                    }
                                )}

                            </div>

                        </section>


                        {/* Program Summary */}

                        <section className="program-head-report-panel">

                            <div className="program-head-report-panel-header">

                                <div>

                                    <h2>
                                        Program Schedule Summary
                                    </h2>

                                    <p>
                                        Schedule distribution for your assigned program.
                                    </p>

                                </div>

                                <BookOpen
                                    size={19}
                                />

                            </div>


                            {programSummary.length === 0 ? (

                                <div className="program-head-report-no-data">
                                    No program data available.
                                </div>

                            ) : (

                                <div className="program-head-report-table-wrapper">

                                    <table className="program-head-report-table">

                                        <thead>

                                            <tr>

                                                <th>
                                                    Program
                                                </th>

                                                <th>
                                                    Sections
                                                </th>

                                                <th>
                                                    Schedules
                                                </th>

                                                <th>
                                                    Hours
                                                </th>

                                            </tr>

                                        </thead>

                                        <tbody>

                                            {programSummary.map(
                                                (item) => (

                                                    <tr
                                                        key={
                                                            item.id
                                                        }
                                                    >

                                                        <td className="program-head-report-primary-cell">
                                                            {
                                                                item.name
                                                            }
                                                        </td>

                                                        <td>
                                                            {
                                                                item.sections
                                                            }
                                                        </td>

                                                        <td>
                                                            {
                                                                item.schedules
                                                            }
                                                        </td>

                                                        <td>
                                                            {
                                                                formatHours(
                                                                    item.hours
                                                                )
                                                            }
                                                        </td>

                                                    </tr>

                                                )
                                            )}

                                        </tbody>

                                    </table>

                                </div>

                            )}

                        </section>

                    </div>


                    {/* ==================================================
                        FACULTY LOAD
                    ================================================== */}

                    <section className="program-head-report-panel program-head-report-full-panel">

                        <div className="program-head-report-panel-header">

                            <div>

                                <h2>
                                    Faculty Load Report
                                </h2>

                                <p>
                                    Faculty workload within your
                                    department and program schedules.
                                </p>

                            </div>

                            <Users
                                size={19}
                            />

                        </div>


                        {facultyLoad.length === 0 ? (

                            <div className="program-head-report-no-data">
                                No faculty data available.
                            </div>

                        ) : (

                            <div className="program-head-report-table-wrapper">

                                <table className="program-head-report-table">

                                    <thead>

                                        <tr>

                                            <th>
                                                Faculty
                                            </th>

                                            <th>
                                                Program
                                            </th>

                                            <th>
                                                Schedule Entries
                                            </th>

                                            <th>
                                                Total Hours
                                            </th>

                                        </tr>

                                    </thead>

                                    <tbody>

                                        {facultyLoad.map(
                                            (member) => (

                                                <tr
                                                    key={
                                                        member.id
                                                    }
                                                >

                                                    <td className="program-head-report-primary-cell">
                                                        {
                                                            member.name
                                                        }
                                                    </td>

                                                    <td>
                                                        {
                                                            member.programs
                                                        }
                                                    </td>

                                                    <td>
                                                        {
                                                            member.schedules
                                                        }
                                                    </td>

                                                    <td>
                                                        {
                                                            formatHours(
                                                                member.hours
                                                            )
                                                        }
                                                    </td>

                                                </tr>

                                            )
                                        )}

                                    </tbody>

                                </table>

                            </div>

                        )}

                    </section>


                    {/* ==================================================
                        ROOM + SECTION
                    ================================================== */}

                    <div className="program-head-reports-main-grid">

                        {/* Room Utilization */}

                        <section className="program-head-report-panel">

                            <div className="program-head-report-panel-header">

                                <div>

                                    <h2>
                                        Room Utilization
                                    </h2>

                                    <p>
                                        Room assignments used by
                                        your program.
                                    </p>

                                </div>

                                <DoorOpen
                                    size={19}
                                />

                            </div>


                            {roomUtilization.length === 0 ? (

                                <div className="program-head-report-no-data">
                                    No room schedule data available.
                                </div>

                            ) : (

                                <div className="program-head-report-table-wrapper">

                                    <table className="program-head-report-table">

                                        <thead>

                                            <tr>

                                                <th>
                                                    Room
                                                </th>

                                                <th>
                                                    Schedules
                                                </th>

                                                <th>
                                                    Hours
                                                </th>

                                            </tr>

                                        </thead>

                                        <tbody>

                                            {roomUtilization.map(
                                                (room) => (

                                                    <tr
                                                        key={
                                                            room.id
                                                        }
                                                    >

                                                        <td className="program-head-report-primary-cell">
                                                            {
                                                                room.name
                                                            }
                                                        </td>

                                                        <td>
                                                            {
                                                                room.schedules
                                                            }
                                                        </td>

                                                        <td>
                                                            {
                                                                formatHours(
                                                                    room.hours
                                                                )
                                                            }
                                                        </td>

                                                    </tr>

                                                )
                                            )}

                                        </tbody>

                                    </table>

                                </div>

                            )}

                        </section>


                        {/* Section Summary */}

                        <section className="program-head-report-panel">

                            <div className="program-head-report-panel-header">

                                <div>

                                    <h2>
                                        Section Schedule Summary
                                    </h2>

                                    <p>
                                        Schedule entries assigned
                                        to your sections.
                                    </p>

                                </div>

                                <School
                                    size={19}
                                />

                            </div>


                            {sectionSummary.length === 0 ? (

                                <div className="program-head-report-no-data">
                                    No section schedule data available.
                                </div>

                            ) : (

                                <div className="program-head-report-table-wrapper">

                                    <table className="program-head-report-table">

                                        <thead>

                                            <tr>

                                                <th>
                                                    Section
                                                </th>

                                                <th>
                                                    Program
                                                </th>

                                                <th>
                                                    Schedules
                                                </th>

                                                <th>
                                                    Hours
                                                </th>

                                            </tr>

                                        </thead>

                                        <tbody>

                                            {sectionSummary.map(
                                                (section) => (

                                                    <tr
                                                        key={
                                                            section.id
                                                        }
                                                    >

                                                        <td className="program-head-report-primary-cell">
                                                            {
                                                                section.name
                                                            }
                                                        </td>

                                                        <td>
                                                            {
                                                                section.program
                                                            }
                                                        </td>

                                                        <td>
                                                            {
                                                                section.schedules
                                                            }
                                                        </td>

                                                        <td>
                                                            {
                                                                formatHours(
                                                                    section.hours
                                                                )
                                                            }
                                                        </td>

                                                    </tr>

                                                )
                                            )}

                                        </tbody>

                                    </table>

                                </div>

                            )}

                        </section>

                    </div>


                    {/* ==================================================
                        FOOTER
                    ================================================== */}

                    <div className="program-head-reports-footer">

                        <div>

                            <FileText
                                size={15}
                            />

                            <span>
                                Report generated from current
                                ScheduLogic scheduling records.
                            </span>

                        </div>

                        <span>
                            {filteredSchedules.length}
                            {" "}
                            schedule records
                        </span>

                    </div>

                </>

            )}

        </div>

    );

}


export default Reports;