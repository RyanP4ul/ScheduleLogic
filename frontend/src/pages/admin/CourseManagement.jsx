import {
    useEffect,
    useMemo,
    useState,
    useRef
} from "react";

import {
    Plus,
    Search,
    MoreVertical,
    Eye,
    Pencil,
    Archive,
    ArchiveRestore
} from "lucide-react";

import "../../styles/admin/courseManagement.css";

import AddCourseModal
    from "../../components/layout/course/AddCourseModal";

import EditCourseModal
    from "../../components/layout/course/EditCourseModal";

import ViewCourseModal
    from "../../components/layout/course/ViewCourseModal";

import {
    getCourses,
    archiveCourse,
    restoreCourse,
    bulkImportCourses
} from "../../services/courseService";

import {
    getCurriculums
} from "../../services/curriculumService";

import usePageTracking from "../../hooks/usePageTracking";

import Papa from "papaparse";

// ============================================================
// COMPONENT
// ============================================================

function CoursesManagement() {

    usePageTracking(
        "Subjects",
        "/admin/subjects"
    );

    const [courses, setCourses] =
        useState([]);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");

    const [search, setSearch] =
        useState("");

    const [showArchived, setShowArchived] =
        useState(false);

    const [showCourseModal, setShowCourseModal] =
        useState(false);

    const [editingCourse, setEditingCourse] =
        useState(null);

    const [viewingCourse, setViewingCourse] =
        useState(null);

    const [openMenu, setOpenMenu] =
        useState(null);

    const csvInputRef = useRef(null);

    const [csvCourses, setCsvCourses] = useState([]);

    const [curriculums, setCurriculums] = useState([]);

    const [isImporting, setIsImporting] = useState(false);
    const [success, setSuccess] = useState("");

    // ========================================================
    // LOAD COURSES
    // ========================================================

    useEffect(() => {

        loadCourses();

    }, []);


    const loadCourses = async () => {

        try {

            setLoading(true);

            setError("");

            const data =
                await getCourses();

            setCourses(data);

            const curriculumData =
                await getCurriculums();

            setCurriculums(curriculumData);

        } catch (error) {

            console.error(error);

            setError(
                error.message ||
                "Failed to load courses."
            );

        } finally {

            setLoading(false);

        }

    };


    // ========================================================
    // COURSE CREATED
    // ========================================================

    const handleCourseCreated =
        (course) => {

            setCourses(
                (previous) => [
                    ...previous,
                    course
                ]
            );

        };


    // ========================================================
    // COURSE UPDATED
    // ========================================================

    const handleCourseUpdated =
        (updatedCourse) => {

            setCourses(
                (previous) =>
                    previous.map(
                        (course) =>
                            course.id ===
                                updatedCourse.id
                                ? updatedCourse
                                : course
                    )
            );

        };

    // ========================================================
    // HANDLE CSV FILE SELECTION
    // ========================================================

    const handleCSVSelection = (event) => {

        const file = event.target.files?.[0];

        if (!file) {
            return;
        }

        const reader = new FileReader();

        reader.onload = (event) => {

            const csvContent =
                event.target.result;

            const result = Papa.parse(
                csvContent,
                {
                    header: true,
                    skipEmptyLines: "greedy"
                }
            );

            if (result.errors.length > 0) {

                console.error(
                    "CSV Parsing Errors:",
                    result.errors
                );

                setError(
                    "The CSV file contains formatting errors. Please check the file."
                );

                setCsvCourses([]);

                return;
            }

            const requiredColumns = [
                "code",
                "name",
                "department",
                "category",
                "units",
                "lectureHours",
                "laboratoryHours",
                "curriculumAssignments",
                "prerequisiteCodes"
            ];

            const csvColumns = result.meta.fields || [];

            const missingColumns = requiredColumns.filter(
                (column) => !csvColumns.includes(column)
            );

            if (missingColumns.length > 0) {

                setError(
                    `Missing required CSV columns: ${missingColumns.join(", ")}`
                );

                setCsvCourses([]);

                return;
            }

            const existingCourseCodes = courses.map(
                (course) => course.code.trim().toUpperCase()
            );

            const csvCourseCodes = result.data.map(
                (course) => course.code?.trim().toUpperCase()
            );

            const existingCourseCodeSet = new Set(
                existingCourseCodes
            );

            const csvCourseCodeCounts = csvCourseCodes.reduce(
                (counts, code) => {

                    if (code) {
                        counts[code] = (counts[code] || 0) + 1;
                    }

                    return counts;

                },
                {}
            );

            const invalidRows = result.data
                .map((course, index) => {

                    const courseCode =
                        course.code?.trim().toUpperCase();

                    const duplicateCourseCode =
                        Boolean(courseCode) &&
                        (
                            existingCourseCodeSet.has(courseCode) ||
                            csvCourseCodeCounts[courseCode] > 1
                        );

                    const prerequisiteCodes =
                        course.prerequisiteCodes
                            ?.split(";")
                            .map((code) => code.trim().toUpperCase())
                            .filter(Boolean) || [];

                    const invalidPrerequisiteCodes =
                        prerequisiteCodes.filter((code) => {

                            const existsInDatabase =
                                existingCourseCodes.includes(code);

                            const existsInCSV =
                                csvCourseCodes.includes(code);

                            const isSelfReference =
                                code === course.code?.trim().toUpperCase();

                            return (
                                !existsInDatabase &&
                                !existsInCSV
                            ) || isSelfReference;

                        });

                    const duplicatePrerequisiteCodes =
                        prerequisiteCodes.filter(
                            (code, index) =>
                                prerequisiteCodes.indexOf(code) !== index
                        );

                    const curriculumAssignments =
                        course.curriculumAssignments
                            ?.split(";")
                            .map((assignment) => assignment.trim())
                            .filter(Boolean) || [];

                    const curriculumAssignmentKeys =
                        curriculumAssignments.map((assignment) => {

                            const parts = assignment
                                .split(":")
                                .map((part) => part.trim().toUpperCase());

                            return parts.length === 3
                                ? parts.join(":")
                                : assignment.trim().toUpperCase();

                        });

                    const duplicateCurriculumAssignments =
                        curriculumAssignmentKeys.filter(
                            (assignment, index) =>
                                curriculumAssignmentKeys.indexOf(assignment) !== index
                        );

                    const invalidCurriculumAssignments = [
                        ...curriculumAssignments.filter((assignment) => {

                            const parts = assignment.split(":");

                            if (parts.length !== 3) {
                                return true;
                            }

                            const [
                                curriculumDisplayId,
                                yearLevel,
                                semester
                            ] = parts.map((part) => part.trim());

                            const curriculumExists = curriculums.some(
                                (curriculum) =>
                                    curriculum.displayId === curriculumDisplayId
                            );

                            const validYearLevel = [
                                "1",
                                "2",
                                "3",
                                "4"
                            ].includes(yearLevel);

                            const validSemester = [
                                "FIRST",
                                "SECOND",
                                "SUMMER"
                            ].includes(semester.toUpperCase());

                            return (
                                !curriculumExists ||
                                !validYearLevel ||
                                !validSemester
                            );

                        }),

                        ...(curriculumAssignments.length === 0
                            ? ["No curriculum assignment provided"]
                            : [])
                    ];

                    const requiredFields = [
                        "code",
                        "name",
                        "department",
                        "category",
                        "units",
                        "lectureHours",
                        "laboratoryHours",
                        "curriculumAssignments"
                    ];

                    const missingFields = requiredFields.filter(
                        (field) => !course[field]?.trim()
                    );

                    const numericFields = [
                        "units",
                        "lectureHours",
                        "laboratoryHours"
                    ];

                    const invalidNumericFields = numericFields.filter(
                        (field) => {

                            // Missing values are already handled by missingFields.
                            if (!course[field]?.trim()) {
                                return false;
                            }

                            const value = Number(course[field]);

                            if (!Number.isFinite(value)) {
                                return true;
                            }

                            if (field === "units") {
                                return value <= 0;
                            }

                            return value < 0;

                        }
                    );

                    const validDepartments = [
                        "ICT AND ENGINEERING",
                        "BUSINESS MANAGEMENT",
                        "GENERAL EDUCATION",
                        "CRIMINOLOGY",
                        "TMHM"
                    ];

                    const validCategories = [
                        "MAJOR",
                        "GE",
                        "OTHER"
                    ];

                    const department = course.department?.trim().toUpperCase();
                    const category = course.category?.trim().toUpperCase();

                    const invalidDepartment =
                        Boolean(department) &&
                        !validDepartments.includes(department);

                    const invalidCategory =
                        Boolean(category) &&
                        !validCategories.includes(category);

                    return {
                        row: index + 2,
                        missingFields,
                        invalidNumericFields,
                        invalidDepartment,
                        invalidCategory,
                        invalidCurriculumAssignments,
                        invalidPrerequisiteCodes,
                        duplicatePrerequisiteCodes,
                        duplicateCourseCode,
                        duplicateCurriculumAssignments
                    };

                })
                .filter(
                    (item) =>
                        item.missingFields.length > 0 ||
                        item.invalidNumericFields.length > 0 ||
                        item.invalidDepartment ||
                        item.invalidCategory ||
                        item.invalidCurriculumAssignments.length > 0 ||
                        item.invalidPrerequisiteCodes.length > 0 ||
                        item.duplicatePrerequisiteCodes.length > 0 ||
                        item.duplicateCourseCode ||
                        item.duplicateCurriculumAssignments.length > 0
                );

            if (invalidRows.length > 0) {

                const errorMessages = invalidRows.map((item) => {

                    const problems = [
                        ...item.missingFields.map(
                            (field) => `${field} is required`
                        ),
                        ...item.invalidNumericFields.map(
                            (field) => `${field} must contain a valid number`
                        )
                    ];

                    if (item.invalidDepartment) {
                        problems.push("Invalid department");
                    }

                    if (item.invalidCategory) {
                        problems.push("Invalid category");
                    }

                    if (item.invalidCurriculumAssignments.length > 0) {
                        problems.push(
                            `Invalid curriculum assignment(s): ${item.invalidCurriculumAssignments.join(", ")}`
                        );
                    }

                    if (item.invalidPrerequisiteCodes.length > 0) {
                        problems.push(
                            `Invalid prerequisite code(s): ${item.invalidPrerequisiteCodes.join(", ")}`
                        );
                    }

                    if (item.duplicatePrerequisiteCodes.length > 0) {
                        problems.push(
                            `Duplicate prerequisite code(s): ${item.duplicatePrerequisiteCodes.join(", ")}`
                        );
                    }

                    if (item.duplicateCourseCode) {
                        problems.push(
                            "Course code already exists or is duplicated in the CSV"
                        );
                    }

                    if (item.duplicateCurriculumAssignments.length > 0) {
                        problems.push(
                            `Duplicate curriculum assignment(s): ${item.duplicateCurriculumAssignments.join(", ")}`
                        );
                    }

                    return `Row ${item.row}: ${problems.join(", ")}`;

                });

                setError(
                    errorMessages.join(" | ")
                );

                setCsvCourses([]);

                return;
            }

            setError("");
            setCsvCourses(result.data);

        };

        reader.readAsText(file);

        event.target.value = "";
    };
    // ========================================================
    // IMPORT COURSES
    // ========================================================

    const handleImportCourses = async () => {

        if (csvCourses.length === 0 || isImporting) {
            return;
        }

        try {

            setIsImporting(true);
            setError("");
            setSuccess("");

            const result = await bulkImportCourses(csvCourses);

            setSuccess(
                result?.message ||
                `Successfully imported ${csvCourses.length} courses.`
            );

            // Clear the preview only after a successful import.
            setCsvCourses([]);

            if (csvInputRef.current) {
                csvInputRef.current.value = "";
            }

            // Refresh the course list.
            await loadCourses();

        } catch (error) {

            console.error("Course Import Error:", error);

            setError(
                error.message ||
                "Failed to import courses. Please check the CSV and try again."
            );

        } finally {

            setIsImporting(false);

        }

    };

    // ========================================================
    // VIEW COURSE
    // ========================================================

    const handleView =
        (course) => {

            setViewingCourse(course);

            setOpenMenu(null);

        };


    // ========================================================
    // EDIT COURSE
    // ========================================================

    const handleEdit =
        (course) => {

            setEditingCourse(course);

            setOpenMenu(null);

        };


    // ========================================================
    // ARCHIVE
    // ========================================================

    const handleArchive =
        async (course) => {

            const confirmed =
                window.confirm(
                    `Archive ${course.code} - ${course.name}?`
                );

            if (!confirmed) {

                return;

            }


            try {

                setError("");


                const updated =
                    await archiveCourse(
                        course.id
                    );


                setCourses(
                    (previous) =>
                        previous.map(
                            (item) =>
                                item.id ===
                                    updated.id
                                    ? updated
                                    : item
                        )
                );


                setOpenMenu(null);

            } catch (error) {

                console.error(error);

                setError(
                    error.message ||
                    "Failed to archive course."
                );

            }

        };


    // ========================================================
    // RESTORE
    // ========================================================

    const handleRestore =
        async (course) => {

            try {

                setError("");


                const updated =
                    await restoreCourse(
                        course.id
                    );


                setCourses(
                    (previous) =>
                        previous.map(
                            (item) =>
                                item.id ===
                                    updated.id
                                    ? updated
                                    : item
                        )
                );


                setOpenMenu(null);

            } catch (error) {

                console.error(error);

                setError(
                    error.message ||
                    "Failed to restore course."
                );

            }

        };


    // ========================================================
    // FILTER
    // ========================================================

    const filteredCourses =
        useMemo(() => {

            const searchValue =
                search
                    .toLowerCase()
                    .trim();


            return courses.filter(
                (course) => {

                    const matchesStatus =
                        showArchived
                            ? course.status ===
                            "ARCHIVED"
                            : course.status ===
                            "ACTIVE";


                    const matchesSearch =
                        !searchValue ||

                        course.code
                            ?.toLowerCase()
                            .includes(
                                searchValue
                            ) ||

                        course.name
                            ?.toLowerCase()
                            .includes(
                                searchValue
                            ) ||

                        course.category
                            ?.toLowerCase()
                            .includes(
                                searchValue
                            );


                    return (
                        matchesStatus &&
                        matchesSearch
                    );

                }
            );

        }, [
            courses,
            search,
            showArchived
        ]);


    // ========================================================
    // RENDER
    // ========================================================

    return (

        <div className="page course-management-page">


            {/* =================================================
                HEADER
            ================================================= */}

            <div className="course-page-header">

                <div>

                    <h1>
                        Course Management
                    </h1>

                    <p>
                        Master Inventory of Academic Courses
                    </p>

                </div>


                <div className="course-header-actions">

                    <button
                        className="secondary-button"
                        onClick={() =>
                            csvInputRef.current?.click()
                        }
                    >
                        Upload CSV
                    </button>

                    <input
                        ref={csvInputRef}
                        type="file"
                        accept=".csv,text/csv"
                        hidden
                        onChange={handleCSVSelection}
                    />


                    <button
                        className="primary-button"
                        onClick={() =>
                            setShowCourseModal(
                                true
                            )
                        }
                    >

                        <Plus size={17} />

                        Add New Course

                    </button>

                </div>

            </div>


            {/* =================================================
                SEARCH
            ================================================= */}

            <div className="course-search-card">

                <Search size={18} />

                <span>
                    SEARCH COURSE
                </span>


                <input
                    type="text"
                    placeholder="Course Code / Name"
                    value={search}
                    onChange={(event) =>
                        setSearch(
                            event.target.value
                        )
                    }
                />

            </div>


            {/* =================================================
                ARCHIVE FILTER
            ================================================= */}

            <div className="course-view-toggle">

                <button
                    className={
                        !showArchived
                            ? "active"
                            : ""
                    }
                    onClick={() =>
                        setShowArchived(false)
                    }
                >
                    Active Courses
                </button>


                <button
                    className={
                        showArchived
                            ? "active"
                            : ""
                    }
                    onClick={() =>
                        setShowArchived(true)
                    }
                >
                    Archived Courses
                </button>

            </div>


            {/* =================================================
                ERROR
            ================================================= */}

            {error && (

                <div className="page-error">
                    {error}
                </div>

            )}

            {success && (

                <div className="page-success">
                    {success}
                </div>

            )}

            {/* =================================================
    CSV PREVIEW
================================================= */}

            {csvCourses.length > 0 && (

                <div className="course-table-card">

                    <div className="course-table-wrapper">

                        <table className="course-table">

                            <thead>
                                <tr>
                                    <th>COURSE CODE</th>
                                    <th>COURSE NAME</th>
                                    <th>DEPARTMENT</th>
                                    <th>UNITS</th>
                                    <th>LEC/LAB HOURS</th>
                                    <th>CATEGORY</th>
                                    <th>CURRICULUM ASSIGNMENTS</th>
                                    <th>PREREQUISITES</th>
                                </tr>
                            </thead>

                            <tbody>

                                {csvCourses.map((course, index) => (

                                    <tr key={index}>

                                        <td>{course.code}</td>

                                        <td>{course.name}</td>

                                        <td>{course.department}</td>

                                        <td>{course.units}</td>

                                        <td>
                                            {course.lectureHours}/
                                            {course.laboratoryHours}
                                        </td>

                                        <td>{course.category}</td>

                                        <td>
                                            {course.curriculumAssignments}
                                        </td>

                                        <td>
                                            {course.prerequisiteCodes || "None"}
                                        </td>

                                    </tr>

                                ))}

                            </tbody>

                        </table>

                    </div>

                    <div className="course-table-footer">

                        <span>
                            Previewing {csvCourses.length} courses
                        </span>

                        <div className="course-header-actions">

                            <button
                                className="secondary-button"
                                onClick={() => setCsvCourses([])}
                                disabled={isImporting}
                            >
                                Clear Preview
                            </button>

                            <button
                                className="primary-button"
                                onClick={handleImportCourses}
                                disabled={isImporting || csvCourses.length === 0}
                            >
                                {isImporting ? "Importing..." : "Import Courses"}
                            </button>

                        </div>

                    </div>

                </div>

            )}


            {/* =================================================
                TABLE
            ================================================= */}

            {loading ? (

                <div className="page-loading">
                    Loading courses...
                </div>

            ) : (

                <div className="course-table-card">
                    <div className="course-table-wrapper">
                        <table className="course-table">

                            <thead>

                                <tr>

                                    <th>
                                        COURSE CODE
                                    </th>

                                    <th>
                                        COURSE NAME
                                    </th>

                                    <th>
                                        DEPARTMENT
                                    </th>

                                    <th>
                                        TOTAL UNITS
                                    </th>

                                    <th>
                                        LEC/LAB HOURS
                                    </th>

                                    <th>
                                        CATEGORY
                                    </th>

                                    <th>
                                        STATUS
                                    </th>

                                    <th>
                                        ACTIONS
                                    </th>

                                </tr>

                            </thead>


                            <tbody>

                                {filteredCourses.length === 0 ? (

                                    <tr>

                                        <td
                                            colSpan="8"
                                            className="course-empty"
                                        >
                                            No courses found.
                                        </td>

                                    </tr>

                                ) : (

                                    filteredCourses.map(
                                        (course) => (

                                            <tr
                                                key={
                                                    course.id
                                                }
                                            >

                                                {/* COURSE CODE */}

                                                <td>

                                                    <strong>
                                                        {
                                                            course.code
                                                        }
                                                    </strong>

                                                </td>


                                                {/* COURSE NAME */}

                                                <td>

                                                    {
                                                        course.name
                                                    }

                                                </td>


                                                {/* DEPARTMENT */}

                                                <td>

                                                    {course.department}

                                                </td>


                                                {/* TOTAL UNITS */}

                                                <td>

                                                    {
                                                        course.units
                                                    }

                                                </td>


                                                {/* LEC/LAB HOURS */}

                                                <td>

                                                    {course.lectureHours ?? 0}
                                                    /
                                                    {course.laboratoryHours ?? 0}

                                                </td>


                                                {/* CATEGORY */}

                                                <td>

                                                    <span
                                                        className={
                                                            `course-category ${course.category
                                                                ?.toLowerCase()}`
                                                        }
                                                    >

                                                        {
                                                            course.category ===
                                                                "MAJOR"
                                                                ? "Major"
                                                                : course.category ===
                                                                    "GE"
                                                                    ? "GE"
                                                                    : "Other"
                                                        }

                                                    </span>

                                                </td>


                                                {/* STATUS */}

                                                <td>

                                                    <span
                                                        className={
                                                            `course-status ${course.status
                                                                ?.toLowerCase()}`
                                                        }
                                                    >

                                                        {
                                                            course.status ===
                                                                "ARCHIVED"
                                                                ? "ARCHIVED"
                                                                : "ACTIVE"
                                                        }

                                                    </span>

                                                </td>


                                                {/* ACTIONS */}

                                                <td>

                                                    <div className="course-action-wrapper">

                                                        <button
                                                            className="table-icon-button"
                                                            onClick={() =>
                                                                setOpenMenu(
                                                                    openMenu ===
                                                                        course.id
                                                                        ? null
                                                                        : course.id
                                                                )
                                                            }
                                                            aria-label="Course actions"
                                                        >

                                                            <MoreVertical
                                                                size={19}
                                                            />

                                                        </button>


                                                        {openMenu ===
                                                            course.id && (

                                                                <div className="course-action-menu">

                                                                    <span>
                                                                        PRIMARY ACTIONS
                                                                    </span>


                                                                    {/* VIEW */}

                                                                    <button
                                                                        onClick={() =>
                                                                            handleView(
                                                                                course
                                                                            )
                                                                        }
                                                                    >

                                                                        <Eye
                                                                            size={17}
                                                                        />

                                                                        View Details

                                                                    </button>


                                                                    {/* EDIT */}

                                                                    <button
                                                                        onClick={() =>
                                                                            handleEdit(
                                                                                course
                                                                            )
                                                                        }
                                                                    >

                                                                        <Pencil
                                                                            size={17}
                                                                        />

                                                                        Edit Details

                                                                    </button>


                                                                    {/* ARCHIVE / RESTORE */}

                                                                    {course.status ===
                                                                        "ACTIVE" ? (

                                                                        <button
                                                                            className="danger"
                                                                            onClick={() =>
                                                                                handleArchive(
                                                                                    course
                                                                                )
                                                                            }
                                                                        >

                                                                            <Archive
                                                                                size={17}
                                                                            />

                                                                            Archive Course

                                                                        </button>

                                                                    ) : (

                                                                        <button
                                                                            onClick={() =>
                                                                                handleRestore(
                                                                                    course
                                                                                )
                                                                            }
                                                                        >

                                                                            <ArchiveRestore
                                                                                size={17}
                                                                            />

                                                                            Restore Course

                                                                        </button>

                                                                    )}

                                                                </div>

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

                    <div className="course-table-footer">

                        Showing{" "}

                        {filteredCourses.length}{" "}

                        of{" "}

                        {courses.length}{" "}

                        courses

                    </div>

                </div>

            )}


            {/* =================================================
                ADD COURSE MODAL
            ================================================= */}

            {showCourseModal && (

                <AddCourseModal

                    onClose={() =>
                        setShowCourseModal(
                            false
                        )
                    }

                    onCreated={
                        handleCourseCreated
                    }

                />

            )}


            {/* =================================================
                VIEW COURSE MODAL
            ================================================= */}

            {viewingCourse && (

                <ViewCourseModal

                    course={
                        viewingCourse
                    }

                    onClose={() =>
                        setViewingCourse(
                            null
                        )
                    }

                />

            )}


            {/* =================================================
                EDIT COURSE MODAL
            ================================================= */}

            {editingCourse && (

                <EditCourseModal

                    course={
                        editingCourse
                    }

                    onClose={() =>
                        setEditingCourse(
                            null
                        )
                    }

                    onUpdated={
                        handleCourseUpdated
                    }

                />

            )}

        </div>

    );

}


export default CoursesManagement;