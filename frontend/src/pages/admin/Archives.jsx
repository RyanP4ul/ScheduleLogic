import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
    Archive,
    CalendarDays,
    ChevronLeft,
    ChevronRight,
    Download,
    Eye,
    FileText,
    Filter,
    Grid3X3,
    Lock,
    RotateCcw,
    Search,
    ShieldCheck,
    Table2,
    X,
    BookOpen,
    Users,
    Clock,
    Building2,
    GraduationCap,
    Hash,
    Activity
} from "lucide-react";

import api, { downloadArchive } from "../../services/api";

import {
    getPrograms,
    restoreProgram
} from "../../services/programService";

import "../../styles/admin/archives.css";
import usePageTracking from "../../hooks/usePageTracking";


const CATEGORY_LABELS = {
    ALL: "All Categories",
    REPORT: "Reports",
    MASTER_SCHEDULE: "Schedules",
    AUDIT_LOG: "Audit Logs",
    SEMESTER: "Semester Archives",
    PROGRAM: "Program Archives"
};


const SEMESTER_LABELS = {
    ALL: "All Semesters",
    FIRST: "1st Sem",
    SECOND: "2nd Sem",
    SUMMER: "Summer"
};


const STATUS_LABELS = {
    ALL: "All Statuses",
    ARCHIVED: "Archived",
    RESTORED: "Restored"
};


const DAY_ORDER = {
    MONDAY: 1,
    TUESDAY: 2,
    WEDNESDAY: 3,
    THURSDAY: 4,
    FRIDAY: 5,
    SATURDAY: 6
};


const DAY_LABELS = {
    MONDAY: "Monday",
    TUESDAY: "Tuesday",
    WEDNESDAY: "Wednesday",
    THURSDAY: "Thursday",
    FRIDAY: "Friday",
    SATURDAY: "Saturday"
};


function Archives() {

    usePageTracking(
        "Archives",
        "/admin/archives"
    );

    // ============================================================
    // STATE
    // ============================================================

    const [archives, setArchives] = useState([]);

    const [programArchives, setProgramArchives] = useState([]);

    const [searchTerm, setSearchTerm] = useState("");

    const [selectedYear, setSelectedYear] = useState("ALL");

    const [selectedCategory, setSelectedCategory] = useState("ALL");

    const [selectedSemester, setSelectedSemester] = useState("ALL");

    const [selectedStatus, setSelectedStatus] = useState("ARCHIVED");

    const [showMoreFilters, setShowMoreFilters] = useState(false);

    const [currentPage, setCurrentPage] = useState(1);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [actionLoading, setActionLoading] = useState(null);


    // ============================================================
    // ARCHIVE VIEWER STATE
    // ============================================================

    const [viewingArchive, setViewingArchive] = useState(null);

    const [viewLoading, setViewLoading] = useState(false);

    const [viewError, setViewError] = useState("");


    const recordsPerPage = 4;


    // ============================================================
    // LOAD ARCHIVES
    // ============================================================

    const loadArchives = async () => {

        try {

            setLoading(true);

            setError("");


            const [
                archiveData,
                programs
            ] = await Promise.all([

                api("/archives"),

                getPrograms()

            ]);


            const archiveRecords =

                Array.isArray(archiveData)

                    ? archiveData

                    : archiveData?.archives || [];


            const archivedPrograms =

                Array.isArray(programs)

                    ? programs.filter(
                        (program) =>
                            program.status === "ARCHIVED"
                    )

                    : [];


            setArchives(archiveRecords);

            setProgramArchives(
                archivedPrograms
            );

        } catch (err) {

            console.error(
                "Failed to load archives:",
                err
            );


            setError(

                err.message ||

                "Failed to load archived records."

            );

        } finally {

            setLoading(false);

        }

    };


    // ============================================================
    // INITIAL LOAD
    // ============================================================

    useEffect(() => {

        loadArchives();

    }, []);


    // ============================================================
    // PREVENT PAGE SCROLL WHEN VIEWER IS OPEN
    // ============================================================

    useEffect(() => {

        if (!viewingArchive) {

            return;

        }


        const originalOverflow =
            document.body.style.overflow;


        document.body.style.overflow = "hidden";


        const handleEscape = (event) => {

            if (event.key === "Escape") {

                setViewingArchive(null);

                setViewError("");

            }

        };


        document.addEventListener(
            "keydown",
            handleEscape
        );


        return () => {

            document.body.style.overflow =
                originalOverflow;


            document.removeEventListener(
                "keydown",
                handleEscape
            );

        };

    }, [viewingArchive]);


    // ============================================================
    // COMBINED ARCHIVE RECORDS
    // ============================================================

    const combinedRecords = useMemo(() => {

        const normalizedProgramArchives =
            programArchives.map(
                (program) => ({

                    id:
                        `program-${program.id}`,

                    recordType:
                        "PROGRAM",

                    referenceId:
                        `PRG-${String(
                            program.id
                        ).padStart(3, "0")}`,

                    description:
                        program.name,

                    fileName:
                        `${program.code} - ${program.name}`,

                    category:
                        "PROGRAM",

                    academicYear:
                        null,

                    semester:
                        null,

                    fileSize:
                        null,

                    filePath:
                        null,

                    status:
                        program.status,

                    archivedAt:
                        program.updatedAt ||

                        program.createdAt ||

                        null,

                    restoredAt:
                        null,

                    createdAt:
                        program.createdAt ||

                        null,

                    updatedAt:
                        program.updatedAt ||

                        null,

                    program

                })
            );


        return [

            ...archives,

            ...normalizedProgramArchives

        ];

    }, [
        archives,
        programArchives
    ]);


    // ============================================================
    // FILTER OPTIONS
    // ============================================================

    const academicYears = useMemo(() => {

        return [

            ...new Set(

                combinedRecords

                    .map(
                        (record) =>
                            record.academicYear
                    )

                    .filter(Boolean)

            )

        ]

            .sort()

            .reverse();

    }, [combinedRecords]);


    // ============================================================
    // FILTERED RECORDS
    // ============================================================

    const filteredRecords = useMemo(() => {

        const normalizedSearch =
            searchTerm
                .trim()
                .toLowerCase();


        return combinedRecords.filter(
            (record) => {

                const isProgram =
                    record.recordType ===
                    "PROGRAM";


                // ====================================================
                // SEARCH
                // ====================================================

                const matchesSearch =

                    !normalizedSearch ||

                    record.referenceId
                        ?.toLowerCase()
                        .includes(
                            normalizedSearch
                        ) ||

                    record.fileName
                        ?.toLowerCase()
                        .includes(
                            normalizedSearch
                        ) ||

                    record.description
                        ?.toLowerCase()
                        .includes(
                            normalizedSearch
                        ) ||

                    (
                        isProgram &&

                        (

                            record.program?.code
                                ?.toLowerCase()
                                .includes(
                                    normalizedSearch
                                ) ||

                            record.program?.name
                                ?.toLowerCase()
                                .includes(
                                    normalizedSearch
                                )

                        )

                    );


                // ====================================================
                // ACADEMIC YEAR
                //
                // Programs do not belong to a semester/year,
                // so selecting a specific academic year excludes
                // Program Archives.
                // ====================================================

                const matchesYear =

                    selectedYear === "ALL"

                        ? true

                        : record.academicYear ===
                        selectedYear;


                // ====================================================
                // CATEGORY
                // ====================================================

                const matchesCategory =

                    selectedCategory === "ALL"

                        ? true

                        : record.category ===
                        selectedCategory;


                // ====================================================
                // SEMESTER
                //
                // Programs do not belong to a semester.
                // ====================================================

                const matchesSemester =

                    selectedSemester === "ALL"

                        ? true

                        : record.semester ===
                        selectedSemester;


                // ====================================================
                // STATUS
                // ====================================================

                const matchesStatus =

                    selectedStatus === "ALL"

                        ? true

                        : record.status ===
                        selectedStatus;


                return (

                    matchesSearch &&

                    matchesYear &&

                    matchesCategory &&

                    matchesSemester &&

                    matchesStatus

                );

            }
        );

    }, [
        combinedRecords,
        searchTerm,
        selectedYear,
        selectedCategory,
        selectedSemester,
        selectedStatus
    ]);


    // ============================================================
    // PAGINATION
    // ============================================================

    const totalPages = Math.max(

        1,

        Math.ceil(

            filteredRecords.length /
            recordsPerPage

        )

    );


    const safeCurrentPage = Math.min(

        currentPage,

        totalPages

    );


    const visibleRecords =
        filteredRecords.slice(

            (safeCurrentPage - 1) *
            recordsPerPage,

            safeCurrentPage *
            recordsPerPage

        );


    const startRecord =

        filteredRecords.length === 0

            ? 0

            : (

                (safeCurrentPage - 1) *
                recordsPerPage

            ) + 1;


    const endRecord = Math.min(

        safeCurrentPage *
        recordsPerPage,

        filteredRecords.length

    );


    // ============================================================
    // STORAGE METRICS
    // ============================================================

    const totalFileSize = useMemo(() => {

        return archives.reduce(

            (total, record) =>

                total +

                (

                    Number(
                        record.fileSize
                    ) || 0

                ),

            0

        );

    }, [archives]);


    const formatStorageSize = (bytes) => {

        if (!bytes) {

            return "0 MB";

        }


        const mb =
            bytes /
            (1024 * 1024);


        if (mb < 1024) {

            return `${mb.toFixed(1)} MB`;

        }


        return `${(

            mb / 1024

        ).toFixed(2)} GB`;

    };


    // ============================================================
    // FILTER HANDLERS
    // ============================================================

    const handleSearchChange = (event) => {

        setSearchTerm(
            event.target.value
        );

        setCurrentPage(1);

    };


    const handleYearChange = (event) => {

        setSelectedYear(
            event.target.value
        );

        setCurrentPage(1);

    };


    const handleCategoryChange = (event) => {

        setSelectedCategory(
            event.target.value
        );

        setCurrentPage(1);

    };


    const handleSemesterChange = (event) => {

        setSelectedSemester(
            event.target.value
        );

        setCurrentPage(1);

    };


    const handleStatusChange = (event) => {

        setSelectedStatus(
            event.target.value
        );

        setCurrentPage(1);

    };


    // ============================================================
    // PAGINATION HANDLERS
    // ============================================================

    const handlePreviousPage = () => {

        setCurrentPage(

            (page) =>

                Math.max(
                    page - 1,
                    1
                )

        );

    };


    const handleNextPage = () => {

        setCurrentPage(

            (page) =>

                Math.min(
                    page + 1,
                    totalPages
                )

        );

    };


    // ============================================================
    // CATEGORY DISPLAY
    // ============================================================

    const getCategoryType = (category) => {

        if (
            category ===
            "MASTER_SCHEDULE"
        ) {

            return "SCHEDULE";

        }


        if (
            category ===
            "AUDIT_LOG"
        ) {

            return "AUDIT";

        }


        if (
            category ===
            "SEMESTER"
        ) {

            return "SEMESTER";

        }


        if (
            category ===
            "PROGRAM"
        ) {

            return "PROGRAM";

        }


        return "REPORT";

    };


    // ============================================================
    // SEMESTER DISPLAY
    // ============================================================

    const getSemesterLabel = (semester) => {

        return (

            SEMESTER_LABELS[
            semester
            ] ||

            semester ||

            "-"

        );

    };


    // ============================================================
    // FILE SIZE DISPLAY
    // ============================================================

    const formatFileSize = (fileSize) => {

        if (
            fileSize === null ||
            fileSize === undefined
        ) {

            return "—";

        }


        const bytes =
            Number(fileSize);


        if (!bytes) {

            return "0 B";

        }


        if (bytes < 1024) {

            return `${bytes} B`;

        }


        if (
            bytes <
            1024 * 1024
        ) {

            return `${(

                bytes / 1024

            ).toFixed(1)} KB`;

        }


        if (
            bytes <
            1024 *
            1024 *
            1024
        ) {

            return `${(

                bytes /
                (1024 * 1024)

            ).toFixed(1)} MB`;

        }


        return `${(

            bytes /
            (1024 * 1024 * 1024)

        ).toFixed(2)} GB`;

    };


    // ============================================================
    // RECORD ICON
    // ============================================================

    const getRecordIcon = (category) => {

        const type =
            getCategoryType(
                category
            );


        if (
            type === "SCHEDULE"
        ) {

            return (
                <Grid3X3 size={18} />
            );

        }


        if (
            type === "AUDIT"
        ) {

            return (
                <Table2 size={18} />
            );

        }


        if (
            type === "SEMESTER"
        ) {

            return (
                <CalendarDays
                    size={18}
                />
            );

        }


        if (
            type === "PROGRAM"
        ) {

            return (
                <GraduationCap
                    size={18}
                />
            );

        }


        return (
            <FileText
                size={18}
            />
        );

    };


    // ============================================================
    // VIEW ARCHIVE
    // ============================================================

    const handleView = async (record) => {

        // --------------------------------------------------------
        // PROGRAM ARCHIVE
        // --------------------------------------------------------

        if (
            record.recordType ===
            "PROGRAM"
        ) {

            setViewError("");

            setViewingArchive({

                type:
                    "PROGRAM",

                program:
                    record.program

            });

            return;

        }


        // --------------------------------------------------------
        // NORMAL FILE ARCHIVES
        // --------------------------------------------------------

        if (
            record.category !==
            "SEMESTER"
        ) {

            if (!record.filePath) {

                window.alert(

                    "This archive does not have a file attached yet."

                );

                return;

            }


            window.open(

                record.filePath,

                "_blank",

                "noopener,noreferrer"

            );

            return;

        }


        // --------------------------------------------------------
        // SEMESTER DATABASE ARCHIVE
        // --------------------------------------------------------

        try {

            setViewLoading(true);

            setViewError("");

            setViewingArchive(null);


            const response =
                await api(

                    `/archives/${record.id}`

                );


            const details =
                response;


            if (!details) {

                throw new Error(

                    "The archive details could not be found."

                );

            }


            if (

                !details.archive &&

                !details.academicPeriod &&

                !details.curriculums &&

                !details.sections &&

                !details.schedules

            ) {

                throw new Error(

                    "The server returned an invalid archive response."

                );

            }


            setViewingArchive(

                details

            );

        } catch (err) {

            console.error(

                "Failed to load archive details:",

                err

            );


            setViewError(

                err.message ||

                "Failed to load the archived semester records."

            );

        } finally {

            setViewLoading(false);

        }

    };


    // ============================================================
    // CLOSE ARCHIVE VIEWER
    // ============================================================

    const closeArchiveViewer = () => {

        setViewingArchive(null);

        setViewError("");

    };


    // ============================================================
    // DOWNLOAD
    // ============================================================


    const handleDownload = async (record) => {
        if (record.recordType === "PROGRAM") {
            window.alert(
                "Program Archives are stored directly in the system and do not have downloadable archive files."
            );
            return;
        }

        try {
            const blob = await downloadArchive(record.id);

            const url = window.URL.createObjectURL(blob);

            const link = document.createElement("a");

            link.href = url;
            link.download = record.fileName || "archive.zip";

            document.body.appendChild(link);
            link.click();

            document.body.removeChild(link);

            setTimeout(() => {
                window.URL.revokeObjectURL(url);
            }, 1000);

        } catch (error) {
            console.error("Archive download error:", error);

            window.alert(
                error.message || "Failed to download archive."
            );
        }
    };



    // ============================================================
    // RESTORE
    // ============================================================

    const handleRestore = async (record) => {

        const displayName =

            record.recordType ===
                "PROGRAM"

                ? record.program?.name ||

                record.fileName ||

                "this program"

                : record.fileName;


        const confirmed =
            window.confirm(

                `Restore "${displayName}" from the archive?`

            );


        if (!confirmed) {

            return;

        }


        try {

            setActionLoading(

                `restore-${record.id}`

            );


            // ====================================================
            // PROGRAM RESTORE
            // ====================================================

            if (
                record.recordType ===
                "PROGRAM"
            ) {

                await restoreProgram(

                    record.program.id

                );

            }

            // ====================================================
            // NORMAL / SEMESTER ARCHIVE RESTORE
            // ====================================================

            else {

                await api(

                    `/archives/${record.id}/restore`,

                    {

                        method: "PATCH"

                    }

                );

            }


            await loadArchives();


            setCurrentPage(1);


            window.alert(

                `"${displayName}" has been restored.`

            );

        } catch (err) {

            console.error(

                "Failed to restore archive:",

                err

            );


            window.alert(

                err.message ||

                "Failed to restore archive."

            );

        } finally {

            setActionLoading(null);

        }

    };


    // ============================================================
    // ARCHIVE VIEWER DATA
    // ============================================================

    const isProgramViewer =
        viewingArchive?.type ===
        "PROGRAM";


    const programRecord =
        viewingArchive?.program ||
        null;


    const archiveRecord =
        viewingArchive?.archive ||
        null;


    const academicPeriod =
        viewingArchive?.academicPeriod ||
        null;


    const curriculums =
        viewingArchive?.curriculums ||
        [];


    const sections =
        viewingArchive?.sections ||
        [];


    const schedules =
        viewingArchive?.schedules ||
        [];


    // ============================================================
    // ARCHIVE COUNTS
    // ============================================================

    const curriculumCourseCount =
        curriculums.reduce(

            (total, curriculum) =>

                total +

                (
                    curriculum
                        .curriculumCourses
                        ?.length || 0
                ),

            0

        );


    const scheduleCount =
        schedules.length;


    // ============================================================
    // SECTION SCHEDULE COUNT
    // ============================================================

    const getSectionScheduleCount =
        (sectionId) => {

            return schedules.filter(

                (schedule) =>

                    schedule.sectionId ===
                    sectionId

            ).length;

        };


    // ============================================================
    // SCHEDULE ROWS
    // ============================================================

    const scheduleRows = useMemo(() => {

        return schedules

            .map((schedule) => ({

                ...schedule,

                section:
                    schedule.section ||

                    sections.find(

                        (section) =>

                            section.id ===
                            schedule.sectionId

                    )

            }))

            .sort((a, b) => {

                const dayDifference =

                    (

                        DAY_ORDER[
                        a.day
                        ] || 99

                    ) -

                    (

                        DAY_ORDER[
                        b.day
                        ] || 99

                    );


                if (
                    dayDifference !== 0
                ) {

                    return dayDifference;

                }


                return String(

                    a.startTime ||
                    ""

                ).localeCompare(

                    String(

                        b.startTime ||
                        ""

                    )

                );

            });

    }, [
        schedules,
        sections
    ]);


    // ============================================================
    // DATE FORMAT
    // ============================================================

    const formatDate = (value) => {

        if (!value) {

            return "—";

        }


        const date =
            new Date(value);


        if (
            Number.isNaN(
                date.getTime()
            )
        ) {

            return String(value);

        }


        return date.toLocaleDateString(

            "en-US",

            {

                year: "numeric",

                month: "short",

                day: "numeric"

            }

        );

    };


    // ============================================================
    // DAY LABEL
    // ============================================================

    const getDayLabel = (day) => {

        return (

            DAY_LABELS[day] ||

            day ||

            "—"

        );

    };


    // ============================================================
    // COURSE HELPERS
    // ============================================================

    const getCourseName = (course) => {

        if (!course) {

            return "—";

        }


        return (

            course.name ||

            course.title ||

            course.code ||

            "—"

        );

    };


    const getCourseCode = (course) => {

        if (!course) {

            return "—";

        }


        return (

            course.code ||

            course.courseCode ||

            "—"

        );

    };


    // ============================================================
    // FACULTY HELPER
    // ============================================================

    const getFacultyName = (faculty) => {

        if (!faculty) {

            return "Unassigned";

        }


        return (

            faculty.name ||

            faculty.email ||

            "—"

        );

    };


    // ============================================================
    // ROOM HELPER
    // ============================================================

    const getRoomName = (room) => {

        if (!room) {

            return "Unassigned";

        }


        return room.name || "—";

    };


    // ============================================================
    // RENDER
    // ============================================================

    return (

        <div className="archives-page">

            {/* ====================================================
                TOP SECTION
            ==================================================== */}

            <div className="archives-top-grid">

                <section className="archives-hero">

                    <div className="archives-hero-content">

                        <div className="archives-hero-label">

                            <ShieldCheck size={16} />

                            INSTITUTIONAL VAULT ACTIVE

                        </div>


                        <h1>
                            Secure Records Repository
                        </h1>


                        <p>

                            Archived schedules, reports,
                            programs, semester records,
                            and institutional records are
                            preserved here for historical
                            reference and academic auditing.

                        </p>

                    </div>


                    <Archive

                        className="archives-hero-watermark"

                        size={190}

                    />

                </section>


                <section className="archives-storage-card">

                    <div className="archives-card-label">

                        STORAGE METRICS

                    </div>


                    <div className="archives-storage-title-row">

                        <span>
                            Archived Data
                        </span>

                        <strong>

                            {
                                formatStorageSize(
                                    totalFileSize
                                )
                            }

                        </strong>

                    </div>


                    <div className="archives-progress">

                        <div

                            className="archives-progress-value"

                            style={{
                                width: "0%"
                            }}

                        />

                    </div>


                    <div className="archives-metrics">

                        <div className="archives-metric">

                            <span>
                                Archived Items
                            </span>

                            <strong>
                                {combinedRecords.length}
                            </strong>

                        </div>


                        <div className="archives-metric">

                            <span>
                                Current View
                            </span>

                            <strong>
                                {
                                    filteredRecords.length
                                }
                            </strong>

                        </div>

                    </div>

                </section>

            </div>


            {/* ====================================================
                SEARCH / FILTER BAR
            ==================================================== */}

            <section className="archives-filter-card">

                <div className="archives-search">

                    <Search size={19} />

                    <input

                        type="text"

                        placeholder="Search by Reference ID, Program, or File Name..."

                        value={searchTerm}

                        onChange={
                            handleSearchChange
                        }

                    />

                </div>


                <label className="archives-filter-field">

                    <span>
                        ACADEMIC YEAR
                    </span>


                    <select

                        value={selectedYear}

                        onChange={
                            handleYearChange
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


                <label className="archives-filter-field">

                    <span>
                        CATEGORY
                    </span>


                    <select

                        value={
                            selectedCategory
                        }

                        onChange={
                            handleCategoryChange
                        }

                    >

                        {Object.entries(
                            CATEGORY_LABELS
                        ).map(
                            ([value, label]) => (

                                <option
                                    key={value}
                                    value={value}
                                >

                                    {label}

                                </option>

                            )
                        )}

                    </select>

                </label>


                <button

                    type="button"

                    className="archives-more-filters"

                    onClick={() =>
                        setShowMoreFilters(
                            (value) =>
                                !value
                        )
                    }

                >

                    <Filter size={17} />

                    {
                        showMoreFilters
                            ? "Hide Filters"
                            : "More Filters"
                    }

                </button>


                {showMoreFilters && (

                    <>

                        <label className="archives-filter-field">

                            <span>
                                SEMESTER
                            </span>


                            <select

                                value={
                                    selectedSemester
                                }

                                onChange={
                                    handleSemesterChange
                                }

                            >

                                {Object.entries(
                                    SEMESTER_LABELS
                                ).map(
                                    ([value, label]) => (

                                        <option
                                            key={value}
                                            value={value}
                                        >

                                            {label}

                                        </option>

                                    )
                                )}

                            </select>

                        </label>


                        <label className="archives-filter-field">

                            <span>
                                STATUS
                            </span>


                            <select

                                value={
                                    selectedStatus
                                }

                                onChange={
                                    handleStatusChange
                                }

                            >

                                {Object.entries(
                                    STATUS_LABELS
                                ).map(
                                    ([value, label]) => (

                                        <option
                                            key={value}
                                            value={value}
                                        >

                                            {label}

                                        </option>

                                    )
                                )}

                            </select>

                        </label>

                    </>

                )}

            </section>


            {/* ====================================================
                ERROR
            ==================================================== */}

            {error && (

                <div className="archives-error">

                    <strong>
                        Unable to load archives
                    </strong>

                    <span>
                        {error}
                    </span>

                    <button
                        type="button"
                        onClick={loadArchives}
                    >
                        Retry
                    </button>

                </div>

            )}


            {/* ====================================================
                ARCHIVE TABLE
            ==================================================== */}

            <section className="archives-table-card">

                <div className="archives-table-wrapper">

                    <table className="archives-table">

                        <thead>

                            <tr>

                                <th className="archives-checkbox-column">

                                    <input
                                        type="checkbox"
                                        aria-label="Select all records"
                                    />

                                </th>

                                <th>
                                    REFERENCE ID
                                </th>

                                <th>
                                    DESCRIPTION/FILE NAME
                                </th>

                                <th>
                                    ACADEMIC PERIOD
                                </th>

                                <th>
                                    FILE SIZE
                                </th>

                                <th>
                                    STATUS
                                </th>

                                <th className="archives-actions-column">
                                    ACTIONS
                                </th>

                            </tr>

                        </thead>


                        <tbody>

                            {loading ? (

                                <tr>

                                    <td
                                        colSpan="7"
                                        className="archives-empty"
                                    >

                                        <Archive size={32} />

                                        <strong>
                                            Loading archived records...
                                        </strong>

                                        <span>
                                            Retrieving records from the archive.
                                        </span>

                                    </td>

                                </tr>

                            ) : visibleRecords.length === 0 ? (

                                <tr>

                                    <td
                                        colSpan="7"
                                        className="archives-empty"
                                    >

                                        <Archive size={32} />

                                        <strong>
                                            No archived records found
                                        </strong>

                                        <span>
                                            Try changing your search or filters.
                                        </span>

                                    </td>

                                </tr>

                            ) : (

                                visibleRecords.map(
                                    (record) => (

                                        <tr
                                            key={record.id}
                                        >

                                            <td className="archives-checkbox-column">

                                                <input
                                                    type="checkbox"
                                                    aria-label={`Select ${record.fileName ||
                                                        record.description
                                                        }`}
                                                />

                                            </td>


                                            <td>

                                                <div className="archives-reference">

                                                    {
                                                        record.referenceId
                                                    }

                                                </div>

                                            </td>


                                            <td>

                                                <div className="archives-file">

                                                    <span className="archives-file-icon">

                                                        {
                                                            getRecordIcon(
                                                                record.category
                                                            )
                                                        }

                                                    </span>


                                                    <span>

                                                        {
                                                            record.description ||
                                                            record.fileName
                                                        }

                                                    </span>

                                                </div>


                                                <div className="archives-file-name">

                                                    {
                                                        record.fileName
                                                    }

                                                </div>

                                            </td>


                                            <td>

                                                {record.recordType ===
                                                    "PROGRAM" ? (

                                                    <div className="archives-period">

                                                        <span>
                                                            PROGRAM
                                                        </span>

                                                        <span>
                                                            —
                                                        </span>

                                                    </div>

                                                ) : (

                                                    <div className="archives-period">

                                                        <span>

                                                            AY{" "}

                                                            {
                                                                record.academicYear
                                                            },

                                                        </span>

                                                        <span>

                                                            {
                                                                getSemesterLabel(
                                                                    record.semester
                                                                )
                                                            }

                                                        </span>

                                                    </div>

                                                )}

                                            </td>


                                            <td>

                                                <div className="archives-size">

                                                    <strong>

                                                        {
                                                            record.recordType ===
                                                                "PROGRAM"

                                                                ? "—"

                                                                : formatFileSize(
                                                                    record.fileSize
                                                                )
                                                        }

                                                    </strong>

                                                    <span>
                                                        10-YEAR RETENTION
                                                    </span>

                                                </div>

                                            </td>


                                            <td>

                                                <span className="archives-status">

                                                    {
                                                        record.status
                                                    }

                                                </span>

                                            </td>


                                            <td>

                                                <div className="archives-actions">

                                                    <button

                                                        type="button"

                                                        title="View record"

                                                        aria-label={`View ${record.fileName ||
                                                            record.description
                                                            }`}

                                                        onClick={() =>
                                                            handleView(
                                                                record
                                                            )
                                                        }

                                                    >

                                                        <Eye size={18} />

                                                    </button>


                                                    <button

                                                        type="button"

                                                        title={
                                                            record.recordType ===
                                                                "PROGRAM"

                                                                ? "Program archives do not have downloadable files"

                                                                : "Download record"
                                                        }

                                                        aria-label={
                                                            record.recordType ===
                                                                "PROGRAM"

                                                                ? "Program archives do not have downloadable files"

                                                                : `Download ${record.fileName
                                                                }`
                                                        }

                                                        onClick={() =>
                                                            handleDownload(
                                                                record
                                                            )
                                                        }

                                                    >

                                                        <Download size={17} />

                                                    </button>


                                                    {record.status ===
                                                        "ARCHIVED" ? (

                                                        <button

                                                            type="button"

                                                            title="Restore record"

                                                            aria-label={`Restore ${record.fileName ||
                                                                record.description
                                                                }`}

                                                            onClick={() =>
                                                                handleRestore(
                                                                    record
                                                                )
                                                            }

                                                            disabled={

                                                                actionLoading ===
                                                                `restore-${record.id}`

                                                            }

                                                        >

                                                            <RotateCcw size={17} />

                                                        </button>

                                                    ) : (

                                                        <button

                                                            type="button"

                                                            className="is-disabled"

                                                            title="Record already restored"

                                                            aria-label="Record already restored"

                                                            disabled

                                                        >

                                                            <Lock size={17} />

                                                        </button>

                                                    )}

                                                </div>

                                            </td>

                                        </tr>

                                    )

                                )

                            )}

                        </tbody>

                    </table>

                </div>


                {/* =================================================
                    TABLE FOOTER
                ================================================= */}

                <div className="archives-table-footer">

                    <div className="archives-footer-info">

                        <strong>

                            Showing{" "}

                            {startRecord}-

                            {endRecord}

                        </strong>

                        <span>

                            of{" "}

                            {filteredRecords.length}

                            {" "}

                            records

                        </span>

                        <span className="archives-footer-divider" />

                        <ShieldCheck size={15} />

                        <strong>
                            Data Preservation Policy: Active
                        </strong>

                    </div>


                    <div className="archives-pagination">

                        <button

                            type="button"

                            onClick={
                                handlePreviousPage
                            }

                            disabled={
                                safeCurrentPage === 1
                            }

                            aria-label="Previous page"

                        >

                            <ChevronLeft size={17} />

                        </button>


                        {Array.from(

                            {
                                length:
                                    totalPages
                            },

                            (_, index) =>
                                index + 1

                        ).map(

                            (page) => (

                                <button

                                    key={page}

                                    type="button"

                                    className={
                                        page ===
                                            safeCurrentPage
                                            ? "active"
                                            : ""
                                    }

                                    onClick={() =>
                                        setCurrentPage(
                                            page
                                        )
                                    }

                                >

                                    {page}

                                </button>

                            )

                        )}


                        <button

                            type="button"

                            onClick={
                                handleNextPage
                            }

                            disabled={
                                safeCurrentPage ===
                                totalPages
                            }

                            aria-label="Next page"

                        >

                            <ChevronRight size={17} />

                        </button>

                    </div>

                </div>

            </section>


            {/* ====================================================
                PRESERVATION NOTE
            ==================================================== */}

            <div className="archives-preservation-note">

                <CalendarDays size={16} />

                <span>

                    Archived records are retained according
                    to the institution's data preservation
                    policy.

                </span>

                <button

                    type="button"

                    onClick={() =>
                        window.alert(

                            "The archive retention policy will be connected to the system settings."

                        )
                    }

                >

                    View Retention Policy

                </button>

            </div>


            {/* ====================================================
                VIEW LOADING
            ==================================================== */}

            {viewLoading && createPortal(
                <div className="archives-view-backdrop">
                    <div className="archives-view-loading">

                        <CalendarDays size={30} />

                        <strong>
                            Loading Semester Archive
                        </strong>

                        <span>
                            Retrieving archived curriculum,
                            sections, and schedules...
                        </span>

                    </div>
                </div>,
                document.body

            )}


            {/* ====================================================
                VIEW ERROR
            ==================================================== */}

            {viewError && !viewLoading && (

                <div

                    className="archives-view-backdrop"

                    onMouseDown={(event) => {

                        if (
                            event.target ===
                            event.currentTarget
                        ) {

                            setViewError("");

                        }

                    }}

                >

                    <div className="archives-view-error">

                        <strong>
                            Unable to Load Archive
                        </strong>

                        <span>
                            {viewError}
                        </span>

                        <button

                            type="button"

                            onClick={() =>
                                setViewError("")
                            }

                            style={{
                                marginTop: "16px",
                                padding: "8px 16px",
                                border: "1px solid #b98b8b",
                                borderRadius: "6px",
                                background: "white",
                                color: "#6d2929",
                                fontSize: "11px",
                                fontWeight: 700,
                                cursor: "pointer"
                            }}

                        >

                            Close

                        </button>

                    </div>

                </div>

            )}


            {/* ====================================================
                PROGRAM ARCHIVE VIEWER
            ==================================================== */}

            {isProgramViewer &&
                !viewLoading &&
                createPortal(
                    <div className="archives-view-backdrop">

                        <div

                            className="archives-view-modal"

                            role="dialog"

                            aria-modal="true"

                            aria-labelledby="program-archive-view-title"

                        >

                            {/* ========================================
                            PROGRAM MODAL HEADER
                        ======================================== */}

                            <div className="archives-view-modal-header">

                                <div className="archives-view-modal-title-row">

                                    <div className="archives-view-modal-title">

                                        <div className="archives-view-modal-title-icon">

                                            <GraduationCap size={21} />

                                        </div>


                                        <div className="archives-view-modal-title-text">

                                            <h2 id="program-archive-view-title">

                                                Program Archive

                                            </h2>

                                            <p>

                                                Historical program information
                                                preserved in the institutional vault.

                                            </p>

                                        </div>

                                    </div>


                                    <button

                                        type="button"

                                        className="archives-view-modal-close"

                                        onClick={
                                            closeArchiveViewer
                                        }

                                        title="Close program archive viewer"

                                        aria-label="Close program archive viewer"

                                    >

                                        <X size={19} />

                                    </button>

                                </div>


                                <div className="archives-view-modal-meta">

                                    <div className="archives-view-modal-meta-item">

                                        <strong>
                                            Reference:
                                        </strong>

                                        PRG-

                                        {String(
                                            programRecord?.id
                                        ).padStart(
                                            3,
                                            "0"
                                        )}

                                    </div>


                                    <div className="archives-view-modal-meta-item">

                                        <strong>
                                            Program Code:
                                        </strong>

                                        {
                                            programRecord?.code ||
                                            "—"
                                        }

                                    </div>


                                    <div className="archives-view-modal-meta-item">

                                        <strong>
                                            Status:
                                        </strong>

                                        {
                                            programRecord?.status ||
                                            "ARCHIVED"
                                        }

                                    </div>


                                    <div className="archives-view-modal-meta-item">

                                        <strong>
                                            Archived:
                                        </strong>

                                        {
                                            formatDate(
                                                programRecord?.updatedAt
                                            )
                                        }

                                    </div>

                                </div>

                            </div>


                            {/* ========================================
                            PROGRAM MODAL BODY
                        ======================================== */}

                            <div className="archives-view-modal-body">

                                <div className="archives-view-summary">

                                    <div className="archives-view-summary-card">

                                        <span>
                                            PROGRAM CODE
                                        </span>

                                        <strong>

                                            {
                                                programRecord?.code ||
                                                "—"
                                            }

                                        </strong>

                                    </div>


                                    <div className="archives-view-summary-card">

                                        <span>
                                            STATUS
                                        </span>

                                        <strong>

                                            {
                                                programRecord?.status ||
                                                "ARCHIVED"
                                            }

                                        </strong>

                                    </div>


                                    <div className="archives-view-summary-card">

                                        <span>
                                            CURRICULA
                                        </span>

                                        <strong>

                                            {
                                                programRecord?._count
                                                    ?.curricula ??
                                                0
                                            }

                                        </strong>

                                    </div>


                                    <div className="archives-view-summary-card">

                                        <span>
                                            SECTIONS
                                        </span>

                                        <strong>

                                            {
                                                programRecord?._count
                                                    ?.sections ??
                                                0
                                            }

                                        </strong>

                                    </div>

                                </div>


                                {/* ====================================
                                PROGRAM INFORMATION
                            ==================================== */}

                                <section className="archives-view-section">

                                    <div className="archives-view-section-header">

                                        <div className="archives-view-section-title">

                                            <GraduationCap size={17} />

                                            Program Information

                                        </div>

                                    </div>


                                    <div

                                        style={{
                                            display: "grid",
                                            gridTemplateColumns:
                                                "repeat(2, minmax(0, 1fr))",
                                            gap: "12px"
                                        }}

                                    >

                                        <div

                                            style={{
                                                padding: "16px",
                                                border: "1px solid #e3e7ed",
                                                borderRadius: "8px",
                                                background: "#fafbfc"
                                            }}

                                        >

                                            <div

                                                style={{
                                                    display: "flex",
                                                    alignItems: "center",
                                                    gap: "8px",
                                                    marginBottom: "8px",
                                                    color: "#6b7280",
                                                    fontSize: "11px",
                                                    fontWeight: 700,
                                                    textTransform: "uppercase"
                                                }}

                                            >

                                                <FileText size={14} />

                                                Program Name

                                            </div>


                                            <strong

                                                style={{
                                                    display: "block",
                                                    color: "#1f2937",
                                                    fontSize: "15px"
                                                }}

                                            >

                                                {
                                                    programRecord?.name ||
                                                    "—"
                                                }

                                            </strong>

                                        </div>


                                        <div

                                            style={{
                                                padding: "16px",
                                                border: "1px solid #e3e7ed",
                                                borderRadius: "8px",
                                                background: "#fafbfc"
                                            }}

                                        >

                                            <div

                                                style={{
                                                    display: "flex",
                                                    alignItems: "center",
                                                    gap: "8px",
                                                    marginBottom: "8px",
                                                    color: "#6b7280",
                                                    fontSize: "11px",
                                                    fontWeight: 700,
                                                    textTransform: "uppercase"
                                                }}

                                            >

                                                <Hash size={14} />

                                                Program Code

                                            </div>


                                            <strong

                                                style={{
                                                    display: "block",
                                                    color: "#1f2937",
                                                    fontSize: "15px"
                                                }}

                                            >

                                                {
                                                    programRecord?.code ||
                                                    "—"
                                                }

                                            </strong>

                                        </div>


                                        <div

                                            style={{
                                                padding: "16px",
                                                border: "1px solid #e3e7ed",
                                                borderRadius: "8px",
                                                background: "#fafbfc"
                                            }}

                                        >

                                            <div

                                                style={{
                                                    display: "flex",
                                                    alignItems: "center",
                                                    gap: "8px",
                                                    marginBottom: "8px",
                                                    color: "#6b7280",
                                                    fontSize: "11px",
                                                    fontWeight: 700,
                                                    textTransform: "uppercase"
                                                }}

                                            >

                                                <Activity size={14} />

                                                Status

                                            </div>


                                            <strong

                                                style={{
                                                    display: "block",
                                                    color: "#1f2937",
                                                    fontSize: "15px"
                                                }}

                                            >

                                                {
                                                    programRecord?.status ||
                                                    "ARCHIVED"
                                                }

                                            </strong>

                                        </div>


                                        <div

                                            style={{
                                                padding: "16px",
                                                border: "1px solid #e3e7ed",
                                                borderRadius: "8px",
                                                background: "#fafbfc"
                                            }}

                                        >

                                            <div

                                                style={{
                                                    display: "flex",
                                                    alignItems: "center",
                                                    gap: "8px",
                                                    marginBottom: "8px",
                                                    color: "#6b7280",
                                                    fontSize: "11px",
                                                    fontWeight: 700,
                                                    textTransform: "uppercase"
                                                }}

                                            >

                                                <CalendarDays size={14} />

                                                Created Date

                                            </div>


                                            <strong

                                                style={{
                                                    display: "block",
                                                    color: "#1f2937",
                                                    fontSize: "15px"
                                                }}

                                            >

                                                {
                                                    formatDate(
                                                        programRecord?.createdAt
                                                    )
                                                }

                                            </strong>

                                        </div>


                                        <div

                                            style={{
                                                padding: "16px",
                                                border: "1px solid #e3e7ed",
                                                borderRadius: "8px",
                                                background: "#fafbfc"
                                            }}

                                        >

                                            <div

                                                style={{
                                                    display: "flex",
                                                    alignItems: "center",
                                                    gap: "8px",
                                                    marginBottom: "8px",
                                                    color: "#6b7280",
                                                    fontSize: "11px",
                                                    fontWeight: 700,
                                                    textTransform: "uppercase"
                                                }}

                                            >

                                                <CalendarDays size={14} />

                                                Last Updated

                                            </div>


                                            <strong

                                                style={{
                                                    display: "block",
                                                    color: "#1f2937",
                                                    fontSize: "15px"
                                                }}

                                            >

                                                {
                                                    formatDate(
                                                        programRecord?.updatedAt
                                                    )
                                                }

                                            </strong>

                                        </div>


                                        <div

                                            style={{
                                                padding: "16px",
                                                border: "1px solid #e3e7ed",
                                                borderRadius: "8px",
                                                background: "#fafbfc"
                                            }}

                                        >

                                            <div

                                                style={{
                                                    display: "flex",
                                                    alignItems: "center",
                                                    gap: "8px",
                                                    marginBottom: "8px",
                                                    color: "#6b7280",
                                                    fontSize: "11px",
                                                    fontWeight: 700,
                                                    textTransform: "uppercase"
                                                }}

                                            >

                                                <Users size={14} />

                                                Assigned Users

                                            </div>


                                            <strong

                                                style={{
                                                    display: "block",
                                                    color: "#1f2937",
                                                    fontSize: "15px"
                                                }}

                                            >

                                                {
                                                    programRecord?._count
                                                        ?.users ??
                                                    0
                                                }

                                            </strong>

                                        </div>

                                    </div>

                                </section>


                                {/* ====================================
                                PROGRAM RELATIONSHIP SUMMARY
                            ==================================== */}

                                <section className="archives-view-section">

                                    <div className="archives-view-section-header">

                                        <div className="archives-view-section-title">

                                            <BookOpen size={17} />

                                            Archived Program Scope

                                        </div>

                                    </div>


                                    <div className="archives-view-table-wrapper">

                                        <table className="archives-view-table">

                                            <thead>

                                                <tr>

                                                    <th>
                                                        RECORD TYPE
                                                    </th>

                                                    <th>
                                                        COUNT
                                                    </th>

                                                    <th>
                                                        DESCRIPTION
                                                    </th>

                                                </tr>

                                            </thead>


                                            <tbody>

                                                <tr>

                                                    <td>

                                                        <strong>
                                                            Curricula
                                                        </strong>

                                                    </td>

                                                    <td>

                                                        {
                                                            programRecord?._count
                                                                ?.curricula ??
                                                            0
                                                        }

                                                    </td>

                                                    <td>

                                                        Curriculum records
                                                        associated with this
                                                        program.

                                                    </td>

                                                </tr>


                                                <tr>

                                                    <td>

                                                        <strong>
                                                            Sections
                                                        </strong>

                                                    </td>

                                                    <td>

                                                        {
                                                            programRecord?._count
                                                                ?.sections ??
                                                            0
                                                        }

                                                    </td>

                                                    <td>

                                                        Section records
                                                        associated with this
                                                        program.

                                                    </td>

                                                </tr>


                                                <tr>

                                                    <td>

                                                        <strong>
                                                            Assigned Users
                                                        </strong>

                                                    </td>

                                                    <td>

                                                        {
                                                            programRecord?._count
                                                                ?.users ??
                                                            0
                                                        }

                                                    </td>

                                                    <td>

                                                        Users currently assigned
                                                        to this program.

                                                    </td>

                                                </tr>

                                            </tbody>

                                        </table>

                                    </div>

                                </section>

                            </div>

                        </div>

                    </div>,
                    document.body
                )}


            {/* ====================================================
                SEMESTER ARCHIVE VIEWER
            ==================================================== */}

            {viewingArchive &&
                !isProgramViewer &&
                !viewLoading &&
                createPortal(

                    <div
                        className="archives-view-backdrop"

                        onMouseDown={(event) => {

                            if (
                                event.target ===
                                event.currentTarget
                            ) {

                                closeArchiveViewer();

                            }

                        }}

                    >

                        <div

                            className="archives-view-modal"

                            role="dialog"

                            aria-modal="true"

                            aria-labelledby="archive-view-title"

                        >

                            {/* ========================================
                            MODAL HEADER
                        ======================================== */}

                            <div className="archives-view-modal-header">

                                <div className="archives-view-modal-title-row">

                                    <div className="archives-view-modal-title">

                                        <div className="archives-view-modal-title-icon">

                                            <CalendarDays size={21} />

                                        </div>


                                        <div className="archives-view-modal-title-text">

                                            <h2 id="archive-view-title">
                                                Semester Archive
                                            </h2>

                                            <p>

                                                Historical academic
                                                records preserved in
                                                the institutional vault.

                                            </p>

                                        </div>

                                    </div>


                                    <button

                                        type="button"

                                        className="archives-view-modal-close"

                                        onClick={
                                            closeArchiveViewer
                                        }

                                        title="Close archive viewer"

                                        aria-label="Close archive viewer"

                                    >

                                        <X size={19} />

                                    </button>

                                </div>


                                <div className="archives-view-modal-meta">

                                    <div className="archives-view-modal-meta-item">

                                        <strong>
                                            Reference:
                                        </strong>

                                        {
                                            archiveRecord?.referenceId ||
                                            viewingArchive.referenceId ||
                                            "—"
                                        }

                                    </div>


                                    <div className="archives-view-modal-meta-item">

                                        <strong>
                                            Academic Year:
                                        </strong>

                                        {
                                            archiveRecord?.academicYear ||
                                            viewingArchive.academicYear ||
                                            academicPeriod?.schoolYear ||
                                            "—"
                                        }

                                    </div>


                                    <div className="archives-view-modal-meta-item">

                                        <strong>
                                            Semester:
                                        </strong>

                                        {
                                            getSemesterLabel(

                                                archiveRecord?.semester ||

                                                viewingArchive.semester ||

                                                academicPeriod?.semester

                                            )
                                        }

                                    </div>


                                    <div className="archives-view-modal-meta-item">

                                        <strong>
                                            Status:
                                        </strong>

                                        {
                                            archiveRecord?.status ||
                                            viewingArchive.status ||
                                            "ARCHIVED"
                                        }

                                    </div>


                                    <div className="archives-view-modal-meta-item">

                                        <strong>
                                            Archived:
                                        </strong>

                                        {
                                            formatDate(

                                                archiveRecord?.archivedAt ||

                                                viewingArchive.archivedAt

                                            )
                                        }

                                    </div>

                                </div>

                            </div>


                            {/* ========================================
                            MODAL BODY
                        ======================================== */}

                            <div className="archives-view-modal-body">

                                {/* ====================================
                                SUMMARY
                            ==================================== */}

                                <div className="archives-view-summary">

                                    <div className="archives-view-summary-card">

                                        <span>
                                            CURRICULA
                                        </span>

                                        <strong>
                                            {curriculums.length}
                                        </strong>

                                    </div>


                                    <div className="archives-view-summary-card">

                                        <span>
                                            CURRICULUM COURSES
                                        </span>

                                        <strong>
                                            {curriculumCourseCount}
                                        </strong>

                                    </div>


                                    <div className="archives-view-summary-card">

                                        <span>
                                            SECTIONS
                                        </span>

                                        <strong>
                                            {sections.length}
                                        </strong>

                                    </div>


                                    <div className="archives-view-summary-card">

                                        <span>
                                            SCHEDULES
                                        </span>

                                        <strong>
                                            {scheduleCount}
                                        </strong>

                                    </div>

                                </div>


                                {/* ====================================
                                CURRICULUM
                            ==================================== */}

                                <section className="archives-view-section">

                                    <div className="archives-view-section-header">

                                        <div className="archives-view-section-title">

                                            <BookOpen size={17} />

                                            Curriculum

                                        </div>


                                        <span className="archives-view-section-count">

                                            {curriculums.length}

                                            {" "}

                                            curriculum

                                            {curriculums.length === 1
                                                ? ""
                                                : "s"}

                                        </span>

                                    </div>


                                    {curriculums.length === 0 ? (

                                        <div className="archives-view-table-wrapper">

                                            <div className="archives-view-empty">

                                                <strong>
                                                    No curriculum records
                                                </strong>

                                                This semester archive
                                                does not contain any
                                                curriculum records.

                                            </div>

                                        </div>

                                    ) : (

                                        curriculums.map(
                                            (curriculum) => (

                                                <div

                                                    className="archives-view-table-wrapper"

                                                    key={
                                                        curriculum.id
                                                    }

                                                    style={{
                                                        marginBottom: "12px"
                                                    }}

                                                >

                                                    <table className="archives-view-table">

                                                        <thead>

                                                            <tr>

                                                                <th>
                                                                    YEAR
                                                                </th>

                                                                <th>
                                                                    SEMESTER
                                                                </th>

                                                                <th>
                                                                    COURSE CODE
                                                                </th>

                                                                <th>
                                                                    COURSE
                                                                </th>

                                                                <th>
                                                                    UNITS
                                                                </th>

                                                                <th>
                                                                    LEC
                                                                </th>

                                                                <th>
                                                                    LAB
                                                                </th>

                                                            </tr>

                                                        </thead>


                                                        <tbody>

                                                            {

                                                                (
                                                                    curriculum
                                                                        .curriculumCourses ||
                                                                    []
                                                                ).length === 0 ? (

                                                                    <tr>

                                                                        <td

                                                                            colSpan="7"

                                                                            className="archives-view-empty"

                                                                        >

                                                                            No courses
                                                                            recorded
                                                                            for this
                                                                            curriculum.

                                                                        </td>

                                                                    </tr>

                                                                ) : (

                                                                    curriculum
                                                                        .curriculumCourses
                                                                        .map(
                                                                            (
                                                                                curriculumCourse
                                                                            ) => (

                                                                                <tr
                                                                                    key={
                                                                                        curriculumCourse.id
                                                                                    }
                                                                                >

                                                                                    <td>

                                                                                        <strong>

                                                                                            {
                                                                                                curriculumCourse.yearLevel ??
                                                                                                "—"
                                                                                            }

                                                                                        </strong>

                                                                                    </td>


                                                                                    <td>

                                                                                        {
                                                                                            getSemesterLabel(
                                                                                                curriculumCourse.semester
                                                                                            )
                                                                                        }

                                                                                    </td>


                                                                                    <td>

                                                                                        <strong>

                                                                                            {
                                                                                                getCourseCode(
                                                                                                    curriculumCourse.course
                                                                                                )
                                                                                            }

                                                                                        </strong>

                                                                                    </td>


                                                                                    <td>

                                                                                        {
                                                                                            getCourseName(
                                                                                                curriculumCourse.course
                                                                                            )
                                                                                        }

                                                                                    </td>


                                                                                    <td>

                                                                                        {
                                                                                            curriculumCourse.course?.units ??
                                                                                            "—"
                                                                                        }

                                                                                    </td>


                                                                                    <td>

                                                                                        {
                                                                                            curriculumCourse.course?.lectureHours ??
                                                                                            "—"
                                                                                        }

                                                                                    </td>


                                                                                    <td>

                                                                                        {
                                                                                            curriculumCourse.course?.laboratoryHours ??
                                                                                            "—"
                                                                                        }

                                                                                    </td>

                                                                                </tr>

                                                                            )

                                                                        )

                                                                )

                                                            }

                                                        </tbody>

                                                    </table>

                                                </div>

                                            )

                                        )

                                    )}

                                </section>


                                {/* ====================================
                                SECTIONS
                            ==================================== */}

                                <section className="archives-view-section">

                                    <div className="archives-view-section-header">

                                        <div className="archives-view-section-title">

                                            <Users size={17} />

                                            Sections

                                        </div>


                                        <span className="archives-view-section-count">

                                            {sections.length}

                                            {" "}

                                            section

                                            {sections.length === 1
                                                ? ""
                                                : "s"}

                                        </span>

                                    </div>


                                    {sections.length === 0 ? (

                                        <div className="archives-view-table-wrapper">

                                            <div className="archives-view-empty">

                                                <strong>
                                                    No section records
                                                </strong>

                                                No sections were recorded
                                                for this semester.

                                            </div>

                                        </div>

                                    ) : (

                                        <div className="archives-view-table-wrapper">

                                            <table className="archives-view-table">

                                                <thead>

                                                    <tr>

                                                        <th>
                                                            CODE
                                                        </th>

                                                        <th>
                                                            SECTION
                                                        </th>

                                                        <th>
                                                            YEAR LEVEL
                                                        </th>

                                                        <th>
                                                            STATUS
                                                        </th>

                                                        <th>
                                                            SCHEDULES
                                                        </th>

                                                    </tr>

                                                </thead>


                                                <tbody>

                                                    {sections.map(
                                                        (section) => (

                                                            <tr
                                                                key={
                                                                    section.id
                                                                }
                                                            >

                                                                <td>
                                                                    {
                                                                        section.name || "—"
                                                                    }
                                                                </td>


                                                                <td>

                                                                    {
                                                                        section.yearLevel ??
                                                                        "—"
                                                                    }

                                                                </td>


                                                                <td>

                                                                    {
                                                                        section.status ||
                                                                        "—"
                                                                    }

                                                                </td>


                                                                <td>

                                                                    {
                                                                        getSectionScheduleCount(
                                                                            section.id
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


                                {/* ====================================
                                SCHEDULES
                            ==================================== */}

                                <section className="archives-view-section">

                                    <div className="archives-view-section-header">

                                        <div className="archives-view-section-title">

                                            <Clock size={17} />

                                            Schedules

                                        </div>


                                        <span className="archives-view-section-count">

                                            {scheduleRows.length}

                                            {" "}

                                            schedule

                                            {scheduleRows.length === 1
                                                ? ""
                                                : "s"}

                                        </span>

                                    </div>


                                    {scheduleRows.length === 0 ? (

                                        <div className="archives-view-table-wrapper">

                                            <div className="archives-view-empty">

                                                <strong>
                                                    No schedule records
                                                </strong>

                                                No schedules were recorded
                                                for this semester.

                                            </div>

                                        </div>

                                    ) : (

                                        <div className="archives-view-table-wrapper">

                                            <table className="archives-view-table">

                                                <thead>

                                                    <tr>

                                                        <th>
                                                            SECTION
                                                        </th>

                                                        <th>
                                                            COURSE
                                                        </th>

                                                        <th>
                                                            FACULTY
                                                        </th>

                                                        <th>
                                                            ROOM
                                                        </th>

                                                        <th>
                                                            DAY
                                                        </th>

                                                        <th>
                                                            TIME
                                                        </th>

                                                    </tr>

                                                </thead>


                                                <tbody>

                                                    {scheduleRows.map(
                                                        (schedule) => (

                                                            <tr
                                                                key={
                                                                    schedule.id
                                                                }
                                                            >

                                                                <td>

                                                                    <strong>

                                                                        {
                                                                            schedule.section?.name ||
                                                                            "—"
                                                                        }

                                                                    </strong>

                                                                </td>


                                                                <td>

                                                                    <strong>

                                                                        {
                                                                            getCourseCode(
                                                                                schedule.course
                                                                            )
                                                                        }

                                                                    </strong>

                                                                    <br />

                                                                    {
                                                                        getCourseName(
                                                                            schedule.course
                                                                        )
                                                                    }

                                                                </td>


                                                                <td>

                                                                    {
                                                                        getFacultyName(
                                                                            schedule.faculty
                                                                        )
                                                                    }

                                                                </td>


                                                                <td>

                                                                    <span

                                                                        style={{
                                                                            display: "inline-flex",
                                                                            alignItems: "center",
                                                                            gap: "5px"
                                                                        }}

                                                                    >

                                                                        <Building2
                                                                            size={13}
                                                                        />

                                                                        {
                                                                            getRoomName(
                                                                                schedule.room
                                                                            )
                                                                        }

                                                                    </span>

                                                                </td>


                                                                <td>

                                                                    {
                                                                        getDayLabel(
                                                                            schedule.day
                                                                        )
                                                                    }

                                                                </td>


                                                                <td>

                                                                    {
                                                                        schedule.startTime ||
                                                                        "—"
                                                                    }

                                                                    {" – "}

                                                                    {
                                                                        schedule.endTime ||
                                                                        "—"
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

                        </div>

                    </div>,
                    document.body

                )}

        </div>

    );

}


export default Archives;