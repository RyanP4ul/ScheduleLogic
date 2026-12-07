import { useEffect, useMemo, useState } from "react";

import {
    BarChart3,
    BookOpen,
    CalendarDays,
    Download,
    FileText,
    Printer,
    School,
    Users,
    DoorOpen,
    FileDown,
    Table2,
    CalendarRange
} from "lucide-react";

import {
    getSchedules
} from "../../services/scheduleService";

import {
    getInterfaceUtilization,
    getExportVolume,
    trackExport
} from "../../services/analyticsService";

import {
    getRooms
} from "../../services/roomService";

import "../../styles/admin/reports.css";

import jsPDF from "jspdf";

import autoTable from "jspdf-autotable";

import * as XLSX from "xlsx";

import usePageTracking from "../../hooks/usePageTracking";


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

    if (
        end <= start
    ) {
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
        schedule.room?.code ||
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

    usePageTracking(
        "Reports",
        "/admin/reports"
    );

    /* ==========================================================
       DATA
    ========================================================== */

    const [
        schedules,
        setSchedules
    ] = useState([]);

    const [
        rooms,
        setRooms
    ] = useState([]);

    const [
        loading,
        setLoading
    ] = useState(true);

    const [
        error,
        setError
    ] = useState("");

    const [
        interfaceUtilization,
        setInterfaceUtilization
    ] = useState([]);

    const [
        exportVolume,
        setExportVolume
    ] = useState({
        total: 0,
        data: []
    });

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

    const [
        selectedProgram,
        setSelectedProgram
    ] = useState("ALL");


    /* ==========================================================
       LOAD DATA
    ========================================================== */

    useEffect(() => {
        loadSchedules();
        loadInterfaceUtilization();
        loadExportVolume();
    }, []);

    const loadSchedules = async () => {

        try {

            setLoading(true);

            setError("");

            const [
                scheduleData,
                roomData
            ] = await Promise.all([
                getSchedules(),
                getRooms()
            ]);

            setSchedules(
                Array.isArray(scheduleData)
                    ? scheduleData
                    : []
            );

            setRooms(
                Array.isArray(roomData)
                    ? roomData
                    : []
            );

        } catch (err) {

            console.error(
                "Failed to load report data:",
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

    const loadInterfaceUtilization =
        async () => {

            try {

                const data =
                    await getInterfaceUtilization();

                setInterfaceUtilization(
                    Array.isArray(data?.data)
                        ? data.data
                        : []
                );

            } catch (err) {

                console.error(
                    "Failed to load interface utilization:",
                    err
                );

            }

        };

    const loadExportVolume = async () => {
        try {
            const data = await getExportVolume();

            setExportVolume({
                total: data?.total || 0,
                data: Array.isArray(data?.data)
                    ? data.data
                    : []
            });
        } catch (err) {
            console.error(
                "Failed to load export volume:",
                err
            );
        }
    };

    const recordExport = async (
        format,
        reportType
    ) => {
        try {
            await trackExport(
                format,
                reportType
            );

            await loadExportVolume();
        } catch (error) {
            console.error(
                `Failed to track ${reportType} export:`,
                error
            );
        }
    };

    /* ==========================================================
       ACADEMIC YEAR OPTIONS
    ========================================================== */

    const academicYears =
        useMemo(() => {

            const years =
                new Set();

            schedules.forEach(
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

        }, [schedules]);


    /* ==========================================================
       SEMESTER OPTIONS
    ========================================================== */

    const semesters =
        useMemo(() => {

            const values =
                new Set();

            schedules.forEach(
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

        }, [schedules]);


    /* ==========================================================
       PROGRAM OPTIONS
    ========================================================== */

    const programs =
        useMemo(() => {

            const map =
                new Map();

            schedules.forEach(
                (schedule) => {

                    const program =
                        schedule.section
                            ?.program;

                    if (!program) {
                        return;
                    }

                    if (
                        !map.has(
                            program.id
                        )
                    ) {

                        map.set(
                            program.id,
                            program
                        );

                    }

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
       FILTERED SCHEDULES
    ========================================================== */

    const filteredSchedules =
        useMemo(() => {

            return schedules.filter(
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


                    /* Program */

                    if (
                        selectedProgram !==
                        "ALL"
                    ) {

                        if (
                            String(
                                section?.programId
                            ) !==
                            String(
                                selectedProgram
                            )
                        ) {

                            return false;

                        }

                    }


                    return true;

                }
            );

        }, [
            schedules,
            selectedAcademicYear,
            selectedSemester,
            selectedProgram
        ]);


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

            const faculty =
                new Set();

            filteredSchedules.forEach(
                (schedule) => {

                    if (
                        schedule.faculty?.id
                    ) {

                        faculty.add(
                            schedule.faculty.id
                        );

                    }

                }
            );

            return faculty.size;

        }, [filteredSchedules]);


    const roomsUsed =
        useMemo(() => {

            const rooms =
                new Set();

            filteredSchedules.forEach(
                (schedule) => {

                    if (
                        schedule.room?.id
                    ) {

                        rooms.add(
                            schedule.room.id
                        );

                    }

                }
            );

            return rooms.size;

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

            const map =
                new Map();

            filteredSchedules.forEach(
                (schedule) => {

                    const faculty =
                        schedule.faculty;

                    if (!faculty) {
                        return;
                    }

                    const key =
                        faculty.id;

                    if (
                        !map.has(key)
                    ) {

                        map.set(
                            key,
                            {
                                id:
                                    faculty.id,
                                name:
                                    faculty.name ||
                                    "Unknown",
                                schedules: 0,
                                hours: 0,
                                programs:
                                    new Set()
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

            return Array.from(
                map.values()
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

        }, [filteredSchedules]);

    /* ============================================================
   XLSX REPORT STYLING
============================================================ */

    const XLSX_COLORS = {
        navy: "06284E",
        navyLight: "EAF0F6",
        blue: "1D4ED8",
        text: "1F2937",
        muted: "6B7280",
        border: "D1D5DB",
        white: "FFFFFF",
        alternate: "F8FAFC",
        green: "15803D",
        greenLight: "DCFCE7",
        yellow: "A16207",
        yellowLight: "FEF3C7",
        red: "B91C1C",
        redLight: "FEE2E2"
    };


    /* ------------------------------------------------------------
       SHEET TITLE
    ------------------------------------------------------------ */

    const addXLSXTitle = (
        worksheet,
        reportTitle,
        subtitle
    ) => {

        XLSX.utils.sheet_add_aoa(
            worksheet,
            [
                ["SCHEDULOGIC"],
                [reportTitle],
                [subtitle],
                [""]
            ],
            {
                origin: "A1"
            }
        );

    };


    /* ------------------------------------------------------------
       HEADER STYLING
    ------------------------------------------------------------ */

    const styleXLSXHeader = (
        worksheet,
        headerRow,
        columnCount
    ) => {

        for (
            let column = 0;
            column < columnCount;
            column++
        ) {

            const cellAddress =
                XLSX.utils.encode_cell({
                    r: headerRow,
                    c: column
                });

            if (!worksheet[cellAddress]) {
                continue;
            }

            worksheet[cellAddress].s = {
                font: {
                    bold: true,
                    color: XLSX_COLORS.white,
                    sz: 11
                },

                fill: {
                    patternType: "solid",
                    fgColor: {
                        rgb: XLSX_COLORS.navy
                    }
                },

                alignment: {
                    horizontal: "center",
                    vertical: "center",
                    wrapText: true
                },

                border: {
                    top: {
                        style: "thin",
                        color: {
                            rgb: XLSX_COLORS.border
                        }
                    },

                    bottom: {
                        style: "thin",
                        color: {
                            rgb: XLSX_COLORS.border
                        }
                    },

                    left: {
                        style: "thin",
                        color: {
                            rgb: XLSX_COLORS.border
                        }
                    },

                    right: {
                        style: "thin",
                        color: {
                            rgb: XLSX_COLORS.border
                        }
                    }
                }
            };

        }

    };


    /* ------------------------------------------------------------
       DATA ROW STYLING
    ------------------------------------------------------------ */

    const styleXLSXDataRows = (
        worksheet,
        startRow,
        endRow,
        columnCount
    ) => {

        for (
            let row = startRow;
            row <= endRow;
            row++
        ) {

            for (
                let column = 0;
                column < columnCount;
                column++
            ) {

                const cellAddress =
                    XLSX.utils.encode_cell({
                        r: row,
                        c: column
                    });

                const cell =
                    worksheet[cellAddress];

                if (!cell) {
                    continue;
                }

                cell.s = {
                    font: {
                        color: XLSX_COLORS.text,
                        sz: 10
                    },

                    fill: {
                        patternType: "solid",
                        fgColor: {
                            rgb:
                                row % 2 === 0
                                    ? XLSX_COLORS.white
                                    : XLSX_COLORS.alternate
                        }
                    },

                    alignment: {
                        vertical: "center"
                    },

                    border: {
                        top: {
                            style: "thin",
                            color: {
                                rgb: XLSX_COLORS.border
                            }
                        },

                        bottom: {
                            style: "thin",
                            color: {
                                rgb: XLSX_COLORS.border
                            }
                        },

                        left: {
                            style: "thin",
                            color: {
                                rgb: XLSX_COLORS.border
                            }
                        },

                        right: {
                            style: "thin",
                            color: {
                                rgb: XLSX_COLORS.border
                            }
                        }
                    }
                };

            }

        }

    };


    /* ------------------------------------------------------------
       TITLE STYLING
    ------------------------------------------------------------ */

    const styleXLSXTitle = (
        worksheet,
        lastColumn
    ) => {

        const titleCells = [
            "A1",
            "A2",
            "A3"
        ];

        titleCells.forEach(
            (cellAddress, index) => {

                const cell =
                    worksheet[cellAddress];

                if (!cell) {
                    return;
                }

                cell.s = {
                    font: {
                        bold: index < 2,
                        color:
                            index === 0
                                ? XLSX_COLORS.navy
                                : index === 1
                                    ? XLSX_COLORS.text
                                    : XLSX_COLORS.muted,
                        sz:
                            index === 0
                                ? 16
                                : index === 1
                                    ? 13
                                    : 10
                    },

                    alignment: {
                        vertical: "center"
                    }
                };

            }
        );

        worksheet["!merges"] = [
            {
                s: {
                    r: 0,
                    c: 0
                },

                e: {
                    r: 0,
                    c: lastColumn
                }
            },

            {
                s: {
                    r: 1,
                    c: 0
                },

                e: {
                    r: 1,
                    c: lastColumn
                }
            },

            {
                s: {
                    r: 2,
                    c: 0
                },

                e: {
                    r: 2,
                    c: lastColumn
                }
            }
        ];

    };


    /* ------------------------------------------------------------
       GENERAL SHEET SETTINGS
    ------------------------------------------------------------ */

    /* ============================================================
   PDF PREVIEW
============================================================ */

    const openPDFPreview = (
        doc,
        filename
    ) => {

        const blob =
            doc.output("blob");

        const url =
            URL.createObjectURL(
                blob
            );

        const previewWindow =
            window.open(
                url,
                "_blank"
            );

        if (!previewWindow) {

            URL.revokeObjectURL(
                url
            );

            return;

        }

        previewWindow.document.title =
            filename;

        /*
           Give the browser PDF viewer time
           to load before releasing the URL.
        */

        setTimeout(() => {

            URL.revokeObjectURL(
                url
            );

        }, 60000);

    };

    const setupXLSXSheet = (
        worksheet,
        {
            title,
            subtitle,
            columnWidths,
            headerRow,
            dataStartRow,
            columnCount,
            freezeRows = headerRow + 1,
            autoFilter = true
        }
    ) => {

        addXLSXTitle(
            worksheet,
            title,
            subtitle
        );

        styleXLSXTitle(
            worksheet,
            columnCount - 1
        );

        styleXLSXHeader(
            worksheet,
            headerRow,
            columnCount
        );

        const range =
            XLSX.utils.decode_range(
                worksheet["!ref"]
            );

        styleXLSXDataRows(
            worksheet,
            dataStartRow,
            range.e.r,
            columnCount
        );

        worksheet["!cols"] =
            columnWidths.map(
                (width) => ({
                    width
                })
            );

        worksheet["!rows"] = [
            {
                hpt: 24
            },

            {
                hpt: 21
            },

            {
                hpt: 18
            },

            {
                hpt: 8
            },

            {
                hpt: 24
            }
        ];

        worksheet["!freeze"] = {
            xSplit: 0,
            ySplit: freezeRows
        };

        if (autoFilter) {

            const range =
                XLSX.utils.decode_range(
                    worksheet["!ref"]
                );

            worksheet["!autofilter"] = {
                ref: XLSX.utils.encode_range({
                    s: {
                        r: headerRow,
                        c: 0
                    },

                    e: {
                        r: range.e.r,
                        c: columnCount - 1
                    }
                })
            };

        }

    };

    const generateFacultyLoadPDF = (
        mode = "download"
    ) => {

        const doc =
            new jsPDF({
                orientation: "landscape",
                unit: "mm",
                format: "a4"
            });


        /* ========================================================
           PAGE SETTINGS
        ======================================================== */

        const pageWidth =
            doc.internal.pageSize.getWidth();

        const pageHeight =
            doc.internal.pageSize.getHeight();


        /* ========================================================
           HEADER
        ======================================================== */

        doc.setFillColor(
            6,
            40,
            78
        );

        doc.rect(
            0,
            0,
            pageWidth,
            32,
            "F"
        );


        doc.setTextColor(
            255,
            255,
            255
        );

        doc.setFont(
            "helvetica",
            "bold"
        );

        doc.setFontSize(
            18
        );

        doc.text(
            "ScheduLogic",
            15,
            13
        );


        doc.setFontSize(
            10
        );

        doc.setFont(
            "helvetica",
            "normal"
        );

        doc.text(
            "STI College Balagtas",
            15,
            20
        );

        doc.text(
            "Faculty Load Report",
            15,
            26
        );


        /* ========================================================
           REPORT INFORMATION
        ======================================================== */

        doc.setTextColor(
            40,
            48,
            60
        );

        doc.setFont(
            "helvetica",
            "bold"
        );

        doc.setFontSize(
            11
        );

        doc.text(
            "Faculty Load",
            15,
            43
        );


        doc.setFont(
            "helvetica",
            "normal"
        );

        doc.setFontSize(
            9
        );


        const academicYearText =
            selectedAcademicYear === "ALL"
                ? "All Academic Years"
                : selectedAcademicYear;

        const semesterText =
            selectedSemester === "ALL"
                ? "All Semesters"
                : (
                    SEMESTER_LABELS[
                    selectedSemester
                    ] ||
                    selectedSemester
                );

        const programText =
            selectedProgram === "ALL"
                ? "All Programs"
                : (
                    programs.find(
                        (item) =>
                            String(item.id) ===
                            String(selectedProgram)
                    )?.code ||
                    programs.find(
                        (item) =>
                            String(item.id) ===
                            String(selectedProgram)
                    )?.name ||
                    "Selected Program"
                );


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
            `Program: ${programText}`,
            15,
            62
        );


        /* ========================================================
           GENERATE TABLE DATA
        ======================================================== */

        const tableRows =
            facultyLoad.map(
                (faculty) => {

                    return [

                        faculty.name ||
                        "Unknown Faculty",

                        faculty.programs ||
                        "—",

                        faculty.schedules ??
                        0,

                        `${Number(
                            faculty.hours || 0
                        ).toFixed(1)} hrs`

                    ];

                }
            );


        /* ========================================================
           EMPTY DATA
        ======================================================== */

        if (
            tableRows.length === 0
        ) {

            doc.setTextColor(
                100,
                100,
                100
            );

            doc.setFontSize(
                11
            );

            doc.text(
                "No faculty load data is available for the selected filters.",
                15,
                75
            );

            if (mode === "preview") {

                openPDFPreview(
                    doc,
                    "Faculty_Load_Report.pdf"
                );

            } else {

                doc.save(
                    "Faculty_Load_Report.pdf"
                );

            }

            return;

        }


        /* ========================================================
           TABLE
        ======================================================== */

        autoTable(
            doc,
            {
                startY: 70,

                head: [
                    [
                        "Faculty",
                        "Program",
                        "Schedule Entries",
                        "Total Hours"
                    ]
                ],

                body:
                    tableRows,

                theme:
                    "grid",

                styles: {
                    font:
                        "helvetica",

                    fontSize:
                        8.5,

                    cellPadding:
                        4,

                    textColor:
                        [
                            45,
                            55,
                            70
                        ],

                    lineColor:
                        [
                            215,
                            220,
                            226
                        ],

                    lineWidth:
                        0.2
                },

                headStyles: {
                    fillColor:
                        [
                            6,
                            40,
                            78
                        ],

                    textColor:
                        [
                            255,
                            255,
                            255
                        ],

                    fontStyle:
                        "bold",

                    halign:
                        "center"
                },

                columnStyles: {

                    0: {
                        cellWidth:
                            75
                    },

                    1: {
                        cellWidth:
                            75
                    },

                    2: {
                        cellWidth:
                            45,

                        halign:
                            "center"
                    },

                    3: {
                        cellWidth:
                            45,

                        halign:
                            "center"
                    }

                },

                alternateRowStyles: {
                    fillColor:
                        [
                            247,
                            249,
                            251
                        ]
                },

                margin: {
                    left:
                        15,

                    right:
                        15
                }
            }
        );


        /* ========================================================
           FOOTER
        ======================================================== */

        const finalY =
            doc.lastAutoTable.finalY + 12;


        doc.setFontSize(
            8
        );

        doc.setTextColor(
            120,
            125,
            135
        );

        doc.text(
            "Generated by ScheduLogic",
            15,
            finalY
        );


        doc.text(
            `Generated: ${new Date().toLocaleString()}`,
            pageWidth - 15,
            finalY,
            {
                align:
                    "right"
            }
        );


        /* ========================================================
           PAGE NUMBERS
        ======================================================== */

        const totalPages =
            doc.internal
                .getNumberOfPages();


        for (
            let page = 1;
            page <= totalPages;
            page++
        ) {

            doc.setPage(
                page
            );

            doc.setFontSize(
                8
            );

            doc.setTextColor(
                140,
                145,
                155
            );

            doc.text(
                `Page ${page} of ${totalPages}`,
                pageWidth / 2,
                pageHeight - 8,
                {
                    align:
                        "center"
                }
            );

        }


        /* ========================================================
           DOWNLOAD
        ======================================================== */

        if (mode === "preview") {

            openPDFPreview(
                doc,
                "Faculty_Load_Report.pdf"
            );

        } else {

            doc.save(
                "Faculty_Load_Report.pdf"
            );

        }

        recordExport(
            "PDF",
            "Faculty Load"
        );

    };

    const generateFacultyLoadXLSX = () => {

        const rows =
            facultyLoad.map(
                (faculty) => ({
                    Faculty:
                        faculty.name ||
                        "Unknown Faculty",

                    Program:
                        faculty.programs ||
                        "—",

                    "Schedule Entries":
                        faculty.schedules ??
                        0,

                    "Total Hours":
                        Number(
                            faculty.hours || 0
                        )
                })
            );

        const worksheet =
            XLSX.utils.json_to_sheet(
                rows,
                {
                    origin: "A5"
                }
            );

        setupXLSXSheet(
            worksheet,
            {
                title:
                    "FACULTY LOAD REPORT",

                subtitle:
                    "Teaching hours and schedule assignment summary",

                columnWidths: [
                    28,
                    24,
                    20,
                    18
                ],

                headerRow: 4,
                dataStartRow: 5,
                columnCount: 4
            }
        );

        const range =
            XLSX.utils.decode_range(
                worksheet["!ref"]
            );

        for (
            let row = 5;
            row <= range.e.r;
            row++
        ) {

            const hoursCell =
                worksheet[
                XLSX.utils.encode_cell({
                    r: row,
                    c: 3
                })
                ];

            if (hoursCell) {

                hoursCell.z =
                    '0.0" hrs"';

                hoursCell.alignment = {
                    horizontal: "center",
                    vertical: "center"
                };

            }

            const scheduleCell =
                worksheet[
                XLSX.utils.encode_cell({
                    r: row,
                    c: 2
                })
                ];

            if (scheduleCell) {

                scheduleCell.alignment = {
                    horizontal: "center",
                    vertical: "center"
                };

            }

        }

        const workbook =
            XLSX.utils.book_new();

        XLSX.utils.book_append_sheet(
            workbook,
            worksheet,
            "Faculty Load"
        );

        XLSX.writeFile(
            workbook,
            "Faculty_Load_Report.xlsx"
        );

        recordExport(
            "XLSX",
            "Faculty Load"
        );

    };

    const generateRoomUtilizationPDF = (
        mode = "download"
    ) => {

        const doc =
            new jsPDF({
                orientation: "portrait",
                unit: "mm",
                format: "a4"
            });


        /* ========================================================
           PAGE SETTINGS
        ======================================================== */

        const pageWidth =
            doc.internal.pageSize.getWidth();

        const pageHeight =
            doc.internal.pageSize.getHeight();


        /* ========================================================
           CALCULATE ROOM COUNTS
        ======================================================== */

        const instructionalRooms =
            rooms.filter(
                (room) =>
                    room.classification ===
                    "LECTURE_ROOM" ||
                    room.classification ===
                    "COMPUTER_LAB" ||
                    room.classification ===
                    "SCIENCE_LAB"
            );


        const scheduledRoomIds =
            new Set(
                filteredSchedules
                    .map(
                        (schedule) =>
                            schedule.room?.id
                    )
                    .filter(Boolean)
            );


        let lab = 0;
        let lecture = 0;
        let idle = 0;


        instructionalRooms.forEach(
            (room) => {

                const isUsed =
                    scheduledRoomIds.has(
                        room.id
                    );


                if (!isUsed) {

                    idle += 1;

                    return;

                }


                if (
                    room.classification ===
                    "COMPUTER_LAB" ||
                    room.classification ===
                    "SCIENCE_LAB"
                ) {

                    lab += 1;

                    return;

                }


                if (
                    room.classification ===
                    "LECTURE_ROOM"
                ) {

                    lecture += 1;

                }

            }
        );


        const total =
            lab +
            lecture +
            idle;


        const labPercentage =
            total > 0
                ? Math.round(
                    (lab / total) * 100
                )
                : 0;

        const lecturePercentage =
            total > 0
                ? Math.round(
                    (lecture / total) * 100
                )
                : 0;

        const idlePercentage =
            total > 0
                ? Math.round(
                    (idle / total) * 100
                )
                : 0;


        /* ========================================================
           HEADER
        ======================================================== */

        doc.setFillColor(
            6,
            40,
            78
        );

        doc.rect(
            0,
            0,
            pageWidth,
            32,
            "F"
        );


        doc.setTextColor(
            255,
            255,
            255
        );

        doc.setFont(
            "helvetica",
            "bold"
        );

        doc.setFontSize(
            18
        );

        doc.text(
            "ScheduLogic",
            15,
            13
        );


        doc.setFont(
            "helvetica",
            "normal"
        );

        doc.setFontSize(
            10
        );

        doc.text(
            "STI College Balagtas",
            15,
            20
        );

        doc.text(
            "Room Utilization Report",
            15,
            26
        );


        /* ========================================================
           REPORT INFORMATION
        ======================================================== */

        doc.setTextColor(
            40,
            48,
            60
        );

        doc.setFont(
            "helvetica",
            "bold"
        );

        doc.setFontSize(
            11
        );

        doc.text(
            "Room Utilization",
            15,
            43
        );


        doc.setFont(
            "helvetica",
            "normal"
        );

        doc.setFontSize(
            9
        );


        const academicYearText =
            selectedAcademicYear === "ALL"
                ? "All Academic Years"
                : selectedAcademicYear;


        const semesterText =
            selectedSemester === "ALL"
                ? "All Semesters"
                : (
                    SEMESTER_LABELS[
                    selectedSemester
                    ] ||
                    selectedSemester
                );


        const selectedProgramObject =
            programs.find(
                (item) =>
                    String(item.id) ===
                    String(selectedProgram)
            );


        const programText =
            selectedProgram === "ALL"
                ? "All Programs"
                : (
                    selectedProgramObject?.code ||
                    selectedProgramObject?.name ||
                    "Selected Program"
                );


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
            `Program: ${programText}`,
            15,
            62
        );


        /* ========================================================
           SUMMARY
        ======================================================== */

        doc.setFont(
            "helvetica",
            "bold"
        );

        doc.setFontSize(
            10
        );

        doc.text(
            `Total Instructional Rooms: ${total}`,
            15,
            72
        );


        /* ========================================================
           UTILIZATION SUMMARY TABLE
        ======================================================== */

        autoTable(
            doc,
            {
                startY: 80,

                head: [
                    [
                        "Classification",
                        "Rooms",
                        "Percentage"
                    ]
                ],

                body: [
                    [
                        "Lab",
                        lab,
                        `${labPercentage}%`
                    ],

                    [
                        "Lecture",
                        lecture,
                        `${lecturePercentage}%`
                    ],

                    [
                        "Idle",
                        idle,
                        `${idlePercentage}%`
                    ]
                ],

                theme:
                    "grid",

                styles: {
                    font:
                        "helvetica",

                    fontSize:
                        9,

                    cellPadding:
                        4,

                    textColor:
                        [
                            45,
                            55,
                            70
                        ],

                    lineColor:
                        [
                            215,
                            220,
                            226
                        ],

                    lineWidth:
                        0.2
                },

                headStyles: {
                    fillColor:
                        [
                            6,
                            40,
                            78
                        ],

                    textColor:
                        [
                            255,
                            255,
                            255
                        ],

                    fontStyle:
                        "bold",

                    halign:
                        "center"
                },

                columnStyles: {

                    0: {
                        cellWidth:
                            80
                    },

                    1: {
                        cellWidth:
                            40,

                        halign:
                            "center"
                    },

                    2: {
                        cellWidth:
                            45,

                        halign:
                            "center"
                    }

                },

                alternateRowStyles: {
                    fillColor:
                        [
                            247,
                            249,
                            251
                        ]
                },

                margin: {
                    left:
                        15,

                    right:
                        15
                }
            }
        );


        /* ========================================================
           ROOM DETAILS
        ======================================================== */

        const roomRows =
            instructionalRooms.map(
                (room) => {

                    const isUsed =
                        scheduledRoomIds.has(
                            room.id
                        );


                    let classification =
                        "Lecture";

                    if (
                        room.classification ===
                        "COMPUTER_LAB" ||
                        room.classification ===
                        "SCIENCE_LAB"
                    ) {

                        classification =
                            "Lab";

                    }


                    return [
                        room.name || "Unknown",

                        classification,

                        isUsed
                            ? "In Use"
                            : "Idle",

                        room.capacity ?? "—"
                    ];

                }
            );


        const roomTableStartY =
            (
                doc.lastAutoTable?.finalY ||
                80
            ) + 15;


        doc.setFont(
            "helvetica",
            "bold"
        );

        doc.setFontSize(
            10
        );

        doc.setTextColor(
            40,
            48,
            60
        );

        doc.text(
            "Instructional Room Details",
            15,
            roomTableStartY
        );


        autoTable(
            doc,
            {
                startY:
                    roomTableStartY + 7,

                head: [
                    [
                        "Room Name",
                        "Type",
                        "Status",
                        "Capacity"
                    ]
                ],

                body:
                    roomRows,

                theme:
                    "grid",

                styles: {
                    font:
                        "helvetica",

                    fontSize:
                        8,

                    cellPadding:
                        3,

                    textColor:
                        [
                            45,
                            55,
                            70
                        ],

                    lineColor:
                        [
                            215,
                            220,
                            226
                        ],

                    lineWidth:
                        0.2
                },

                headStyles: {
                    fillColor:
                        [
                            6,
                            40,
                            78
                        ],

                    textColor:
                        [
                            255,
                            255,
                            255
                        ],

                    fontStyle:
                        "bold",

                    halign:
                        "center"
                },

                alternateRowStyles: {
                    fillColor:
                        [
                            247,
                            249,
                            251
                        ]
                },

                margin: {
                    left:
                        15,

                    right:
                        15
                }
            }
        );


        /* ========================================================
           FOOTER
        ======================================================== */

        const totalPages =
            doc.internal
                .getNumberOfPages();


        for (
            let page = 1;
            page <= totalPages;
            page++
        ) {

            doc.setPage(
                page
            );

            doc.setFontSize(
                8
            );

            doc.setFont(
                "helvetica",
                "normal"
            );

            doc.setTextColor(
                140,
                145,
                155
            );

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
                    align:
                        "center"
                }
            );

            doc.text(
                new Date().toLocaleString(),
                pageWidth - 15,
                pageHeight - 8,
                {
                    align:
                        "right"
                }
            );

        }


        /* ========================================================
           DOWNLOAD
        ======================================================== */

        if (mode === "preview") {

            openPDFPreview(
                doc,
                "Room_Utilization_Report.pdf"
            );

        } else {

            doc.save(
                "Room_Utilization_Report.pdf"
            );

        }

        recordExport(
            "PDF",
            "Room Utilization"
        );

    };

    const generateRoomUtilizationXLSX = () => {

        const lab =
            roomUtilization.find(
                (item) =>
                    item.key === "LAB"
            )?.value || 0;

        const lecture =
            roomUtilization.find(
                (item) =>
                    item.key === "LECTURE"
            )?.value || 0;

        const idle =
            roomUtilization.find(
                (item) =>
                    item.key === "IDLE"
            )?.value || 0;

        const scheduledRoomIds =
            new Set(
                filteredSchedules
                    .map(
                        (schedule) =>
                            schedule.room?.id
                    )
                    .filter(Boolean)
            );

        const instructionalRooms =
            rooms.filter(
                (room) =>
                    room.classification ===
                    "LECTURE_ROOM" ||
                    room.classification ===
                    "COMPUTER_LAB" ||
                    room.classification ===
                    "SCIENCE_LAB"
            );

        const summaryRows = [
            {
                Classification: "Lab",

                Rooms:
                    instructionalRooms
                        .filter(
                            (room) =>
                                room.classification ===
                                "COMPUTER_LAB" ||
                                room.classification ===
                                "SCIENCE_LAB"
                        )
                        .filter(
                            (room) =>
                                scheduledRoomIds.has(
                                    room.id
                                )
                        ).length,

                Percentage:
                    Number(lab)
            },

            {
                Classification: "Lecture",

                Rooms:
                    instructionalRooms
                        .filter(
                            (room) =>
                                room.classification ===
                                "LECTURE_ROOM"
                        )
                        .filter(
                            (room) =>
                                scheduledRoomIds.has(
                                    room.id
                                )
                        ).length,

                Percentage:
                    Number(lecture)
            },

            {
                Classification: "Idle",

                Rooms:
                    instructionalRooms
                        .filter(
                            (room) =>
                                !scheduledRoomIds.has(
                                    room.id
                                )
                        ).length,

                Percentage:
                    Number(idle)
            }
        ];

        const roomRows =
            instructionalRooms.map(
                (room) => {

                    const isUsed =
                        scheduledRoomIds.has(
                            room.id
                        );

                    let classification =
                        "Lecture";

                    if (
                        room.classification ===
                        "COMPUTER_LAB" ||
                        room.classification ===
                        "SCIENCE_LAB"
                    ) {
                        classification =
                            "Lab";
                    }

                    return [
                        room.name || "Unknown",

                        classification,

                        isUsed
                            ? "In Use"
                            : "Idle",

                        room.capacity ??
                        "—"
                    ];

                }
            );

        /* ========================================================
           SUMMARY SHEET
        ======================================================== */

        const summaryWorksheet =
            XLSX.utils.json_to_sheet(
                summaryRows,
                {
                    origin: "A5"
                }
            );

        setupXLSXSheet(
            summaryWorksheet,
            {
                title:
                    "ROOM UTILIZATION REPORT",

                subtitle:
                    "Instructional room utilization summary",

                columnWidths: [
                    24,
                    14,
                    18
                ],

                headerRow: 4,
                dataStartRow: 5,
                columnCount: 3,
                autoFilter: false
            }
        );

        const summaryRange =
            XLSX.utils.decode_range(
                summaryWorksheet["!ref"]
            );

        for (
            let row = 5;
            row <= summaryRange.e.r;
            row++
        ) {

            const roomsCell =
                summaryWorksheet[
                XLSX.utils.encode_cell({
                    r: row,
                    c: 1
                })
                ];

            if (roomsCell) {

                roomsCell.alignment = {
                    horizontal: "center",
                    vertical: "center"
                };

            }

            const percentageCell =
                summaryWorksheet[
                XLSX.utils.encode_cell({
                    r: row,
                    c: 2
                })
                ];

            if (percentageCell) {

                percentageCell.z =
                    '0.0"%"';

                percentageCell.alignment = {
                    horizontal: "center",
                    vertical: "center"
                };

            }

        }

        /* ========================================================
           ROOM DETAILS SHEET
        ======================================================== */

        const roomWorksheet =
            XLSX.utils.json_to_sheet(
                roomRows,
                {
                    origin: "A5"
                }
            );

        setupXLSXSheet(
            roomWorksheet,
            {
                title:
                    "ROOM DETAILS",

                subtitle:
                    "Current instructional room status",

                columnWidths: [
                    16,
                    28,
                    16,
                    16,
                    14
                ],

                headerRow: 4,
                dataStartRow: 5,
                columnCount: 5
            }
        );

        const roomRange =
            XLSX.utils.decode_range(
                roomWorksheet["!ref"]
            );

        for (
            let row = 5;
            row <= roomRange.e.r;
            row++
        ) {

            [2, 3, 4].forEach(
                (column) => {

                    const cell =
                        roomWorksheet[
                        XLSX.utils.encode_cell({
                            r: row,
                            c: column
                        })
                        ];

                    if (cell) {

                        cell.alignment = {
                            horizontal: "center",
                            vertical: "center"
                        };

                    }

                }
            );

        }

        const workbook =
            XLSX.utils.book_new();

        XLSX.utils.book_append_sheet(
            workbook,
            summaryWorksheet,
            "Utilization Summary"
        );

        XLSX.utils.book_append_sheet(
            workbook,
            roomWorksheet,
            "Room Details"
        );

        XLSX.writeFile(
            workbook,
            "Room_Utilization_Report.xlsx"
        );

        recordExport(
            "XLSX",
            "Room Utilization"
        );

    };

    const generateSectionSchedulePDF = (
        mode = "download"
    ) => {
        const doc = new jsPDF({
            orientation: "landscape",
            unit: "mm",
            format: "a4"
        });

        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();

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

        const selectedProgramObject =
            programs.find(
                (item) =>
                    String(item.id) ===
                    String(selectedProgram)
            );

        const programText =
            selectedProgram === "ALL"
                ? "All Programs"
                : (
                    selectedProgramObject?.code ||
                    selectedProgramObject?.name ||
                    "Selected Program"
                );

        const scheduleRows = [...filteredSchedules]
            .sort((a, b) => {
                const sectionA =
                    getSectionName(a);

                const sectionB =
                    getSectionName(b);

                if (sectionA !== sectionB) {
                    return sectionA.localeCompare(
                        sectionB
                    );
                }

                const dayA =
                    DAYS.indexOf(a.day);

                const dayB =
                    DAYS.indexOf(b.day);

                if (dayA !== dayB) {
                    return dayA - dayB;
                }

                return (
                    timeToMinutes(a.startTime) -
                    timeToMinutes(b.startTime)
                );
            })
            .map((schedule) => {
                return [
                    getSectionName(schedule),
                    getProgramName(schedule),
                    DAY_LABELS[schedule.day] ||
                    schedule.day ||
                    "—",
                    `${schedule.startTime || "—"} - ${schedule.endTime || "—"
                    }`,
                    getCourseName(schedule),
                    getFacultyName(schedule),
                    getRoomName(schedule)
                ];
            });

        /* ============================================================
           HEADER
        ============================================================ */

        doc.setFillColor(6, 40, 78);
        doc.rect(
            0,
            0,
            pageWidth,
            32,
            "F"
        );

        doc.setTextColor(
            255,
            255,
            255
        );

        doc.setFont(
            "helvetica",
            "bold"
        );

        doc.setFontSize(18);

        doc.text(
            "ScheduLogic",
            15,
            13
        );

        doc.setFont(
            "helvetica",
            "normal"
        );

        doc.setFontSize(10);

        doc.text(
            "STI College Balagtas",
            15,
            20
        );

        doc.text(
            "Section Schedule Report",
            15,
            26
        );

        /* ============================================================
           REPORT INFORMATION
        ============================================================ */

        doc.setTextColor(
            40,
            48,
            60
        );

        doc.setFont(
            "helvetica",
            "bold"
        );

        doc.setFontSize(11);

        doc.text(
            "Section Schedule",
            15,
            43
        );

        doc.setFont(
            "helvetica",
            "normal"
        );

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
            `Program: ${programText}`,
            15,
            62
        );

        doc.setFont(
            "helvetica",
            "bold"
        );

        doc.text(
            `Total Schedule Entries: ${scheduleRows.length}`,
            pageWidth - 15,
            50,
            {
                align: "right"
            }
        );

        /* ============================================================
           EMPTY STATE
        ============================================================ */

        if (scheduleRows.length === 0) {

            doc.setFont(
                "helvetica",
                "normal"
            );

            doc.setFontSize(11);

            doc.setTextColor(
                100,
                100,
                100
            );

            doc.text(
                "No section schedule data is available for the selected filters.",
                15,
                75
            );

            doc.save(
                "Section_Schedule_Report.pdf"
            );

            return;
        }

        /* ============================================================
           TABLE
        ============================================================ */

        autoTable(
            doc,
            {
                startY: 70,

                head: [
                    [
                        "Section",
                        "Program",
                        "Day",
                        "Time",
                        "Course",
                        "Faculty",
                        "Room"
                    ]
                ],

                body:
                    scheduleRows,

                theme:
                    "grid",

                styles: {
                    font:
                        "helvetica",

                    fontSize:
                        7.5,

                    cellPadding:
                        3,

                    textColor:
                        [
                            45,
                            55,
                            70
                        ],

                    lineColor:
                        [
                            215,
                            220,
                            226
                        ],

                    lineWidth:
                        0.2,

                    valign:
                        "middle"
                },

                headStyles: {
                    fillColor:
                        [
                            6,
                            40,
                            78
                        ],

                    textColor:
                        [
                            255,
                            255,
                            255
                        ],

                    fontStyle:
                        "bold",

                    halign:
                        "center"
                },

                columnStyles: {
                    0: {
                        cellWidth: 32
                    },

                    1: {
                        cellWidth: 32
                    },

                    2: {
                        cellWidth: 25
                    },

                    3: {
                        cellWidth: 38
                    },

                    4: {
                        cellWidth: 58
                    },

                    5: {
                        cellWidth: 55
                    },

                    6: {
                        cellWidth: 30
                    }
                },

                alternateRowStyles: {
                    fillColor:
                        [
                            247,
                            249,
                            251
                        ]
                },

                margin: {
                    top: 70,
                    left: 15,
                    right: 15,
                    bottom: 15
                }
            }
        );

        /* ============================================================
           FOOTER / PAGE NUMBERS
        ============================================================ */

        const totalPages =
            doc.internal.getNumberOfPages();

        for (
            let page = 1;
            page <= totalPages;
            page++
        ) {

            doc.setPage(page);

            doc.setFont(
                "helvetica",
                "normal"
            );

            doc.setFontSize(8);

            doc.setTextColor(
                140,
                145,
                155
            );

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

        if (mode === "preview") {

            openPDFPreview(
                doc,
                "Section_Schedule_Report.pdf"
            );

        } else {

            doc.save(
                "Section_Schedule_Report.pdf"
            );

        }

        recordExport(
            "PDF",
            "Section Schedule"
        );
    };

    const generateSectionScheduleXLSX = () => {

        const scheduleRows =
            [...filteredSchedules]
                .sort(
                    (a, b) => {

                        const sectionA =
                            getSectionName(a);

                        const sectionB =
                            getSectionName(b);

                        if (
                            sectionA !==
                            sectionB
                        ) {

                            return sectionA.localeCompare(
                                sectionB
                            );

                        }

                        const dayA =
                            DAYS.indexOf(
                                a.day
                            );

                        const dayB =
                            DAYS.indexOf(
                                b.day
                            );

                        if (
                            dayA !==
                            dayB
                        ) {

                            return (
                                dayA -
                                dayB
                            );

                        }

                        return (
                            timeToMinutes(
                                a.startTime
                            ) -
                            timeToMinutes(
                                b.startTime
                            )
                        );

                    }
                )
                .map(
                    (schedule) => ({
                        Section:
                            getSectionName(
                                schedule
                            ),

                        Program:
                            getProgramName(
                                schedule
                            ),

                        Day:
                            DAY_LABELS[
                            schedule.day
                            ] ||
                            schedule.day ||
                            "—",

                        Time:
                            `${schedule.startTime ||
                            "—"
                            } - ${schedule.endTime ||
                            "—"
                            }`,

                        Course:
                            getCourseName(
                                schedule
                            ),

                        Faculty:
                            getFacultyName(
                                schedule
                            ),

                        Room:
                            getRoomName(
                                schedule
                            )
                    })
                );

        const worksheet =
            XLSX.utils.json_to_sheet(
                scheduleRows,
                {
                    origin: "A5"
                }
            );

        setupXLSXSheet(
            worksheet,
            {
                title:
                    "SECTION SCHEDULE REPORT",

                subtitle:
                    "Global schedule view of all student sections",

                columnWidths: [
                    20,
                    22,
                    15,
                    24,
                    30,
                    28,
                    18
                ],

                headerRow: 4,
                dataStartRow: 5,
                columnCount: 7
            }
        );

        const range =
            XLSX.utils.decode_range(
                worksheet["!ref"]
            );

        for (
            let row = 5;
            row <= range.e.r;
            row++
        ) {

            [0, 1, 2, 3, 6].forEach(
                (column) => {

                    const cell =
                        worksheet[
                        XLSX.utils.encode_cell({
                            r: row,
                            c: column
                        })
                        ];

                    if (cell) {

                        cell.alignment = {
                            vertical: "center",
                            horizontal:
                                column === 2 ||
                                    column === 3 ||
                                    column === 6
                                    ? "center"
                                    : "left",
                            wrapText: true
                        };

                    }

                }
            );

        }

        worksheet["!rows"] =
            Array.from(
                {
                    length:
                        range.e.r + 1
                },
                (_, index) => {

                    if (index < 4) {
                        return {
                            hpt: 20
                        };
                    }

                    return {
                        hpt: 30
                    };

                }
            );

        const workbook =
            XLSX.utils.book_new();

        XLSX.utils.book_append_sheet(
            workbook,
            worksheet,
            "Section Schedule"
        );

        XLSX.writeFile(
            workbook,
            "Section_Schedule_Report.xlsx"
        );

        recordExport(
            "XLSX",
            "Section Schedule"
        );

    };

    const generateScheduleDashboardPDF = (
        mode = "download"
    ) => {
        const doc = new jsPDF({
            orientation: "portrait",
            unit: "mm",
            format: "a4"
        });

        const pageWidth =
            doc.internal.pageSize.getWidth();

        const pageHeight =
            doc.internal.pageSize.getHeight();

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

        const selectedProgramObject =
            programs.find(
                (item) =>
                    String(item.id) ===
                    String(selectedProgram)
            );

        const programText =
            selectedProgram === "ALL"
                ? "All Programs"
                : (
                    selectedProgramObject?.code ||
                    selectedProgramObject?.name ||
                    "Selected Program"
                );

        /* ============================================================
           HEADER
        ============================================================ */

        doc.setFillColor(6, 40, 78);

        doc.rect(
            0,
            0,
            pageWidth,
            32,
            "F"
        );

        doc.setTextColor(
            255,
            255,
            255
        );

        doc.setFont(
            "helvetica",
            "bold"
        );

        doc.setFontSize(18);

        doc.text(
            "ScheduLogic",
            15,
            13
        );

        doc.setFont(
            "helvetica",
            "normal"
        );

        doc.setFontSize(10);

        doc.text(
            "STI College Balagtas",
            15,
            20
        );

        doc.text(
            "Schedule Dashboard Report",
            15,
            26
        );

        /* ============================================================
           REPORT INFORMATION
        ============================================================ */

        doc.setTextColor(
            40,
            48,
            60
        );

        doc.setFont(
            "helvetica",
            "bold"
        );

        doc.setFontSize(11);

        doc.text(
            "Schedule Dashboard",
            15,
            43
        );

        doc.setFont(
            "helvetica",
            "normal"
        );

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
            `Program: ${programText}`,
            15,
            62
        );

        /* ============================================================
           SUMMARY
        ============================================================ */

        const summaryRows = [
            [
                "Total Schedule Entries",
                String(totalSchedules)
            ],
            [
                "Active Sections",
                String(activeSections)
            ],
            [
                "Assigned Faculty",
                String(assignedFaculty)
            ],
            [
                "Rooms Used",
                String(roomsUsed)
            ],
            [
                "Total Scheduled Hours",
                `${formatHours(totalScheduledHours)} hrs`
            ]
        ];

        autoTable(
            doc,
            {
                startY: 70,

                head: [
                    [
                        "Scheduling Metric",
                        "Value"
                    ]
                ],

                body:
                    summaryRows,

                theme:
                    "grid",

                styles: {
                    font:
                        "helvetica",

                    fontSize:
                        9,

                    cellPadding:
                        4,

                    textColor:
                        [
                            45,
                            55,
                            70
                        ],

                    lineColor:
                        [
                            215,
                            220,
                            226
                        ],

                    lineWidth:
                        0.2
                },

                headStyles: {
                    fillColor:
                        [
                            6,
                            40,
                            78
                        ],

                    textColor:
                        [
                            255,
                            255,
                            255
                        ],

                    fontStyle:
                        "bold",

                    halign:
                        "center"
                },

                columnStyles: {
                    0: {
                        cellWidth: 105
                    },

                    1: {
                        cellWidth: 55,
                        halign: "center"
                    }
                },

                alternateRowStyles: {
                    fillColor:
                        [
                            247,
                            249,
                            251
                        ]
                },

                margin: {
                    left: 15,
                    right: 15
                }
            }
        );

        /* ============================================================
           DAY DISTRIBUTION
        ============================================================ */

        const dayRows = DAYS.map(
            (day) => {

                const item =
                    dayDistribution.find(
                        (entry) =>
                            entry.day === day
                    );

                return [
                    DAY_LABELS[day],
                    String(item?.count || 0)
                ];
            }
        );

        const daySectionY =
            (doc.lastAutoTable?.finalY || 70) + 12;

        doc.setFont(
            "helvetica",
            "bold"
        );

        doc.setFontSize(10);

        doc.setTextColor(
            40,
            48,
            60
        );

        doc.text(
            "Schedule Distribution by Day",
            15,
            daySectionY
        );

        autoTable(
            doc,
            {
                startY:
                    daySectionY + 7,

                head: [
                    [
                        "Day",
                        "Schedule Entries"
                    ]
                ],

                body:
                    dayRows,

                theme:
                    "grid",

                styles: {
                    font:
                        "helvetica",

                    fontSize:
                        8.5,

                    cellPadding:
                        3.5,

                    textColor:
                        [
                            45,
                            55,
                            70
                        ],

                    lineColor:
                        [
                            215,
                            220,
                            226
                        ],

                    lineWidth:
                        0.2
                },

                headStyles: {
                    fillColor:
                        [
                            6,
                            40,
                            78
                        ],

                    textColor:
                        [
                            255,
                            255,
                            255
                        ],

                    fontStyle:
                        "bold",

                    halign:
                        "center"
                },

                columnStyles: {
                    0: {
                        cellWidth: 105
                    },

                    1: {
                        cellWidth: 55,
                        halign: "center"
                    }
                },

                alternateRowStyles: {
                    fillColor:
                        [
                            247,
                            249,
                            251
                        ]
                },

                margin: {
                    left: 15,
                    right: 15
                }
            }
        );

        /* ============================================================
           PROGRAM DISTRIBUTION
        ============================================================ */

        const programRows =
            programSummary.map(
                (program) => [
                    program.name || "Unknown",
                    String(program.schedules),
                    String(program.sections),
                    `${formatHours(program.hours)} hrs`
                ]
            );

        const programSectionY =
            (doc.lastAutoTable?.finalY || daySectionY + 50) + 12;

        doc.setFont(
            "helvetica",
            "bold"
        );

        doc.setFontSize(10);

        doc.setTextColor(
            40,
            48,
            60
        );

        doc.text(
            "Schedule Distribution by Program",
            15,
            programSectionY
        );

        if (programRows.length > 0) {

            autoTable(
                doc,
                {
                    startY:
                        programSectionY + 7,

                    head: [
                        [
                            "Program",
                            "Schedules",
                            "Sections",
                            "Hours"
                        ]
                    ],

                    body:
                        programRows,

                    theme:
                        "grid",

                    styles: {
                        font:
                            "helvetica",

                        fontSize:
                            8,

                        cellPadding:
                            3,

                        textColor:
                            [
                                45,
                                55,
                                70
                            ],

                        lineColor:
                            [
                                215,
                                220,
                                226
                            ],

                        lineWidth:
                            0.2
                    },

                    headStyles: {
                        fillColor:
                            [
                                6,
                                40,
                                78
                            ],

                        textColor:
                            [
                                255,
                                255,
                                255
                            ],

                        fontStyle:
                            "bold",

                        halign:
                            "center"
                    },

                    columnStyles: {
                        0: {
                            cellWidth: 70
                        },

                        1: {
                            cellWidth: 30,
                            halign: "center"
                        },

                        2: {
                            cellWidth: 30,
                            halign: "center"
                        },

                        3: {
                            cellWidth: 30,
                            halign: "center"
                        }
                    },

                    alternateRowStyles: {
                        fillColor:
                            [
                                247,
                                249,
                                251
                            ]
                    },

                    margin: {
                        left: 15,
                        right: 15,
                        bottom: 15
                    }
                }
            );
        } else {

            doc.setFont(
                "helvetica",
                "normal"
            );

            doc.setFontSize(9);

            doc.setTextColor(
                100,
                100,
                100
            );

            doc.text(
                "No program distribution data is available.",
                15,
                programSectionY + 8
            );
        }

        /* ============================================================
           FOOTER / PAGE NUMBERS
        ============================================================ */

        const totalPages =
            doc.internal.getNumberOfPages();

        for (
            let page = 1;
            page <= totalPages;
            page++
        ) {

            doc.setPage(page);

            doc.setFont(
                "helvetica",
                "normal"
            );

            doc.setFontSize(8);

            doc.setTextColor(
                140,
                145,
                155
            );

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

        if (mode === "preview") {

            openPDFPreview(
                doc,
                "Schedule_Dashboard_Report.pdf"
            );

        } else {

            doc.save(
                "Schedule_Dashboard_Report.pdf"
            );

        }

        recordExport(
            "PDF",
            "Schedule Dashboard"
        );
    };

    const generateScheduleDashboardXLSX = () => {

        const summaryRows = [
            {
                "Scheduling Metric":
                    "Total Schedule Entries",

                Value:
                    totalSchedules
            },

            {
                "Scheduling Metric":
                    "Active Sections",

                Value:
                    activeSections
            },

            {
                "Scheduling Metric":
                    "Assigned Faculty",

                Value:
                    assignedFaculty
            },

            {
                "Scheduling Metric":
                    "Rooms Used",

                Value:
                    roomsUsed
            },

            {
                "Scheduling Metric":
                    "Total Scheduled Hours",

                Value:
                    Number(
                        totalScheduledHours || 0
                    )
            }
        ];

        const dayRows =
            DAYS.map(
                (day) => {

                    const item =
                        dayDistribution.find(
                            (entry) =>
                                entry.day ===
                                day
                        );

                    return {
                        Day:
                            DAY_LABELS[day],

                        "Schedule Entries":
                            item?.count ||
                            0
                    };

                }
            );

        const programRows =
            programSummary.map(
                (program) => ({
                    Program:
                        program.name ||
                        "Unknown",

                    Schedules:
                        program.schedules,

                    Sections:
                        program.sections,

                    Hours:
                        Number(
                            program.hours || 0
                        )
                })
            );

        /* ========================================================
           SUMMARY
        ======================================================== */

        const summaryWorksheet =
            XLSX.utils.json_to_sheet(
                summaryRows,
                {
                    origin: "A5"
                }
            );

        setupXLSXSheet(
            summaryWorksheet,
            {
                title:
                    "SCHEDULE DASHBOARD",

                subtitle:
                    "Summary of scheduling activities and status",

                columnWidths: [
                    32,
                    20
                ],

                headerRow: 4,
                dataStartRow: 5,
                columnCount: 2,
                autoFilter: false
            }
        );

        const summaryRange =
            XLSX.utils.decode_range(
                summaryWorksheet["!ref"]
            );

        for (
            let row = 5;
            row <= summaryRange.e.r;
            row++
        ) {

            const cell =
                summaryWorksheet[
                XLSX.utils.encode_cell({
                    r: row,
                    c: 1
                })
                ];

            if (cell) {

                cell.alignment = {
                    horizontal: "center",
                    vertical: "center"
                };

            }

        }

        const hoursCell =
            summaryWorksheet["B9"];

        if (hoursCell) {

            hoursCell.z =
                '0.0" hrs"';

        }

        /* ========================================================
           BY DAY
        ======================================================== */

        const dayWorksheet =
            XLSX.utils.json_to_sheet(
                dayRows,
                {
                    origin: "A5"
                }
            );

        setupXLSXSheet(
            dayWorksheet,
            {
                title:
                    "SCHEDULE DISTRIBUTION BY DAY",

                subtitle:
                    "Number of schedule entries assigned to each day",

                columnWidths: [
                    24,
                    22
                ],

                headerRow: 4,
                dataStartRow: 5,
                columnCount: 2
            }
        );

        const dayRange =
            XLSX.utils.decode_range(
                dayWorksheet["!ref"]
            );

        for (
            let row = 5;
            row <= dayRange.e.r;
            row++
        ) {

            const cell =
                dayWorksheet[
                XLSX.utils.encode_cell({
                    r: row,
                    c: 1
                })
                ];

            if (cell) {

                cell.alignment = {
                    horizontal: "center",
                    vertical: "center"
                };

            }

        }

        /* ========================================================
           BY PROGRAM
        ======================================================== */

        const programWorksheet =
            XLSX.utils.json_to_sheet(
                programRows,
                {
                    origin: "A5"
                }
            );

        setupXLSXSheet(
            programWorksheet,
            {
                title:
                    "SCHEDULE DISTRIBUTION BY PROGRAM",

                subtitle:
                    "Schedule, section, and hour distribution",

                columnWidths: [
                    30,
                    18,
                    18,
                    18
                ],

                headerRow: 4,
                dataStartRow: 5,
                columnCount: 4
            }
        );

        const programRange =
            XLSX.utils.decode_range(
                programWorksheet["!ref"]
            );

        for (
            let row = 5;
            row <= programRange.e.r;
            row++
        ) {

            [1, 2, 3].forEach(
                (column) => {

                    const cell =
                        programWorksheet[
                        XLSX.utils.encode_cell({
                            r: row,
                            c: column
                        })
                        ];

                    if (cell) {

                        cell.alignment = {
                            horizontal: "center",
                            vertical: "center"
                        };

                    }

                }
            );

            const hoursCell =
                programWorksheet[
                XLSX.utils.encode_cell({
                    r: row,
                    c: 3
                })
                ];

            if (hoursCell) {

                hoursCell.z =
                    '0.0" hrs"';

            }

        }

        const workbook =
            XLSX.utils.book_new();

        XLSX.utils.book_append_sheet(
            workbook,
            summaryWorksheet,
            "Summary"
        );

        XLSX.utils.book_append_sheet(
            workbook,
            dayWorksheet,
            "By Day"
        );

        XLSX.utils.book_append_sheet(
            workbook,
            programWorksheet,
            "By Program"
        );

        XLSX.writeFile(
            workbook,
            "Schedule_Dashboard_Report.xlsx"
        );

        recordExport(
            "XLSX",
            "Schedule Dashboard"
        );

    };

    /* ============================================================
       ROOM UTILIZATION
    ============================================================ */

    /* ============================================================
   ROOM UTILIZATION
============================================================ */

    const roomUtilization =
        useMemo(() => {

            /*
             * Only instructional rooms are included
             * in this utilization chart.
             *
             * COMPUTER_LAB + SCIENCE_LAB = Lab
             * LECTURE_ROOM = Lecture
             */

            const instructionalRooms =
                rooms.filter(
                    (room) =>
                        room.classification ===
                        "LECTURE_ROOM" ||
                        room.classification ===
                        "COMPUTER_LAB" ||
                        room.classification ===
                        "SCIENCE_LAB"
                );


            /*
             * Find rooms that are actually assigned
             * to schedules within the current filters.
             */

            const scheduledRoomIds =
                new Set(
                    filteredSchedules
                        .map(
                            (schedule) =>
                                schedule.room?.id
                        )
                        .filter(Boolean)
                );


            let lab = 0;

            let lecture = 0;

            let idle = 0;


            instructionalRooms.forEach(
                (room) => {

                    const isUsed =
                        scheduledRoomIds.has(
                            room.id
                        );


                    if (!isUsed) {

                        idle += 1;

                        return;

                    }


                    if (
                        room.classification ===
                        "COMPUTER_LAB" ||
                        room.classification ===
                        "SCIENCE_LAB"
                    ) {

                        lab += 1;

                        return;

                    }


                    if (
                        room.classification ===
                        "LECTURE_ROOM"
                    ) {

                        lecture += 1;

                    }

                }
            );


            const total =
                lab +
                lecture +
                idle;


            if (total === 0) {

                return [
                    {
                        key: "LAB",
                        label: "Lab",
                        value: 0
                    },
                    {
                        key: "LECTURE",
                        label: "Lecture",
                        value: 0
                    },
                    {
                        key: "IDLE",
                        label: "Idle",
                        value: 0
                    }
                ];

            }


            return [
                {
                    key: "LAB",
                    label: "Lab",
                    value:
                        (lab / total) * 100
                },
                {
                    key: "LECTURE",
                    label: "Lecture",
                    value:
                        (lecture / total) * 100
                },
                {
                    key: "IDLE",
                    label: "Idle",
                    value:
                        (idle / total) * 100
                }
            ];

        }, [
            rooms,
            filteredSchedules
        ]);

    const instructionalRoomCount =
        useMemo(() => {

            return rooms.filter(
                (room) =>
                    room.classification ===
                    "LECTURE_ROOM" ||
                    room.classification ===
                    "COMPUTER_LAB" ||
                    room.classification ===
                    "SCIENCE_LAB"
            ).length;

        }, [rooms]);

    const roomUtilizationTotal =
        useMemo(() => {

            return roomUtilization.reduce(
                (
                    total,
                    item
                ) =>
                    total +
                    item.value,
                0
            );

        }, [roomUtilization]);

    const formatPercentage =
        (value) => {

            if (!value) {
                return "0%";
            }

            return `${Math.round(value)}%`;

        };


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
       FILTER SUMMARY TEXT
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
                selectedProgram !==
                "ALL"
            ) {

                const program =
                    programs.find(
                        (item) =>
                            String(
                                item.id
                            ) ===
                            String(
                                selectedProgram
                            )
                    );

                if (program) {

                    parts.push(
                        program.code ||
                        program.name
                    );

                }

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
            selectedSemester,
            selectedProgram,
            programs
        ]);


    /* ============================================================
       EXPORT
    ============================================================ */

    const escapeCsv =
        (value) => {

            const text =
                String(
                    value ??
                    ""
                );

            if (
                text.includes(",") ||
                text.includes('"') ||
                text.includes("\n")
            ) {

                return `"${text.replace(
                    /"/g,
                    '""'
                )}"`;

            }

            return text;

        };


    const handleExport =
        () => {

            if (
                filteredSchedules.length === 0
            ) {

                return;

            }


            const headers = [
                "Course",
                "Section",
                "Program",
                "Faculty",
                "Room",
                "Day",
                "Start Time",
                "End Time",
                "Hours",
                "Semester"
            ];


            const rows =
                filteredSchedules.map(
                    (schedule) => [

                        getCourseName(
                            schedule
                        ),

                        getSectionName(
                            schedule
                        ),

                        getProgramName(
                            schedule
                        ),

                        getFacultyName(
                            schedule
                        ),

                        getRoomName(
                            schedule
                        ),

                        DAY_LABELS[
                        schedule.day
                        ] ||
                        schedule.day ||
                        "",

                        schedule.startTime ||
                        "",

                        schedule.endTime ||
                        "",

                        formatHours(
                            getScheduleHours(
                                schedule
                            )
                        ),

                        SEMESTER_LABELS[
                        schedule.semester
                        ] ||
                        schedule.semester ||
                        ""

                    ]
                );


            const csv = [
                headers,
                ...rows
            ]
                .map(
                    (row) =>
                        row
                            .map(
                                escapeCsv
                            )
                            .join(",")
                )
                .join("\n");


            const blob =
                new Blob(
                    [csv],
                    {
                        type:
                            "text/csv;charset=utf-8;"
                    }
                );


            const url =
                URL.createObjectURL(
                    blob
                );


            const link =
                document.createElement(
                    "a"
                );

            link.href = url;

            link.download =
                "schedulogic-report.csv";

            document.body.appendChild(
                link
            );

            link.click();

            document.body.removeChild(
                link
            );

            URL.revokeObjectURL(
                url
            );

        };



    /* ============================================================
       ADMIN REPORTS PDF
    ============================================================ */

    const generateAdminReportsPDF = () => {

        if (filteredSchedules.length === 0) {
            return;
        }

        const doc = new jsPDF({
            orientation: "landscape",
            unit: "mm",
            format: "a4"
        });

        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();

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

        const selectedProgramObject = programs.find(
            (item) =>
                String(item.id) === String(selectedProgram)
        );

        const programText =
            selectedProgram === "ALL"
                ? "All Programs"
                : (
                    selectedProgramObject?.code ||
                    selectedProgramObject?.name ||
                    "Selected Program"
                );

        const totalSchedules = filteredSchedules.length;
        const activeSections = sectionSummary.length;
        const assignedFaculty = facultyLoad.length;

        const roomsUsed = new Set(
            filteredSchedules
                .map((schedule) => schedule.room?.id)
                .filter(Boolean)
        ).size;

        const courseCount = new Set(
            filteredSchedules
                .map((schedule) => schedule.course?.id)
                .filter(Boolean)
        ).size;

        /* ========================================================
           HEADER
        ======================================================== */

        doc.setFillColor(6, 40, 78);
        doc.rect(0, 0, pageWidth, 32, "F");

        doc.setTextColor(255, 255, 255);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(18);

        doc.text("ScheduLogic", 15, 13);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);

        doc.text("STI College Balagtas", 15, 20);
        doc.text("Admin Reports", 15, 26);

        /* ========================================================
           REPORT INFORMATION
        ======================================================== */

        doc.setTextColor(40, 48, 60);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);

        doc.text("Institutional Scheduling Overview", 15, 43);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);

        doc.text(`Academic Year: ${academicYearText}`, 15, 50);
        doc.text(`Semester: ${semesterText}`, 15, 56);
        doc.text(`Program: ${programText}`, 15, 62);

        doc.setFont("helvetica", "bold");

        doc.text(
            `Total Schedule Entries: ${totalSchedules}`,
            pageWidth - 15,
            50,
            { align: "right" }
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

            if (currentY > 175) {
                doc.addPage();
                currentY = 20;
            }

            doc.setFont("helvetica", "bold");
            doc.setFontSize(11);
            doc.setTextColor(40, 48, 60);

            doc.text(title, 15, currentY);

            autoTable(doc, {
                startY: currentY + 5,

                head: [headers],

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
            });

            return doc.lastAutoTable.finalY + 10;
        };

        /* ========================================================
           SUMMARY STATISTICS
        ======================================================== */

        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);
        doc.setTextColor(40, 48, 60);

        doc.text("Summary Statistics", 15, 73);

        autoTable(doc, {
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
                `${Number(totalScheduledHours).toFixed(1)} hrs`,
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
        });

        /* ========================================================
           DAY DISTRIBUTION
        ======================================================== */

        let nextY = doc.lastAutoTable.finalY + 12;

        nextY = addReportTable(
            "Schedule Distribution",
            ["Day", "Schedule Entries"],
            dayDistribution.map((item) => [
                DAY_LABELS[item.day] || item.day,
                item.count
            ]),
            nextY
        );

        /* ========================================================
           PROGRAM SUMMARY
        ======================================================== */

        nextY = addReportTable(
            "Program Schedule Summary",
            ["Program", "Sections", "Schedules", "Hours"],
            programSummary.map((item) => [
                item.name,
                item.sections,
                item.schedules,
                `${Number(item.hours).toFixed(1)} hrs`
            ]),
            nextY
        );

        /* ========================================================
           FACULTY LOAD
        ======================================================== */

        nextY = addReportTable(
            "Faculty Load Report",
            ["Faculty", "Program", "Schedule Entries", "Total Hours"],
            facultyLoad.map((member) => [
                member.name,
                member.programs,
                member.schedules,
                `${Number(member.hours).toFixed(1)} hrs`
            ]),
            nextY
        );

        /* ========================================================
           ROOM UTILIZATION
        ======================================================== */

        const roomMap = new Map();

        filteredSchedules.forEach((schedule) => {
            if (!schedule.room?.id) return;

            const roomId = schedule.room.id;

            if (!roomMap.has(roomId)) {
                roomMap.set(roomId, {
                    name: getRoomName(schedule),
                    schedules: 0,
                    hours: 0
                });
            }

            const room = roomMap.get(roomId);

            room.schedules += 1;
            room.hours += getScheduleHours(schedule);
        });

        nextY = addReportTable(
            "Room Utilization",
            ["Room", "Schedules", "Hours"],
            Array.from(roomMap.values()).map((room) => [
                room.name,
                room.schedules,
                `${Number(room.hours).toFixed(1)} hrs`
            ]),
            nextY
        );

        /* ========================================================
           SECTION SUMMARY
        ======================================================== */

        nextY = addReportTable(
            "Section Schedule Summary",
            ["Section", "Program", "Schedules", "Hours"],
            sectionSummary.map((section) => [
                section.name,
                section.program,
                section.schedules,
                `${Number(section.hours).toFixed(1)} hrs`
            ]),
            nextY
        );

        /* ========================================================
           DETAILED SCHEDULE ENTRIES
        ======================================================== */

        const scheduleRows = [...filteredSchedules]
            .sort((a, b) => {

                const sectionCompare =
                    getSectionName(a).localeCompare(
                        getSectionName(b)
                    );

                if (sectionCompare !== 0) {
                    return sectionCompare;
                }

                const dayCompare =
                    DAYS.indexOf(a.day) - DAYS.indexOf(b.day);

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
                DAY_LABELS[schedule.day] || schedule.day || "—",
                `${schedule.startTime || "—"} - ${schedule.endTime || "—"}`,
                getFacultyName(schedule),
                getRoomName(schedule),
                `${Number(getScheduleHours(schedule)).toFixed(1)} hrs`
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

        const totalPages = doc.internal.getNumberOfPages();

        for (let page = 1; page <= totalPages; page++) {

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
                { align: "center" }
            );

            doc.text(
                new Date().toLocaleString(),
                pageWidth - 15,
                pageHeight - 8,
                { align: "right" }
            );
        }

        return doc;
    };


    /* ============================================================
       PRINT PDF
    ============================================================ */

    const handlePrint = () => {

        const doc = generateAdminReportsPDF();

        if (doc) {
            openPDFPreview(
                doc,
                "Admin_Reports.pdf"
            );
        }
    };



    /* ============================================================
       RENDER
    ============================================================ */

    return (

        <div className="reports-page">


            {/* ====================================================
                HEADER
            ==================================================== */}

            <div className="reports-header">

                <div>

                    <div className="reports-title-row">

                        <BarChart3
                            size={28}
                        />

                        <h1>
                            Reports
                        </h1>

                    </div>


                    <p className="reports-subtitle">

                        Scheduling reports and system
                        summaries.

                    </p>

                </div>


                <div className="reports-header-actions">

                    <button
                        type="button"
                        className="reports-print-button"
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
                        className="reports-export-button"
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

                <div className="reports-error">

                    {error}

                </div>

            )}


            {/* ====================================================
                FILTERS
            ==================================================== */}

            <div className="reports-filter-card">


                {/* ACADEMIC YEAR */}

                <label className="reports-filter">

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


                {/* PROGRAM */}

                <label className="reports-filter">

                    <span>
                        Program
                    </span>

                    <select
                        value={
                            selectedProgram
                        }
                        onChange={
                            (event) =>
                                setSelectedProgram(
                                    event.target.value
                                )
                        }
                    >

                        <option value="ALL">
                            All Programs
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


                {/* SEMESTER */}

                <label className="reports-filter">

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
                                    key={
                                        semester
                                    }
                                    value={
                                        semester
                                    }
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


                <div className="reports-filter-summary">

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

                <div className="reports-loading">

                    <div className="reports-spinner" />

                    Loading reports...

                </div>

            ) : (

                <>

                    {/* ==================================================
                        SUMMARY CARDS
                    ================================================== */}

                    <div className="reports-stat-grid">


                        {/* TOTAL SCHEDULES */}

                        <div className="reports-stat-card">

                            <div className="reports-stat-icon">

                                <CalendarDays
                                    size={20}
                                />

                            </div>


                            <div>

                                <span className="reports-stat-label">

                                    Total Schedules

                                </span>


                                <strong className="reports-stat-value">

                                    {totalSchedules}

                                </strong>

                            </div>

                        </div>


                        {/* ACTIVE SECTIONS */}

                        <div className="reports-stat-card">

                            <div className="reports-stat-icon">

                                <School
                                    size={20}
                                />

                            </div>


                            <div>

                                <span className="reports-stat-label">

                                    Active Sections

                                </span>


                                <strong className="reports-stat-value">

                                    {activeSections}

                                </strong>

                            </div>

                        </div>


                        {/* FACULTY */}

                        <div className="reports-stat-card">

                            <div className="reports-stat-icon">

                                <Users
                                    size={20}
                                />

                            </div>


                            <div>

                                <span className="reports-stat-label">

                                    Assigned Faculty

                                </span>


                                <strong className="reports-stat-value">

                                    {assignedFaculty}

                                </strong>

                            </div>

                        </div>


                        {/* ROOMS */}

                        <div className="reports-stat-card">

                            <div className="reports-stat-icon">

                                <DoorOpen
                                    size={20}
                                />

                            </div>


                            <div>

                                <span className="reports-stat-label">

                                    Rooms Used

                                </span>


                                <strong className="reports-stat-value">

                                    {roomsUsed}

                                </strong>

                            </div>

                        </div>

                    </div>


                    {/* ==================================================
                        SECONDARY SUMMARY
                    ================================================== */}

                    <div className="reports-secondary-summary">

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
                                Programs
                            </span>

                            <strong>
                                {programSummary.length}
                            </strong>

                        </div>


                        <div>

                            <span>
                                Courses
                            </span>

                            <strong>
                                {
                                    new Set(
                                        filteredSchedules.map(
                                            (schedule) =>
                                                schedule.course?.id
                                        ).filter(Boolean)
                                    ).size
                                }
                            </strong>

                        </div>

                    </div>


                    {/* ==================================================
                        REPORT GRID
                    ================================================== */}

                    <div className="reports-main-grid">


                        {/* ==================================================
                            SCHEDULE DISTRIBUTION
                        ================================================== */}

                        <section className="report-panel">

                            <div className="report-panel-header">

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


                            <div className="day-distribution">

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
                                                className="day-bar-row"
                                            >

                                                <span className="day-bar-label">

                                                    {
                                                        DAY_LABELS[
                                                        item.day
                                                        ]
                                                    }

                                                </span>


                                                <div className="day-bar-track">

                                                    <div
                                                        className="day-bar-fill"
                                                        style={{
                                                            width:
                                                                `${percentage}%`
                                                        }}
                                                    />

                                                </div>


                                                <strong className="day-bar-value">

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


                        {/* ==================================================
                            PROGRAM SUMMARY
                        ================================================== */}

                        <section className="report-panel">

                            <div className="report-panel-header">

                                <div>

                                    <h2>
                                        Program Schedule Summary
                                    </h2>

                                    <p>
                                        Schedule distribution by
                                        academic program.
                                    </p>

                                </div>


                                <BookOpen
                                    size={19}
                                />

                            </div>


                            {programSummary.length === 0 ? (

                                <div className="report-no-data">

                                    No program data available.

                                </div>

                            ) : (

                                <div className="report-table-wrapper">

                                    <table className="report-table">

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

                                                        <td className="report-primary-cell">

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

                    <section className="report-panel report-full-panel">

                        <div className="report-panel-header">

                            <div>

                                <h2>
                                    Faculty Load Report
                                </h2>

                                <p>
                                    Scheduled teaching assignments
                                    and total scheduled hours.
                                </p>

                            </div>


                            <Users
                                size={19}
                            />

                        </div>


                        {facultyLoad.length === 0 ? (

                            <div className="report-no-data">

                                No faculty schedule data
                                available.

                            </div>

                        ) : (

                            <div className="report-table-wrapper">

                                <table className="report-table">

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
                                            (faculty) => (

                                                <tr
                                                    key={
                                                        faculty.id
                                                    }
                                                >

                                                    <td className="report-primary-cell">

                                                        {
                                                            faculty.name
                                                        }

                                                    </td>

                                                    <td>
                                                        {
                                                            faculty.programs
                                                        }
                                                    </td>

                                                    <td>
                                                        {
                                                            faculty.schedules
                                                        }
                                                    </td>

                                                    <td>
                                                        {
                                                            formatHours(
                                                                faculty.hours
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
                        ROOM UTILIZATION
                    ================================================== */}

                    <div className="reports-main-grid">


                        {/* ==================================================
                            ROOM UTILIZATION
                        ================================================== */}

                        <section className="report-panel room-utilization-panel">

                            <div className="report-panel-header">

                                <div>

                                    <h2>
                                        Room Utilization
                                    </h2>

                                    <p>
                                        Utilization of instructional rooms
                                        based on current schedules.
                                    </p>

                                </div>


                                <DoorOpen
                                    size={19}
                                />

                            </div>


                            {roomUtilizationTotal === 0 ? (

                                <div className="report-no-data">

                                    No instructional room data
                                    available.

                                </div>

                            ) : (

                                <div className="room-utilization-content">


                                    {/* DONUT CHART */}

                                    <div
                                        className="room-utilization-chart"
                                        style={{
                                            "--lab":
                                                `${roomUtilization[0].value}%`,
                                            "--lecture":
                                                `${roomUtilization[1].value}%`,
                                            "--idle":
                                                `${roomUtilization[2].value}%`
                                        }}
                                    >

                                        <div className="room-utilization-hole">

                                            <strong>
                                                {instructionalRoomCount}
                                            </strong>

                                            <span>
                                                Rooms
                                            </span>

                                        </div>

                                    </div>


                                    {/* LEGEND */}

                                    <div className="room-utilization-legend">

                                        {roomUtilization.map(
                                            (item) => (

                                                <div
                                                    key={
                                                        item.key
                                                    }
                                                    className="room-utilization-legend-item"
                                                >

                                                    <span
                                                        className={
                                                            `room-utilization-dot ` +
                                                            `room-utilization-dot-${item.key.toLowerCase()}`
                                                        }
                                                    />


                                                    <span className="room-utilization-label">

                                                        {
                                                            item.label
                                                        }

                                                    </span>


                                                    <strong>

                                                        {
                                                            formatPercentage(
                                                                item.value
                                                            )
                                                        }

                                                    </strong>

                                                </div>

                                            )
                                        )}

                                    </div>

                                </div>

                            )}

                        </section>


                        {/* ==================================================
                            SECTION SUMMARY
                        ================================================== */}

                        <section className="report-panel">

                            <div className="report-panel-header">

                                <div>

                                    <h2>
                                        Section Schedule Summary
                                    </h2>

                                    <p>
                                        Schedule entries assigned
                                        to each section.
                                    </p>

                                </div>


                                <School
                                    size={19}
                                />

                            </div>


                            {sectionSummary.length === 0 ? (

                                <div className="report-no-data">

                                    No section schedule data
                                    available.

                                </div>

                            ) : (

                                <div className="report-table-wrapper">

                                    <table className="report-table">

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

                                                        <td className="report-primary-cell">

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

                        {/* ============================================================
    ADDITIONAL REPORTS
============================================================ */}

                        <section className="additional-reports">

                            {/* ========================================================
                                OPERATIONAL SUMMARY REPORTS
                            ======================================================== */}

                            <div className="additional-report-panel">

                                <div className="additional-report-header">

                                    <div className="additional-report-header-title">

                                        <span>
                                            OPERATIONAL SUMMARY REPORTS
                                        </span>

                                    </div>

                                    <BarChart3
                                        size={18}
                                        strokeWidth={2}
                                    />

                                </div>

                                <div className="additional-report-list">

                                    {/* FACULTY LOAD */}

                                    <div className="additional-report-item">

                                        <div className="additional-report-info">

                                            <h3>
                                                Faculty Load
                                            </h3>

                                            <p>
                                                Teaching hours and overload analysis.
                                            </p>

                                        </div>

                                        <div className="additional-report-actions">

                                            <button
                                                type="button"
                                                title="Export PDF"
                                                onClick={
                                                    generateFacultyLoadPDF
                                                }
                                            >
                                                <FileDown
                                                    size={16}
                                                />
                                            </button>

                                            <button
                                                type="button"
                                                title="Export Excel"
                                                onClick={
                                                    generateFacultyLoadXLSX
                                                }
                                            >
                                                <Table2
                                                    size={16}
                                                />
                                            </button>

                                            <button
                                                type="button"
                                                title="Print"
                                                onClick={() =>
                                                    generateFacultyLoadPDF(
                                                        "preview"
                                                    )
                                                }
                                            >
                                                <Printer
                                                    size={16}
                                                />
                                            </button>

                                        </div>

                                    </div>


                                    {/* ROOM UTILIZATION */}

                                    <div className="additional-report-item">

                                        <div className="additional-report-info">

                                            <h3>
                                                Room Utilization
                                            </h3>

                                            <p>
                                                Hourly density by physical assets.
                                            </p>

                                        </div>

                                        <div className="additional-report-actions">

                                            <button
                                                type="button"
                                                title="Export PDF"
                                                onClick={
                                                    generateRoomUtilizationPDF
                                                }
                                            >
                                                <FileDown
                                                    size={16}
                                                />
                                            </button>

                                            <button
                                                type="button"
                                                title="Export Excel"
                                                onClick={
                                                    generateRoomUtilizationXLSX
                                                }
                                            >
                                                <Table2
                                                    size={16}
                                                />
                                            </button>

                                            <button
                                                type="button"
                                                title="Print"
                                                onClick={() =>
                                                    generateRoomUtilizationPDF(
                                                        "preview"
                                                    )
                                                }
                                            >
                                                <Printer
                                                    size={16}
                                                />
                                            </button>

                                        </div>

                                    </div>

                                </div>

                            </div>


                            {/* ========================================================
        INSTITUTIONAL MASTER SCHEDULES
    ======================================================== */}

                            <div className="additional-report-panel">

                                <div className="additional-report-header">

                                    <div className="additional-report-header-title">

                                        <span>
                                            INSTITUTIONAL MASTER SCHEDULES
                                        </span>

                                    </div>

                                    <CalendarRange
                                        size={18}
                                        strokeWidth={2}
                                    />

                                </div>

                                <div className="additional-report-list">

                                    {/* SECTION SCHEDULE */}

                                    <div className="additional-report-item">

                                        <div className="additional-report-info">

                                            <h3>
                                                Section Schedule
                                            </h3>

                                            <p>
                                                Global view of all student sections.
                                            </p>

                                        </div>

                                        <div className="additional-report-actions">

                                            <button
                                                type="button"
                                                title="Export PDF"
                                                onClick={generateSectionSchedulePDF}
                                            >
                                                <FileDown size={16} />
                                            </button>

                                            <button
                                                type="button"
                                                title="Export Excel"
                                                onClick={
                                                    generateSectionScheduleXLSX
                                                }
                                            >
                                                <Table2
                                                    size={16}
                                                />
                                            </button>

                                            <button
                                                type="button"
                                                title="Print"
                                                onClick={() =>
                                                    generateSectionSchedulePDF(
                                                        "preview"
                                                    )
                                                }
                                            >
                                                <Printer
                                                    size={16}
                                                />
                                            </button>

                                        </div>

                                    </div>


                                    {/* SCHEDULE DASHBOARD */}

                                    <div className="additional-report-item">

                                        <div className="additional-report-info">

                                            <h3>
                                                Schedule Dashboard
                                            </h3>

                                            <p>
                                                Summary of scheduling activities and status.
                                            </p>

                                        </div>

                                        <div className="additional-report-actions">

                                            <button
                                                type="button"
                                                title="Export PDF"
                                                onClick={generateScheduleDashboardPDF}
                                            >
                                                <FileDown size={16} />
                                            </button>

                                            <button
                                                type="button"
                                                title="Export Excel"
                                                onClick={
                                                    generateScheduleDashboardXLSX
                                                }
                                            >
                                                <Table2
                                                    size={16}
                                                />
                                            </button>

                                            <button
                                                type="button"
                                                title="Print"
                                                onClick={() =>
                                                    generateScheduleDashboardPDF(
                                                        "preview"
                                                    )
                                                }
                                            >
                                                <Printer
                                                    size={16}
                                                />
                                            </button>

                                        </div>

                                    </div>

                                </div>

                            </div>

                        </section>

                        <section className="operational-analytics-summary">
                            <div className="operational-analytics-header">
                                <div className="operational-analytics-title">
                                    <BarChart3
                                        size={21}
                                        strokeWidth={2}
                                    />

                                    <h2>
                                        Operational Analytics Summary
                                    </h2>
                                </div>
                            </div>

                            <div className="operational-analytics-content">

                                {/* ========================================================
            EXPORT VOLUME
        ======================================================== */}

                                <div className="export-volume-section">
                                    <div className="analytics-section-heading">
                                        <span>EXPORT VOLUME BREAKDOWN</span>
                                        <strong>
                                            Total: {exportVolume.total} Reports
                                        </strong>
                                    </div>

                                    <div className="export-volume-bar">
                                        <div
                                            className="export-volume-pdf"
                                            style={{
                                                width: `${exportVolume.data.find(
                                                    (item) => item.format === "PDF"
                                                )?.percentage || 0
                                                    }%`
                                            }}
                                        />

                                        <div
                                            className="export-volume-xlsx"
                                            style={{
                                                width: `${exportVolume.data.find(
                                                    (item) => item.format === "XLSX"
                                                )?.percentage || 0
                                                    }%`
                                            }}
                                        />

                                        <div
                                            className="export-volume-csv"
                                            style={{
                                                width: `${exportVolume.data.find(
                                                    (item) => item.format === "CSV"
                                                )?.percentage || 0
                                                    }%`
                                            }}
                                        />
                                    </div>

                                    <div className="export-volume-legend">
                                        <div className="export-volume-item">
                                            <span className="export-volume-dot export-volume-dot-pdf" />

                                            <div>
                                                <strong>PDF</strong>

                                                <span>
                                                    {exportVolume.data.find(
                                                        (item) => item.format === "PDF"
                                                    )?.count || 0}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="export-volume-item">
                                            <span className="export-volume-dot export-volume-dot-xlsx" />

                                            <div>
                                                <strong>XLSX</strong>

                                                <span>
                                                    {exportVolume.data.find(
                                                        (item) => item.format === "XLSX"
                                                    )?.count || 0}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="export-volume-item">
                                            <span className="export-volume-dot export-volume-dot-csv" />

                                            <div>
                                                <strong>CSV</strong>

                                                <span>
                                                    {exportVolume.data.find(
                                                        (item) => item.format === "CSV"
                                                    )?.count || 0}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>


                                {/* ========================================================
            SYSTEM INTERFACE UTILIZATION
        ======================================================== */}

                                <div className="interface-utilization-section">

                                    <div className="analytics-section-heading">
                                        <span>
                                            SYSTEM INTERFACE UTILIZATION
                                        </span>
                                    </div>

                                    <div className="interface-utilization-list">
                                        {interfaceUtilization.map(
                                            (item) => (
                                                <div
                                                    className="interface-utilization-item"
                                                    key={item.name}
                                                >
                                                    <span className="interface-utilization-name">
                                                        {item.name}
                                                    </span>

                                                    <div className="interface-utilization-bar">
                                                        <div
                                                            className="interface-utilization-fill"
                                                            style={{
                                                                width: `${item.percentage}%`
                                                            }}
                                                        />
                                                    </div>

                                                    <strong>
                                                        {item.percentage}%
                                                    </strong>
                                                </div>
                                            )
                                        )}
                                    </div>

                                </div>

                            </div>
                        </section>

                    </div>


                    {/* ==================================================
                        REPORT FOOTER
                    ================================================== */}

                    <div className="reports-footer">

                        <div>

                            <FileText
                                size={15}
                            />

                            <span>
                                Report generated from
                                current ScheduLogic
                                scheduling records.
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