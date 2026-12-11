import { useEffect, useMemo, useState } from "react";

import {
    Archive,
    CalendarDays,
    ChevronLeft,
    ChevronRight,
    Download,
    Eye,
    Printer,
    Plus,
    X
} from "lucide-react";

import AddCurriculumModal from "../../components/layout/curriculum/AddCurriculumModal";
import CreateAcademicPeriodModal from "../../components/layout/curriculum/CreateAcademicPeriodModal";
import ViewCurriculumModal from "../../components/layout/curriculum/ViewCurriculumModal";

import {
    getCurriculums,
    getCurriculumById
} from "../../services/curriculumService";

import { getPrograms } from "../../services/programService";

import {
    getAcademicPeriods,
    getArchivedSemesters,
    archiveAcademicPeriod
} from "../../services/academicPeriodService";

import usePageTracking from "../../hooks/usePageTracking";
import "../../styles/admin/Curriculum.css";

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

function Curriculum() {

    usePageTracking(
        "Curriculum",
        "/admin/curriculum"
    );

    const [curriculums, setCurriculums] =
        useState([]);

    const [programs, setPrograms] =
        useState([]);

    const [academicPeriods, setAcademicPeriods] =
        useState([]);

    const [archivedSemesters, setArchivedSemesters] =
        useState([]);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");

    const [showAddModal, setShowAddModal] =
        useState(false);

    const [showAcademicPeriodModal, setShowAcademicPeriodModal] =
        useState(false);

    const [showArchiveModal, setShowArchiveModal] =
        useState(false);

    const [showViewModal, setShowViewModal] =
        useState(false);

    const [selectedCurriculum, setSelectedCurriculum] =
        useState(null);

    const [viewLoading, setViewLoading] =
        useState(false);

    const [viewError, setViewError] =
        useState("");

    const [filters, setFilters] = useState({
        programId: "",
        schoolYear: "",
        versionName: ""
    });

    const [archivePage, setArchivePage] =
        useState(1);

    const ARCHIVES_PER_PAGE = 5;


    /*
     * ============================================================
     * LOAD DATA
     * ============================================================
     */

    useEffect(() => {
        loadData();
    }, []);


    const loadData = async () => {

        try {

            setLoading(true);
            setError("");

            const [
                curriculumData,
                programData,
                academicPeriodData,
                archiveData
            ] = await Promise.all([
                getCurriculums(),
                getPrograms(),
                getAcademicPeriods(),
                getArchivedSemesters()
            ]);


            setCurriculums(
                Array.isArray(curriculumData)
                    ? curriculumData
                    : []
            );


            setPrograms(
                Array.isArray(programData)
                    ? programData
                    : []
            );


            setAcademicPeriods(
                Array.isArray(academicPeriodData)
                    ? academicPeriodData
                    : []
            );


            setArchivedSemesters(
                Array.isArray(archiveData)
                    ? archiveData
                    : []
            );

        } catch (err) {

            console.error(
                "Failed to load curriculum data:",
                err
            );

            setError(
                err.message ||
                "Failed to load curriculum data."
            );

        } finally {

            setLoading(false);

        }

    };

    /*
     * ============================================================
     * ACADEMIC PERIOD CREATED
     * ============================================================
     */

    const handleAcademicPeriodCreated = async (
        newAcademicPeriod
    ) => {

        if (newAcademicPeriod) {

            setAcademicPeriods(
                (previous) => {

                    const exists =
                        previous.some(
                            (period) =>
                                Number(period.id) ===
                                Number(newAcademicPeriod.id)
                        );


                    if (exists) {
                        return previous;
                    }


                    return [
                        ...previous,
                        newAcademicPeriod
                    ];

                }
            );

        }


        try {

            const updatedAcademicPeriods =
                await getAcademicPeriods();


            setAcademicPeriods(
                Array.isArray(
                    updatedAcademicPeriods
                )
                    ? updatedAcademicPeriods
                    : []
            );

        } catch (err) {

            console.error(
                "Failed to refresh academic periods:",
                err
            );

            setError(
                err.message ||
                "Academic period was created, but the page could not be refreshed."
            );

        }


        setShowAcademicPeriodModal(false);

    };


    /*
     * ============================================================
     * CURRICULUM CREATED
     * ============================================================
     */

    const handleCurriculumCreated = (
        newCurriculum
    ) => {

        setCurriculums(
            (previous) => [
                ...previous,
                newCurriculum
            ]
        );

    };


    /*
     * ============================================================
     * FILTERS
     * ============================================================
     */

    const handleFilterChange = (
        field,
        value
    ) => {

        setFilters(
            (previous) => ({
                ...previous,
                [field]: value
            })
        );

    };


    const handleClearFilters = () => {

        setFilters({
            programId: "",
            schoolYear: "",
            versionName: ""
        });

    };


    /*
     * ============================================================
     * FILTERED CURRICULUMS
     * ============================================================
     */

    const filteredCurriculums =
        useMemo(() => {

            return curriculums.filter(
                (curriculum) => {

                    const matchesProgram =
                        !filters.programId ||
                        String(
                            curriculum.programId
                        ) ===
                        String(
                            filters.programId
                        );


                    const matchesSchoolYear =
                        !filters.schoolYear ||
                        curriculum.schoolYear ===
                        filters.schoolYear;


                    const matchesVersion =
                        !filters.versionName ||
                        curriculum.versionName ===
                        filters.versionName;


                    return (
                        matchesProgram &&
                        matchesSchoolYear &&
                        matchesVersion
                    );

                }
            );

        }, [
            curriculums,
            filters
        ]);


    /*
     * ============================================================
     * SCHOOL YEARS
     * ============================================================
     */

    const schoolYears = useMemo(() => {

        return [
            ...new Set(
                curriculums
                    .map(
                        (item) =>
                            item.schoolYear
                    )
                    .filter(Boolean)
            )
        ]
            .sort()
            .reverse();

    }, [
        curriculums
    ]);


    /*
     * ============================================================
     * CURRICULUM VERSIONS
     * ============================================================
     */

    const versions = useMemo(() => {

        return [
            ...new Set(
                curriculums
                    .map(
                        (item) =>
                            item.versionName
                    )
                    .filter(Boolean)
            )
        ].sort();

    }, [
        curriculums
    ]);


    /*
     * ============================================================
     * ACTIVE ACADEMIC PERIODS
     * ============================================================
     */

    const activeAcademicPeriods =
        useMemo(() => {

            return academicPeriods
                .filter(
                    (period) =>
                        period.status === "ACTIVE"
                )
                .sort(
                    (a, b) => {

                        const yearA =
                            a.schoolYear || "";

                        const yearB =
                            b.schoolYear || "";


                        if (
                            yearA !== yearB
                        ) {

                            return yearB.localeCompare(
                                yearA
                            );

                        }


                        return (
                            semesterOrder(
                                a.semester
                            ) -
                            semesterOrder(
                                b.semester
                            )
                        );

                    }
                );

        }, [
            academicPeriods
        ]);


    /*
     * ============================================================
     * PROGRAM NAME
     * ============================================================
     */

    const getProgramName = (
        programId
    ) => {

        const program =
            programs.find(
                (item) =>
                    Number(item.id) ===
                    Number(programId)
            );


        if (!program) {
            return "—";
        }


        return program.code
            ? `${program.code} - ${program.name}`
            : program.name;

    };


    /*
     * ============================================================
     * COURSE COUNT
     * ============================================================
     */

    const getCourseCount = (
        curriculum
    ) => {

        if (
            Array.isArray(
                curriculum.curriculumCourses
            )
        ) {

            return curriculum
                .curriculumCourses
                .length;

        }


        if (
            Array.isArray(
                curriculum.courses
            )
        ) {

            return curriculum.courses.length;

        }


        return Number(
            curriculum.courseCount ||
            curriculum.numberOfCourses ||
            0
        );

    };


    /*
     * ============================================================
     * LECTURE UNITS
     * ============================================================
     */

    const getLectureUnits = (
        curriculum
    ) => {

        if (
            Array.isArray(
                curriculum.curriculumCourses
            )
        ) {

            return curriculum
                .curriculumCourses
                .reduce(
                    (
                        total,
                        item
                    ) =>
                        total +
                        Number(
                            item.course
                                ?.lectureHours ||
                            item.lectureHours ||
                            0
                        ),
                    0
                );

        }


        return Number(
            curriculum.lectureUnits ||
            curriculum.lectureHours ||
            0
        );

    };


    /*
     * ============================================================
     * LABORATORY UNITS
     * ============================================================
     */

    const getLaboratoryUnits = (
        curriculum
    ) => {

        if (
            Array.isArray(
                curriculum.curriculumCourses
            )
        ) {

            return curriculum
                .curriculumCourses
                .reduce(
                    (
                        total,
                        item
                    ) =>
                        total +
                        Number(
                            item.course
                                ?.laboratoryHours ||
                            item.laboratoryHours ||
                            0
                        ),
                    0
                );

        }


        return Number(
            curriculum.laboratoryUnits ||
            curriculum.laboratoryHours ||
            0
        );

    };


    /*
     * ============================================================
     * CREDIT UNITS
     * ============================================================
     */

    const getCreditUnits = (
        curriculum
    ) => {

        if (
            Array.isArray(
                curriculum.curriculumCourses
            )
        ) {

            return curriculum
                .curriculumCourses
                .reduce(
                    (
                        total,
                        item
                    ) =>
                        total +
                        Number(
                            item.course?.units ||
                            item.units ||
                            0
                        ),
                    0
                );

        }


        return Number(
            curriculum.creditUnits ||
            curriculum.units ||
            0
        );

    };


    /*
     * ============================================================
     * SEMESTER ID
     * ============================================================
     */

    const formatSemesterId = (
        schoolYear,
        semester
    ) => {

        const year =
            schoolYear?.split("-")[0] ||
            schoolYear;


        const semesterLabel =
            semester === "FIRST"
                ? "1ST"
                : semester === "SECOND"
                    ? "2ND"
                    : "SUMMER";


        return `SEM-${year}-${semesterLabel}`;

    };


    /*
     * ============================================================
     * ARCHIVED DATE
     * ============================================================
     */

    const formatArchivedDate = (
        date
    ) => {

        if (!date) {
            return "—";
        }


        return new Date(
            date
        ).toLocaleDateString(
            "en-US",
            {
                month: "short",
                day: "numeric",
                year: "numeric"
            }
        );

    };


    /*
     * ============================================================
     * ARCHIVE PAGINATION
     * ============================================================
     */

    const totalArchivePages =
        Math.max(
            1,
            Math.ceil(
                archivedSemesters.length /
                ARCHIVES_PER_PAGE
            )
        );


    const paginatedArchives =
        archivedSemesters.slice(
            (archivePage - 1) *
            ARCHIVES_PER_PAGE,
            archivePage *
            ARCHIVES_PER_PAGE
        );


    const handlePreviousArchivePage =
        () => {

            setArchivePage(
                (page) =>
                    Math.max(
                        1,
                        page - 1
                    )
            );

        };


    const handleNextArchivePage =
        () => {

            setArchivePage(
                (page) =>
                    Math.min(
                        totalArchivePages,
                        page + 1
                    )
            );

        };


    /*
     * ============================================================
     * VIEW CURRICULUM
     * ============================================================
     */

    const handleViewCurriculum = async (
        curriculum
    ) => {

        try {

            setShowViewModal(true);
            setViewLoading(true);
            setViewError("");
            setSelectedCurriculum(null);


            const curriculumData =
                await getCurriculumById(
                    curriculum.id
                );


            setSelectedCurriculum(
                curriculumData
            );

        } catch (err) {

            console.error(
                "Failed to load curriculum details:",
                err
            );

            setViewError(
                err.message ||
                "Failed to load curriculum details."
            );

        } finally {

            setViewLoading(false);

        }

    };


    const handleCloseViewCurriculum = () => {

        if (viewLoading) {
            return;
        }


        setShowViewModal(false);
        setSelectedCurriculum(null);
        setViewError("");

    };


    /*
     * ============================================================
     * VIEW ARCHIVE
     * ============================================================
     */

    const handleViewArchive = (
        semester
    ) => {

        console.log(
            "View archived semester:",
            semester
        );

    };


    /*
     * ============================================================
     * DOWNLOAD ARCHIVE
     * ============================================================
     */

    const handleDownloadArchive = (
        semester
    ) => {

        console.log(
            "Download archived semester:",
            semester
        );

    };


    /*
     * ============================================================
     * ARCHIVE COMPLETED
     * ============================================================
     */

    const handleSemesterArchived =
        async (
            archivedPeriod
        ) => {

            setAcademicPeriods(
                (previous) =>
                    previous.map(
                        (period) =>
                            period.id ===
                                archivedPeriod.id
                                ? archivedPeriod
                                : period
                    )
            );


            try {

                const [
                    updatedCurriculums,
                    updatedAcademicPeriods,
                    updatedArchives
                ] = await Promise.all([
                    getCurriculums(),
                    getAcademicPeriods(),
                    getArchivedSemesters()
                ]);


                setCurriculums(
                    Array.isArray(
                        updatedCurriculums
                    )
                        ? updatedCurriculums
                        : []
                );


                setAcademicPeriods(
                    Array.isArray(
                        updatedAcademicPeriods
                    )
                        ? updatedAcademicPeriods
                        : []
                );


                setArchivedSemesters(
                    Array.isArray(
                        updatedArchives
                    )
                        ? updatedArchives
                        : []
                );


                setArchivePage(1);

            } catch (err) {

                console.error(
                    "Failed to refresh after archive:",
                    err
                );


                setError(
                    err.message ||
                    "Semester was archived, but the page could not be refreshed."
                );

            }


            setShowArchiveModal(false);

        };

    const handlePrintCurriculum = async () => {
        try {
            setError("");

            // Export every curriculum currently matching the filters.
            const curriculumsToPrint = filteredCurriculums;

            if (curriculumsToPrint.length === 0) {
                setError("There are no curriculum records to export.");
                return;
            }

            // Fetch the full course details for all matching curricula.
            const detailedCurriculums = await Promise.all(
                curriculumsToPrint.map((curriculum) =>
                    getCurriculumById(curriculum.id)
                )
            );

            const doc = new jsPDF({
                orientation: "landscape",
                unit: "mm",
                format: "a4"
            });

            const pageWidth = doc.internal.pageSize.getWidth();
            const pageHeight = doc.internal.pageSize.getHeight();
            const marginX = 14;
            const contentWidth = pageWidth - marginX * 2;

            const formatSemesterLabel = (semester) => {
                if (semester === "FIRST") return "1st Semester";
                if (semester === "SECOND") return "2nd Semester";
                if (semester === "SUMMER") return "Summer";
                return semester || "—";
            };

            const semesterOrderMap = {
                FIRST: 1,
                SECOND: 2,
                SUMMER: 3
            };

            // Build one PDF containing all matching curriculum records.
            detailedCurriculums.forEach((curriculum, curriculumIndex) => {
                // Start every curriculum on a fresh page, except the first.
                if (curriculumIndex > 0) {
                    doc.addPage();
                }

                const courses = Array.isArray(curriculum?.curriculumCourses)
                    ? [...curriculum.curriculumCourses]
                    : [];

                const program = curriculum?.program;
                const academicPeriod = curriculum?.academicPeriod;

                const sortedCourses = courses.sort((a, b) => {
                    const yearA = Number(a.yearLevel) || 0;
                    const yearB = Number(b.yearLevel) || 0;

                    if (yearA !== yearB) {
                        return yearA - yearB;
                    }

                    const semesterA = semesterOrderMap[a.semester] || 99;
                    const semesterB = semesterOrderMap[b.semester] || 99;

                    if (semesterA !== semesterB) {
                        return semesterA - semesterB;
                    }

                    const codeA = (a.course || a).code || "";
                    const codeB = (b.course || b).code || "";

                    return codeA.localeCompare(codeB);
                });

                const lectureHours = sortedCourses.reduce(
                    (total, item) =>
                        total +
                        Number(
                            item.course?.lectureHours ??
                            item.lectureHours ??
                            0
                        ),
                    0
                );

                const laboratoryHours = sortedCourses.reduce(
                    (total, item) =>
                        total +
                        Number(
                            item.course?.laboratoryHours ??
                            item.laboratoryHours ??
                            0
                        ),
                    0
                );

                const creditUnits = sortedCourses.reduce(
                    (total, item) =>
                        total +
                        Number(
                            item.course?.units ??
                            item.units ??
                            0
                        ),
                    0
                );

                /*
                 * HEADER
                 */

                doc.setFont("helvetica", "bold");
                doc.setFontSize(16);

                doc.text(
                    "STI COLLEGE BALAGTAS",
                    pageWidth / 2,
                    15,
                    { align: "center" }
                );

                doc.setFontSize(11);

                doc.text(
                    "ACADEMIC CURRICULUM",
                    pageWidth / 2,
                    22,
                    { align: "center" }
                );

                doc.setFont("helvetica", "normal");
                doc.setFontSize(9);

                doc.text(
                    `Program: ${program?.code
                        ? `${program.code} - ${program.name}`
                        : program?.name || "—"
                    }`,
                    marginX,
                    32
                );

                doc.text(
                    `Curriculum: ${curriculum.versionName || "—"}`,
                    marginX,
                    38
                );

                doc.text(
                    `School Year: ${curriculum.schoolYear || "—"}`,
                    pageWidth / 2,
                    32
                );

                doc.text(
                    `Academic Period: ${academicPeriod
                        ? `${academicPeriod.schoolYear ||
                        curriculum.schoolYear ||
                        "—"
                        } — ${formatSemesterLabel(academicPeriod.semester)}`
                        : "—"
                    }`,
                    pageWidth / 2,
                    38
                );

                doc.text(
                    `Status: ${curriculum.status || "—"}`,
                    pageWidth / 2,
                    44
                );

                /*
                 * COURSE TABLE
                 */

                const tableRows = sortedCourses.map((item) => {
                    const course = item.course || item;

                    const category =
                        course.category === "MAJOR"
                            ? "Major"
                            : course.category === "GE"
                                ? "General Education"
                                : course.category === "OTHER"
                                    ? "Other"
                                    : course.category || "—";

                    return [
                        `Year ${item.yearLevel ?? "—"}`,
                        formatSemesterLabel(item.semester),
                        course.code || "—",
                        course.name || "—",
                        category,
                        Number(course.lectureHours || 0),
                        Number(course.laboratoryHours || 0),
                        Number(course.units || 0)
                    ];
                });

                let summaryY = 58;

                if (tableRows.length > 0) {
                    const curriculumColWidths = {
                        year: 24,
                        semester: 32,
                        code: 26,
                        category: 48,
                        lec: 17,
                        lab: 17,
                        units: 19
                    };
                    const courseNameWidth =
                        contentWidth -
                        (curriculumColWidths.year +
                            curriculumColWidths.semester +
                            curriculumColWidths.code +
                            curriculumColWidths.category +
                            curriculumColWidths.lec +
                            curriculumColWidths.lab +
                            curriculumColWidths.units);

                    autoTable(doc, {
                        startY: 50,
                        tableWidth: contentWidth,
                        head: [[
                            "YEAR",
                            "SEMESTER",
                            "CODE",
                            "COURSE NAME",
                            "CATEGORY",
                            "LEC",
                            "LAB",
                            "UNITS"
                        ]],
                        body: tableRows,
                        theme: "grid",
                        styles: {
                            font: "helvetica",
                            fontSize: 8,
                            cellPadding: 2.2,
                            valign: "middle"
                        },
                        headStyles: {
                            fontStyle: "bold",
                            halign: "center",
                            fillColor: [6, 40, 78],
                            textColor: [255, 255, 255]
                        },
                        columnStyles: {
                            0: { cellWidth: curriculumColWidths.year },
                            1: { cellWidth: curriculumColWidths.semester },
                            2: { cellWidth: curriculumColWidths.code },
                            3: { cellWidth: courseNameWidth },
                            4: { cellWidth: curriculumColWidths.category },
                            5: { cellWidth: curriculumColWidths.lec, halign: "center" },
                            6: { cellWidth: curriculumColWidths.lab, halign: "center" },
                            7: { cellWidth: curriculumColWidths.units, halign: "center" }
                        },
                        didParseCell: (data) => {
                            if (data.section === "head") {
                                data.cell.styles.halign = "center";
                            }

                            if (
                                data.section === "body" &&
                                [0, 1, 2].includes(data.column.index)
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

                    summaryY = doc.lastAutoTable.finalY + 10;
                } else {
                    doc.setFont("helvetica", "italic");
                    doc.setFontSize(9);

                    doc.text(
                        "No courses assigned to this curriculum.",
                        14,
                        55
                    );
                }

                /*
                 * CURRICULUM SUMMARY
                 */

                if (summaryY > pageHeight - 35) {
                    doc.addPage();
                    summaryY = 20;
                }

                doc.setFont("helvetica", "bold");
                doc.setFontSize(10);
                doc.setTextColor(6, 40, 78);

                doc.text(
                    "CURRICULUM SUMMARY",
                    14,
                    summaryY
                );

                doc.setFont("helvetica", "normal");
                doc.setFontSize(9);
                doc.setTextColor(0, 0, 0);

                doc.text(
                    `Total Courses: ${sortedCourses.length}`,
                    14,
                    summaryY + 7
                );

                doc.text(
                    `Lecture Hours: ${lectureHours}`,
                    70,
                    summaryY + 7
                );

                doc.text(
                    `Laboratory Hours: ${laboratoryHours}`,
                    125,
                    summaryY + 7
                );

                doc.text(
                    `Credit Units: ${creditUnits}`,
                    195,
                    summaryY + 7
                );
            });

            /*
             * FOOTER AND PAGE NUMBERS
             */

            const pageCount = doc.internal.getNumberOfPages();

            const generatedDate = new Date().toLocaleDateString(
                "en-US",
                {
                    month: "long",
                    day: "numeric",
                    year: "numeric"
                }
            );

            for (let page = 1; page <= pageCount; page++) {
                doc.setPage(page);

                doc.setFont("helvetica", "normal");
                doc.setFontSize(7);

                doc.text(
                    "ScheduLogic — Academic Scheduling System",
                    14,
                    pageHeight - 8
                );

                doc.text(
                    `Generated: ${generatedDate}`,
                    pageWidth - 14,
                    pageHeight - 8,
                    { align: "right" }
                );

                doc.text(
                    `Page ${page} of ${pageCount}`,
                    pageWidth / 2,
                    pageHeight - 8,
                    { align: "center" }
                );
            }

            /*
             * SAVE PDF
             */

            doc.save(
                `Curriculum-Records-${curriculumsToPrint.length}.pdf`
            );

        } catch (err) {
            console.error(
                "Failed to generate curriculum PDF:",
                err
            );

            setError(
                err.message ||
                "Failed to generate curriculum PDF."
            );
        }
    };

    /*
     * ============================================================
     * RENDER
     * ============================================================
     */

    return (

        <div className="curriculum-page">

            {/* ==================================================
                PAGE HEADER
            ================================================== */}

            <div className="curriculum-header">

                <div>

                    <h1>
                        Curriculum
                    </h1>

                    <p>
                        Manage academic curricula and
                        semester records
                    </p>

                </div>


                <div className="curriculum-header-actions">

                    <button
                        type="button"
                        className="curriculum-secondary-button"
                        onClick={handlePrintCurriculum}
                    >
                        <Printer size={17} />
                        Print Curriculum
                    </button>

                    <button
                        type="button"
                        className="curriculum-secondary-button"
                        onClick={() =>
                            setShowAcademicPeriodModal(true)
                        }
                    >
                        <CalendarDays size={17} />
                        Create Academic Period
                    </button>


                    <button
                        type="button"
                        className="curriculum-primary-button"
                        onClick={() =>
                            setShowAddModal(true)
                        }
                    >
                        <Plus size={17} />
                        Add Curriculum
                    </button>

                </div>

            </div>


            {/* ==================================================
                FILTERS
            ================================================== */}

            <div className="curriculum-filters">

                <div className="curriculum-filter-group">

                    <label>
                        PROGRAM
                    </label>


                    <select
                        value={
                            filters.programId
                        }
                        onChange={(event) =>
                            handleFilterChange(
                                "programId",
                                event.target.value
                            )
                        }
                    >

                        <option value="">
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
                                    {program.code} -{" "}
                                    {program.name}
                                </option>

                            )
                        )}

                    </select>

                </div>


                <div className="curriculum-filter-group">

                    <label>
                        CURRICULUM NAME
                    </label>


                    <select
                        value={
                            filters.versionName
                        }
                        onChange={(event) =>
                            handleFilterChange(
                                "versionName",
                                event.target.value
                            )
                        }
                    >

                        <option value="">
                            All Curriculum Names
                        </option>


                        {versions.map(
                            (version) => (

                                <option
                                    key={version}
                                    value={version}
                                >
                                    {version}
                                </option>

                            )
                        )}

                    </select>

                </div>


                <div className="curriculum-filter-group">

                    <label>
                        ACADEMIC YEAR
                    </label>


                    <select
                        value={
                            filters.schoolYear
                        }
                        onChange={(event) =>
                            handleFilterChange(
                                "schoolYear",
                                event.target.value
                            )
                        }
                    >

                        <option value="">
                            All Academic Years
                        </option>


                        {schoolYears.map(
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

                </div>


                {(filters.programId ||
                    filters.schoolYear ||
                    filters.versionName) && (

                        <button
                            type="button"
                            className="curriculum-clear-filters"
                            onClick={
                                handleClearFilters
                            }
                        >
                            <X size={15} />
                            Clear
                        </button>

                    )}

            </div>


            {/* ==================================================
                ERROR
            ================================================== */}

            {error && (

                <div className="curriculum-error">
                    {error}
                </div>

            )}


            {/* ==================================================
                CURRICULUM TABLE
            ================================================== */}

            <section className="curriculum-section">

                <div className="curriculum-section-header">

                    <div className="curriculum-section-title">

                        <CalendarDays size={19} />

                        <div>

                            <h2>
                                Curriculum Records
                            </h2>

                            <span>
                                {
                                    filteredCurriculums.length
                                }{" "}
                                curriculum record
                                {filteredCurriculums.length !==
                                    1
                                    ? "s"
                                    : ""}
                            </span>

                        </div>

                    </div>


                    <div className="curriculum-section-program">

                        {filters.programId
                            ? getProgramName(
                                Number(
                                    filters.programId
                                )
                            )
                            : "All Programs"}

                    </div>

                </div>


                {loading ? (

                    <div className="curriculum-loading">

                        <div className="curriculum-spinner" />

                        <p>
                            Loading curriculum...
                        </p>

                    </div>

                ) : filteredCurriculums.length === 0 ? (

                    <div className="curriculum-empty">

                        <CalendarDays size={38} />

                        <h3>
                            No curriculum records
                        </h3>

                        <p>
                            No curriculum matches
                            the selected filters.
                        </p>

                    </div>

                ) : (

                    <div className="curriculum-table-wrapper">

                        <table className="curriculum-table">

                            <thead>

                                <tr>

                                    <th>
                                        ID
                                    </th>

                                    <th>
                                        CURRICULUM
                                        <br />
                                        NAME
                                    </th>

                                    <th>
                                        NO. OF
                                        <br />
                                        COURSES
                                    </th>

                                    <th>
                                        LECTURE
                                        <br />
                                        UNITS
                                    </th>

                                    <th>
                                        LABORATORY
                                        <br />
                                        UNITS
                                    </th>

                                    <th>
                                        CREDIT UNITS
                                    </th>

                                    <th>
                                        ACTIONS
                                    </th>

                                </tr>

                            </thead>


                            <tbody>

                                {filteredCurriculums.map(
                                    (
                                        curriculum,
                                        index
                                    ) => (

                                        <tr
                                            key={
                                                curriculum.id ??
                                                index
                                            }
                                        >

                                            <td>

                                                <strong>
                                                    {
                                                        curriculum.displayId || `CUR-${String(curriculum.id).padStart(4, "0")}`
                                                    }
                                                </strong>

                                            </td>


                                            <td>

                                                <div className="curriculum-name-cell">

                                                    <strong>
                                                        {
                                                            curriculum.versionName || "—"
                                                        }
                                                    </strong>

                                                </div>

                                            </td>


                                            <td>
                                                {
                                                    getCourseCount(
                                                        curriculum
                                                    )
                                                }
                                            </td>


                                            <td>
                                                {
                                                    getLectureUnits(
                                                        curriculum
                                                    )
                                                }
                                            </td>


                                            <td>
                                                {
                                                    getLaboratoryUnits(
                                                        curriculum
                                                    )
                                                }
                                            </td>


                                            <td>
                                                {
                                                    getCreditUnits(
                                                        curriculum
                                                    )
                                                }
                                            </td>


                                            <td>

                                                <button
                                                    type="button"
                                                    className="curriculum-view-button"
                                                    onClick={() =>
                                                        handleViewCurriculum(
                                                            curriculum
                                                        )
                                                    }
                                                >

                                                    <Eye
                                                        size={15}
                                                    />

                                                    View

                                                </button>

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
                SEMESTER ARCHIVING
            ================================================== */}

            <section className="semester-archiving-card">

                <div className="semester-archiving-header">

                    <div className="semester-archiving-title">

                        <div className="semester-archiving-icon">

                            <Archive size={21} />

                        </div>

                        <h2>
                            Semester Archiving
                        </h2>

                    </div>


                    <button
                        type="button"
                        className="archive-current-button"
                        onClick={() =>
                            setShowArchiveModal(true)
                        }
                        disabled={
                            activeAcademicPeriods.length === 0
                        }
                    >

                        <Plus size={16} />

                        Archive Current Semester

                    </button>

                </div>


                <div className="semester-archive-table-wrapper">

                    <table className="semester-archive-table">

                        <thead>

                            <tr>

                                <th>
                                    SEMESTER ID
                                </th>

                                <th>
                                    ACADEMIC
                                    <br />
                                    YEAR
                                </th>

                                <th>
                                    SEMESTER
                                </th>

                                <th>
                                    REMARKS
                                </th>

                                <th>
                                    STATUS
                                </th>

                                <th>
                                    RECORD
                                    <br />
                                    COUNT
                                </th>

                                <th>
                                    ARCHIVED
                                    <br />
                                    DATE
                                </th>

                                <th>
                                    ACTIONS
                                </th>

                            </tr>

                        </thead>


                        <tbody>

                            {paginatedArchives.length === 0 ? (

                                <tr>

                                    <td
                                        colSpan="8"
                                        className="archive-empty"
                                    >

                                        <Archive
                                            size={30}
                                        />

                                        <span>
                                            No archived
                                            semesters yet.
                                        </span>

                                    </td>

                                </tr>

                            ) : (

                                paginatedArchives.map(
                                    (semester) => (

                                        <tr
                                            key={
                                                semester.id
                                            }
                                        >

                                            <td>

                                                <strong>
                                                    {
                                                        formatSemesterId(
                                                            semester.schoolYear,
                                                            semester.semester
                                                        )
                                                    }
                                                </strong>

                                            </td>


                                            <td>
                                                {
                                                    semester.schoolYear
                                                }
                                            </td>


                                            <td>
                                                {
                                                    formatSemester(
                                                        semester.semester
                                                    )
                                                }
                                            </td>


                                            <td>
                                                {
                                                    semester.remarks ||
                                                    "—"
                                                }
                                            </td>


                                            <td>

                                                <span className="archive-status-badge">

                                                    {
                                                        semester.status
                                                    }

                                                </span>

                                            </td>


                                            <td>

                                                <div className="archive-record-count">

                                                    {Number(
                                                        semester.recordCount || 0
                                                    ).toLocaleString()}

                                                    <span>
                                                        records
                                                    </span>

                                                </div>

                                            </td>


                                            <td>
                                                {
                                                    formatArchivedDate(
                                                        semester.archivedAt
                                                    )
                                                }
                                            </td>


                                            <td>

                                                <div className="archive-actions">

                                                    <button
                                                        type="button"
                                                        title="View archived semester"
                                                        onClick={() =>
                                                            handleViewArchive(
                                                                semester
                                                            )
                                                        }
                                                    >

                                                        <Eye
                                                            size={19}
                                                        />

                                                    </button>


                                                    <button
                                                        type="button"
                                                        title="Download archive"
                                                        onClick={() =>
                                                            handleDownloadArchive(
                                                                semester
                                                            )
                                                        }
                                                    >

                                                        <Download
                                                            size={19}
                                                        />

                                                    </button>

                                                </div>

                                            </td>

                                        </tr>

                                    )
                                )

                            )}

                        </tbody>

                    </table>

                </div>


                <div className="semester-archiving-footer">

                    <span>

                        Showing{" "}
                        {
                            archivedSemesters.length
                        }{" "}
                        archived semester
                        {archivedSemesters.length !== 1
                            ? "s"
                            : ""}

                    </span>


                    <div className="archive-pagination">

                        <button
                            type="button"
                            onClick={
                                handlePreviousArchivePage
                            }
                            disabled={
                                archivePage === 1
                            }
                        >

                            <ChevronLeft size={15} />

                            Prev

                        </button>


                        <button
                            type="button"
                            className="archive-page-number active"
                        >
                            {archivePage}
                        </button>


                        <button
                            type="button"
                            onClick={
                                handleNextArchivePage
                            }
                            disabled={
                                archivePage ===
                                totalArchivePages
                            }
                        >

                            Next

                            <ChevronRight size={15} />

                        </button>

                    </div>

                </div>

            </section>


            {/* ==================================================
                CREATE ACADEMIC PERIOD MODAL
            ================================================== */}

            {showAcademicPeriodModal && (

                <CreateAcademicPeriodModal
                    onClose={() =>
                        setShowAcademicPeriodModal(false)
                    }
                    onCreated={
                        handleAcademicPeriodCreated
                    }
                />

            )}


            {/* ==================================================
                ADD CURRICULUM MODAL
            ================================================== */}

            {showAddModal && (

                <AddCurriculumModal
                    programs={programs}
                    academicPeriods={
                        activeAcademicPeriods
                    }
                    onClose={() =>
                        setShowAddModal(false)
                    }
                    onCreated={
                        handleCurriculumCreated
                    }
                />

            )}


            {/* ==================================================
                ARCHIVE SEMESTER MODAL
            ================================================== */}

            {showArchiveModal && (

                <ArchiveSemesterModal
                    academicPeriods={
                        activeAcademicPeriods
                    }
                    onClose={() =>
                        setShowArchiveModal(false)
                    }
                    onArchived={
                        handleSemesterArchived
                    }
                />

            )}


            {/* ==================================================
                VIEW CURRICULUM MODAL
            ================================================== */}

            {showViewModal && (

                <ViewCurriculumModal
                    curriculum={
                        selectedCurriculum
                    }
                    loading={
                        viewLoading
                    }
                    error={
                        viewError
                    }
                    onClose={
                        handleCloseViewCurriculum
                    }
                />

            )}

        </div>

    );

}


/*
 * ============================================================
 * FORMAT SEMESTER
 * ============================================================
 */

function formatSemester(
    semester
) {

    if (semester === "FIRST") {
        return "1st Semester";
    }


    if (semester === "SECOND") {
        return "2nd Semester";
    }


    if (semester === "SUMMER") {
        return "Summer";
    }


    return semester || "—";

}


/*
 * ============================================================
 * SEMESTER ORDER
 * ============================================================
 */

function semesterOrder(
    semester
) {

    if (semester === "FIRST") {
        return 1;
    }


    if (semester === "SECOND") {
        return 2;
    }


    if (semester === "SUMMER") {
        return 3;
    }


    return 99;

}


/*
 * ============================================================
 * ARCHIVE SEMESTER MODAL
 * ============================================================
 */

function ArchiveSemesterModal({
    academicPeriods,
    onClose,
    onArchived
}) {

    const [selectedId, setSelectedId] =
        useState("");

    const [loading, setLoading] =
        useState(false);

    const [error, setError] =
        useState("");


    const selectedPeriod =
        academicPeriods.find(
            (period) =>
                String(period.id) ===
                String(selectedId)
        );


    const handleSubmit = async (
        event
    ) => {

        event.preventDefault();

        setError("");


        if (!selectedId) {

            setError(
                "Please select an academic period to archive."
            );

            return;

        }


        try {

            setLoading(true);


            const response =
                await archiveAcademicPeriod(
                    Number(selectedId)
                );


            const archivedPeriod =
                response?.academicPeriod ||
                response;


            onArchived(
                archivedPeriod
            );

        } catch (err) {

            console.error(
                "Failed to archive semester:",
                err
            );


            setError(
                err.message ||
                "Failed to archive semester."
            );

        } finally {

            setLoading(false);

        }

    };


    return (

        <div className="modal-overlay">

            <div className="curriculum-modal archive-semester-modal">

                <div className="modal-header">

                    <div>

                        <h2>
                            Archive Current Semester
                        </h2>

                        <p>
                            Select an existing active
                            academic period to lock its
                            records for future reference.
                        </p>

                    </div>


                    <button
                        type="button"
                        className="modal-close"
                        onClick={onClose}
                        disabled={loading}
                    >

                        <X size={23} />

                    </button>

                </div>


                <form
                    onSubmit={
                        handleSubmit
                    }
                >

                    <div className="modal-body">

                        <div className="form-group">

                            <label htmlFor="academicPeriod">

                                ACADEMIC PERIOD

                            </label>


                            <select
                                id="academicPeriod"
                                value={
                                    selectedId
                                }
                                onChange={(event) => {

                                    setSelectedId(
                                        event.target.value
                                    );

                                    setError("");

                                }}
                                disabled={loading}
                            >

                                <option value="">
                                    Select Academic Period
                                </option>


                                {academicPeriods.map(
                                    (period) => (

                                        <option
                                            key={
                                                period.id
                                            }
                                            value={
                                                period.id
                                            }
                                        >

                                            {
                                                period.schoolYear
                                            }

                                            {" — "}

                                            {
                                                formatSemester(
                                                    period.semester
                                                )
                                            }

                                        </option>

                                    )
                                )}

                            </select>

                        </div>


                        {selectedPeriod && (

                            <div className="archive-warning">

                                <Archive
                                    size={18}
                                />


                                <p>

                                    <strong>

                                        {
                                            selectedPeriod.schoolYear
                                        }

                                        {" — "}

                                        {
                                            formatSemester(
                                                selectedPeriod.semester
                                            )
                                        }

                                    </strong>


                                    {" "}will be archived.

                                    Curriculum, section,
                                    schedule, and related
                                    records will remain in
                                    the database for historical
                                    reference but should be
                                    treated as read-only.

                                </p>

                            </div>

                        )}


                        {!selectedPeriod &&
                            academicPeriods.length === 0 && (

                                <div className="archive-warning">

                                    <Archive
                                        size={18}
                                    />

                                    <p>
                                        There are no active
                                        academic periods
                                        available to archive.
                                    </p>

                                </div>

                            )}


                        {error && (

                            <div className="form-error">
                                {error}
                            </div>

                        )}

                    </div>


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
                                !selectedId
                            }
                        >

                            {loading
                                ? "ARCHIVING..."
                                : "ARCHIVE SEMESTER"}

                        </button>

                    </div>

                </form>

            </div>

        </div>

    );

}


export default Curriculum;