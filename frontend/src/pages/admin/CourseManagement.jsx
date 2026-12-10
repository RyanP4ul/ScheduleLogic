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

import ImportCoursesModal
    from "../../components/layout/course/ImportCoursesModal";

import {
    getCourses,
    archiveCourse,
    restoreCourse,
    validateBulkImportCourses,
    bulkImportCourses
} from "../../services/courseService";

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
    const [originalCsvCourses, setOriginalCsvCourses] = useState([]);
    const [csvFileName, setCsvFileName] = useState("");
    const [showImportModal, setShowImportModal] = useState(false);
    const [importModalError, setImportModalError] = useState("");
    const [importValidation, setImportValidation] = useState(null);
    const [isValidatingImport, setIsValidatingImport] = useState(false);
    const [autoCreateRows, setAutoCreateRows] = useState([]);
    const [autoCreateItems, setAutoCreateItems] = useState({
        programs: [],
        curriculums: [],
        unreferencedCurriculums: [],
        prerequisites: []
    });
    const validationRequestRef = useRef(0);

    const emptyAutoCreateItems = {
        programs: [],
        curriculums: [],
        unreferencedCurriculums: [],
        prerequisites: []
    };

    const hasSelectedAutoCreateItems = (items) =>
        items.programs.length > 0 ||
        items.curriculums.length > 0 ||
        items.unreferencedCurriculums.length > 0 ||
        items.prerequisites.length > 0;

    const getAllDetectedAutoCreateItems = (validationObj) => ({
        programs: [...(validationObj?.autoCreate?.missingPrograms || [])],
        curriculums: [...(validationObj?.autoCreate?.missingCurriculums || [])],
        unreferencedCurriculums: [
            ...(validationObj?.autoCreate?.unreferencedCurriculums || [])
        ],
        prerequisites: [...(validationObj?.autoCreate?.missingPrerequisites || [])]
    });

    const autoCreateMissing = autoCreateRows.length > 0;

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

            if (!Array.isArray(result.data) || result.data.length === 0) {
                setError("The CSV file contains no course rows.");
                setCsvCourses([]);
                return;
            }

            const departmentAliases = {
                "TOURISM AND HOSPITALITY MANAGEMENT": "TMHM",
                "BUSINESS AND MANAGEMENT": "BUSINESS MANAGEMENT"
            };

            const categoryAliases = {
                "GENERAL EDUCATION": "GE"
            };

            const normalizeDepartment = (value) => {
                const raw = value?.trim().toUpperCase() || "";
                return departmentAliases[raw] || raw;
            };

            const normalizeCategory = (value) => {
                const raw = value?.trim().toUpperCase() || "";
                return categoryAliases[raw] || raw;
            };

            setError("");
            setSuccess("");
            setImportModalError("");
            setImportValidation(null);
            setAutoCreateRows([]);
            setAutoCreateItems(emptyAutoCreateItems);

            const normalizedRows = result.data.map((course, index) => ({
                ...course,
                csvRow: index + 2,
                department: normalizeDepartment(course.department),
                category: normalizeCategory(course.category)
            }));

            setCsvCourses(normalizedRows);
            setOriginalCsvCourses(normalizedRows);
            setCsvFileName(file.name || "");
            setShowImportModal(true);

        };

        reader.readAsText(file);

        event.target.value = "";
    };

    // ========================================================
    // SERVER-SIDE VALIDATION FOR STAGED CSV ROWS
    // ========================================================

    useEffect(() => {
        if (!showImportModal || csvCourses.length === 0) {
            return;
        }

        const requestId = validationRequestRef.current + 1;
        validationRequestRef.current = requestId;

        const runValidation = async () => {
            try {
                setIsValidatingImport(true);
                setImportModalError("");

                const response = await validateBulkImportCourses(csvCourses, {
                    autoCreateMissing,
                    ...(autoCreateMissing
                        ? {
                            autoCreateRows,
                            autoCreateItems
                        }
                        : {})
                });

                if (validationRequestRef.current === requestId) {
                    setImportValidation(response);
                }
            } catch (err) {
                console.error("Course Import Validation Error:", err);

                if (validationRequestRef.current === requestId) {
                    setImportValidation(null);
                    setImportModalError(
                        err.message ||
                        "Failed to validate staged courses on the server."
                    );
                }
            } finally {
                if (validationRequestRef.current === requestId) {
                    setIsValidatingImport(false);
                }
            }
        };

        runValidation();
    }, [showImportModal, csvCourses, autoCreateMissing, autoCreateRows, autoCreateItems]);

    const handleToggleAllAutoCreate = (checked) => {
        setImportModalError("");
        if (checked) {
            setAutoCreateRows(
                csvCourses.map((course, index) => course.csvRow ?? index + 2)
            );
            setAutoCreateItems(getAllDetectedAutoCreateItems(importValidation));
        } else {
            setAutoCreateRows([]);
            setAutoCreateItems(emptyAutoCreateItems);
        }
    };

    const handleToggleAutoCreateRow = (csvRow, checked) => {
        setImportModalError("");
        if (checked) {
            setAutoCreateRows((previous) =>
                previous.includes(csvRow) ? previous : [...previous, csvRow]
            );
            setAutoCreateItems((previous) =>
                hasSelectedAutoCreateItems(previous)
                    ? previous
                    : getAllDetectedAutoCreateItems(importValidation)
            );
        } else {
            setAutoCreateRows((previous) => {
                const next = previous.filter((row) => row !== csvRow);
                if (next.length === 0) {
                    setAutoCreateItems(emptyAutoCreateItems);
                }
                return next;
            });
        }
    };

    const handleToggleAutoCreateRowsBatch = (rowNumbers, checked) => {
        setImportModalError("");
        if (checked) {
            setAutoCreateRows((previous) =>
                Array.from(new Set([...previous, ...rowNumbers]))
            );
            setAutoCreateItems((previous) =>
                hasSelectedAutoCreateItems(previous)
                    ? previous
                    : getAllDetectedAutoCreateItems(importValidation)
            );
        } else {
            const removeSet = new Set(rowNumbers);
            setAutoCreateRows((previous) => {
                const next = previous.filter((row) => !removeSet.has(row));
                if (next.length === 0) {
                    setAutoCreateItems(emptyAutoCreateItems);
                }
                return next;
            });
        }
    };

    const handleToggleAutoCreateItem = (categoryKey, value, checked) => {
        setImportModalError("");
        setAutoCreateItems((previous) => {
            const currentList = previous[categoryKey] || [];
            const nextList = checked
                ? currentList.includes(value)
                    ? currentList
                    : [...currentList, value]
                : currentList.filter((item) => item !== value);

            const nextItems = {
                ...previous,
                [categoryKey]: nextList
            };

            if (checked) {
                setAutoCreateRows((prevRows) =>
                    prevRows.length > 0
                        ? prevRows
                        : csvCourses.map((course, index) => course.csvRow ?? index + 2)
                );
            } else if (!hasSelectedAutoCreateItems(nextItems)) {
                setAutoCreateRows([]);
            }

            return nextItems;
        });
    };

    const handleRemoveCsvCourse = (indexToRemove) => {
        setImportModalError("");
        setCsvCourses((previous) => {
            const removed = previous[indexToRemove];
            const removedRow = removed ? removed.csvRow ?? indexToRemove + 2 : null;
            const next = previous.filter((_, index) => index !== indexToRemove);

            if (removedRow !== null) {
                setAutoCreateRows((prevRows) =>
                    prevRows.filter((row) => row !== removedRow)
                );
            }

            if (next.length === 0) {
                validationRequestRef.current += 1;
                setImportValidation(null);
                setIsValidatingImport(false);
                setAutoCreateRows([]);
                setAutoCreateItems(emptyAutoCreateItems);
            }
            return next;
        });
    };

    const handleRestoreCsvCourses = () => {
        setImportModalError("");
        const wasAllRowsSelected =
            csvCourses.length > 0 && autoCreateRows.length === csvCourses.length;
        setCsvCourses(originalCsvCourses);
        if (wasAllRowsSelected) {
            setAutoCreateRows(
                originalCsvCourses.map((course, index) => course.csvRow ?? index + 2)
            );
        }
    };

    const handleCloseImportModal = () => {
        if (isImporting) return;

        validationRequestRef.current += 1;
        setShowImportModal(false);
        setCsvCourses([]);
        setOriginalCsvCourses([]);
        setCsvFileName("");
        setImportModalError("");
        setImportValidation(null);
        setIsValidatingImport(false);
        setAutoCreateRows([]);
        setAutoCreateItems(emptyAutoCreateItems);
    };
    // ========================================================
    // IMPORT COURSES
    // ========================================================

    const handleImportCourses = async () => {

        if (
            csvCourses.length === 0 ||
            isImporting ||
            isValidatingImport ||
            !importValidation?.valid
        ) {
            return;
        }

        try {

            setIsImporting(true);
            setError("");
            setImportModalError("");
            setSuccess("");

            const result = await bulkImportCourses(csvCourses, {
                autoCreateMissing,
                ...(autoCreateMissing
                    ? {
                        autoCreateRows,
                        autoCreateItems
                    }
                    : {})
            });

            setSuccess(
                result?.message ||
                `Successfully imported ${csvCourses.length} courses.`
            );

            // Clear the staged list and close the modal after a successful import.
            validationRequestRef.current += 1;
            setShowImportModal(false);
            setCsvCourses([]);
            setOriginalCsvCourses([]);
            setCsvFileName("");
            setImportValidation(null);
            setIsValidatingImport(false);
            setAutoCreateRows([]);
            setAutoCreateItems(emptyAutoCreateItems);

            if (csvInputRef.current) {
                csvInputRef.current.value = "";
            }

            // Refresh the course list.
            await loadCourses();

        } catch (error) {

            console.error("Course Import Error:", error);

            if (Array.isArray(error.data?.errors) && error.data.errors.length > 0) {
                const errorByRow = new Map(
                    error.data.errors.map((entry) => [entry.row, entry])
                );

                setImportValidation({
                    valid: false,
                    errors: error.data.errors,
                    summary: {
                        totalRows: csvCourses.length,
                        validRows: Math.max(0, csvCourses.length - error.data.errors.length),
                        blockedRows: error.data.errors.length
                    },
                    rowResults: csvCourses.map((course, index) => {
                        const row = course.csvRow ?? index + 2;
                        const issueEntry = errorByRow.get(row);
                        return {
                            row,
                            code: course.code?.trim().toUpperCase() || null,
                            status: issueEntry ? "blocked" : "valid",
                            issues: issueEntry ? issueEntry.issues : [],
                            details: issueEntry ? issueEntry.details || [] : []
                        };
                    })
                });
            }

            setImportModalError(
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
                                                                    : course.category ===
                                                                        "ELECTIVE"
                                                                        ? "Elective"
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


            {/* =================================================
                CSV IMPORT CONFIRMATION MODAL
            ================================================= */}

            {showImportModal && (

                <ImportCoursesModal
                    courses={csvCourses}
                    originalCount={originalCsvCourses.length}
                    existingCourseCodes={courses.map((course) =>
                        course.code.trim().toUpperCase()
                    )}
                    fileName={csvFileName}
                    isImporting={isImporting}
                    isValidating={isValidatingImport}
                    validation={importValidation}
                    autoCreateMissing={autoCreateMissing}
                    autoCreateRows={autoCreateRows}
                    autoCreateItems={autoCreateItems}
                    onToggleAutoCreateMissing={handleToggleAllAutoCreate}
                    onToggleAutoCreateRow={handleToggleAutoCreateRow}
                    onToggleAutoCreateRowsBatch={handleToggleAutoCreateRowsBatch}
                    onToggleAutoCreateItem={handleToggleAutoCreateItem}
                    error={importModalError}
                    onRemoveCourse={handleRemoveCsvCourse}
                    onRestoreAll={handleRestoreCsvCourses}
                    onConfirm={handleImportCourses}
                    onClose={handleCloseImportModal}
                />

            )}

        </div>

    );

}


export default CoursesManagement;