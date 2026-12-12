import {
    useEffect,
    useMemo,
    useState
} from "react";
import { createPortal } from "react-dom";
import {
    X,
    Search,
    Plus,
    Trash2
} from "lucide-react";
import {
    getCourses,
    updateCourse
} from "../../../services/courseService";
import { getCurriculums } from "../../../services/curriculumService";
import {
    sanitizeCodeInput,
    sanitizeTextInput
} from "../../../utils/sanitizeInput";
import "../../../styles/admin/courseManagement.css";


// ============================================================
// CONSTANTS
// ============================================================

const CATEGORIES = [
    {
        value: "MAJOR",
        label: "Major"
    },
    {
        value: "GE",
        label: "General Education"
    },
    {
        value: "ELECTIVE",
        label: "Elective"
    },
    {
        value: "OTHER",
        label: "Other"
    }
];


const DEPARTMENTS = [
    { value: "ICT AND ENGINEERING", label: "ICT and Engineering" },
    { value: "BUSINESS MANAGEMENT", label: "Business Management" },
    { value: "GENERAL EDUCATION", label: "General Education" },
    { value: "CRIMINOLOGY", label: "Criminology" },
    { value: "TMHM", label: "TMHM" }
];

const YEAR_LEVELS = [
    { value: "1", label: "1st Year" },
    { value: "2", label: "2nd Year" },
    { value: "3", label: "3rd Year" },
    { value: "4", label: "4th Year" }
];

const SEMESTERS = [
    { value: "FIRST", label: "First Semester" },
    { value: "SECOND", label: "Second Semester" },
    { value: "SUMMER", label: "Summer" }
];


// ============================================================
// COMPONENT
// ============================================================

function EditCourseModal({
    course,
    onClose,
    onUpdated
}) {

    // ========================================================
    // COURSES
    // ========================================================

    const [courses, setCourses] = useState([]);
    const [loadingCourses, setLoadingCourses] = useState(true);
    const [curriculums, setCurriculums] = useState([]);
    const [loadingCurriculums, setLoadingCurriculums] = useState(true);


    // ========================================================
    // FORM
    // ========================================================

    const [formData, setFormData] = useState({
        code: "",
        name: "",
        department: "ICT AND ENGINEERING",
        curriculumAssignments: [],
        category: "MAJOR",
        lectureHours: "0",
        laboratoryHours: "0",
        units: "3",
        prerequisiteIds: []
    });


    const [loading, setLoading] =
        useState(false);

    const [error, setError] =
        useState("");


    // ========================================================
    // PREREQUISITE SEARCH
    // ========================================================

    const [prerequisiteSearch, setPrerequisiteSearch] =
        useState("");

    const [curriculumSearch, setCurriculumSearch] =
        useState("");


    // ========================================================
    // INITIALIZE FORM
    // ========================================================

    useEffect(() => {

        if (!course) {
            return;
        }

        setFormData({
            code: course.code || "",
            name: course.name || "",
            department: course.department || "ICT AND ENGINEERING",

            curriculumAssignments: (
                course.curriculumCourses || []
            ).map(item => ({
                curriculumId: item.curriculumId,
                yearLevel: item.yearLevel != null ? String(item.yearLevel) : "",
                semester: item.semester || "",
                track: item.track || "",
                isTrackElective: Boolean(item.isTrackElective),
                isElectiveSlot: Boolean(item.isElectiveSlot)
            })),

            category: course.category || "MAJOR",

            lectureHours: String(course.lectureHours ?? 0),
            laboratoryHours: String(course.laboratoryHours ?? 0),
            units: String(course.units ?? 1),

            prerequisiteIds: (
                course.prerequisites || []
            ).map(item => item.id)
        });

    }, [course]);


    // ========================================================
    // LOAD COURSES
    // ========================================================

    useEffect(() => {

        const loadCourses = async () => {

            try {

                setLoadingCourses(true);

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

                setLoadingCourses(false);

            }

        };


        loadCourses();

    }, []);

    useEffect(() => {
        const loadCurriculums = async () => {
            try {
                setLoadingCurriculums(true);

                const data = await getCurriculums();
                setCurriculums(data);
            } catch (error) {
                console.error(error);
                setError(error.message || "Failed to load curriculums.");
            } finally {
                setLoadingCurriculums(false);
            }
        };

        loadCurriculums();
    }, []);

    // ============================================================
    // FILTER CURRICULUMS
    // ============================================================

    const filteredCurriculums = useMemo(() => {

        const searchValue =
            curriculumSearch.toLowerCase().trim();

        return curriculums.filter(curriculum => {

            const alreadySelected =
                formData.curriculumAssignments.some(
                    assignment =>
                        assignment.curriculumId === curriculum.id
                );

            if (alreadySelected) {
                return false;
            }

            const matchesSearch = [
                curriculum.versionName,
                curriculum.displayId,
                curriculum.schoolYear,
                curriculum.program?.name,
                curriculum.program?.code
            ].some(value =>
                String(value || "")
                    .toLowerCase()
                    .includes(searchValue)
            );

            return !searchValue || matchesSearch;

        });

    }, [
        curriculums,
        curriculumSearch,
        formData.curriculumAssignments
    ]);


    // ============================================================
    // ADD CURRICULUM
    // ============================================================

    const handleAddCurriculum = (curriculum) => {

        setFormData(previous => ({
            ...previous,

            curriculumAssignments: [
                ...previous.curriculumAssignments,
                {
                    curriculumId: curriculum.id,
                    yearLevel: "1",
                    semester: "FIRST"
                }
            ]
        }));

        setCurriculumSearch("");
    };


    // ============================================================
    // UPDATE CURRICULUM ASSIGNMENT
    // ============================================================

    const handleCurriculumAssignmentChange = (
        curriculumId,
        field,
        value
    ) => {

        setFormData(previous => ({
            ...previous,

            curriculumAssignments:
                previous.curriculumAssignments.map(assignment =>
                    assignment.curriculumId === curriculumId
                        ? {
                            ...assignment,
                            [field]: value
                        }
                        : assignment
                )
        }));

    };


    // ============================================================
    // REMOVE CURRICULUM
    // ============================================================

    const handleRemoveCurriculum = (curriculumId) => {

        setFormData(previous => ({
            ...previous,

            curriculumAssignments:
                previous.curriculumAssignments.filter(
                    assignment =>
                        assignment.curriculumId !== curriculumId
                )
        }));

    };

    // ========================================================
    // HANDLE FORM CHANGE
    // ========================================================

    const handleChange =
        (event) => {

            const {
                name,
                value
            } = event.target;


            const sanitizedValue =
                name === "code"
                    ? sanitizeCodeInput(value)
                    : name === "name"
                        ? sanitizeTextInput(value)
                        : value;


            setFormData(
                (previous) => ({

                    ...previous,

                    [name]:
                        sanitizedValue

                })
            );

        };


    // ========================================================
    // FILTER PREREQUISITES
    // ========================================================

    const filteredPrerequisiteCourses = useMemo(() => {

        const searchValue =
            prerequisiteSearch.toLowerCase().trim();

        const selectedCurriculumIds =
            formData.curriculumAssignments.map(
                assignment => assignment.curriculumId
            );

        if (!searchValue || selectedCurriculumIds.length === 0) {
            return [];
        }

        return courses.filter(item => {

            // Don't allow the course to be its own prerequisite.
            if (item.id === course?.id) {
                return false;
            }

            // Don't show already selected prerequisites.
            if (formData.prerequisiteIds.includes(item.id)) {
                return false;
            }

            // Prerequisite must belong to at least one
            // selected curriculum.
            const belongsToSelectedCurriculum =
                item.curriculumCourses?.some(assignment =>
                    selectedCurriculumIds.includes(
                        assignment.curriculumId
                    )
                );

            if (!belongsToSelectedCurriculum) {
                return false;
            }

            const matchesCode =
                item.code?.toLowerCase().includes(searchValue);

            const matchesName =
                item.name?.toLowerCase().includes(searchValue);

            return matchesCode || matchesName;

        });

    }, [
        courses,
        prerequisiteSearch,
        formData.prerequisiteIds,
        formData.curriculumAssignments,
        course?.id
    ]);


    // ========================================================
    // ADD PREREQUISITE
    // ========================================================

    const handleAddPrerequisite =
        (prerequisite) => {

            if (
                formData.prerequisiteIds.includes(
                    prerequisite.id
                )
            ) {

                return;

            }


            setFormData(
                (previous) => ({

                    ...previous,

                    prerequisiteIds: [
                        ...previous.prerequisiteIds,
                        prerequisite.id
                    ]

                })
            );


            setPrerequisiteSearch("");

        };


    // ========================================================
    // REMOVE PREREQUISITE
    // ========================================================

    const handleRemovePrerequisite =
        (courseId) => {

            setFormData(
                (previous) => ({

                    ...previous,

                    prerequisiteIds:
                        previous.prerequisiteIds.filter(
                            (id) =>
                                id !== courseId
                        )

                })
            );

        };


    // ========================================================
    // SELECTED PREREQUISITES
    // ========================================================

    const selectedPrerequisites =
        formData.prerequisiteIds
            .map(
                (id) =>
                    courses.find(
                        (item) =>
                            item.id === id
                    ) ||
                    course?.prerequisites?.find(
                        (item) =>
                            item.id === id
                    )
            )
            .filter(Boolean);


    // ========================================================
    // SUBMIT
    // ========================================================

    const handleSubmit =
        async (event) => {

            event.preventDefault();

            setError("");


            // --------------------------------------------------
            // COURSE CODE
            // --------------------------------------------------

            if (!formData.code.trim()) {

                setError(
                    "Course code is required."
                );

                return;

            }


            // --------------------------------------------------
            // COURSE NAME
            // --------------------------------------------------

            if (!formData.name.trim()) {

                setError(
                    "Course name is required."
                );

                return;

            }

            if (
                !Number.isInteger(Number(formData.lectureHours)) ||
                !Number.isInteger(Number(formData.laboratoryHours)) ||
                !Number.isInteger(Number(formData.units)) ||
                Number(formData.lectureHours) < 0 ||
                Number(formData.laboratoryHours) < 0 ||
                Number(formData.units) <= 0
            ) {
                setError(
                    "Hours must be non-negative whole numbers, and units must be a positive whole number."
                );
                return;
            }

            if (formData.curriculumAssignments.length === 0) {
                setError("Please select at least one curriculum.");
                return;
            }

            try {

                setLoading(true);


                const updatedCourse =
                    await updateCourse(

                        course.id,

                        {
                            code: formData.code.trim().toUpperCase(),
                            name: formData.name.trim(),
                            department: formData.department,

                            curriculumAssignments: formData.curriculumAssignments.map(
                                assignment => ({
                                    curriculumId: Number(assignment.curriculumId),
                                    yearLevel: assignment.yearLevel ? Number(assignment.yearLevel) : null,
                                    semester: assignment.semester || null,
                                    track: assignment.track ? assignment.track.trim().toUpperCase() : null,
                                    isTrackElective: Boolean(assignment.isTrackElective || assignment.track),
                                    isElectiveSlot: Boolean(assignment.isElectiveSlot)
                                })
                            ),

                            category: formData.category,
                            lectureHours: Number(formData.lectureHours),
                            laboratoryHours: Number(formData.laboratoryHours),
                            units: Number(formData.units),
                            prerequisiteIds: formData.prerequisiteIds
                        }

                    );


                onUpdated(
                    updatedCourse
                );

                onClose();

            } catch (error) {

                console.error(error);

                setError(
                    error.message ||
                    "Failed to update course."
                );

            } finally {

                setLoading(false);

            }

        };


    // ========================================================
    // MODAL CONTENT
    // ========================================================

    const modal = (

        <div className="modal-overlay">

            <div className="course-modal">


                {/* =================================================
                    HEADER
                ================================================= */}

                <div className="modal-header">

                    <div>

                        <h2>
                            Edit Course
                        </h2>

                        <p>
                            Update course information.
                        </p>

                    </div>


                    <button
                        type="button"
                        className="modal-close"
                        onClick={onClose}
                        disabled={loading}
                        aria-label="Close modal"
                    >

                        <X size={20} />

                    </button>

                </div>


                {/* =================================================
                    FORM
                ================================================= */}

                <form
                    onSubmit={handleSubmit}
                    className="course-modal-form"
                >

                    <div className="modal-body course-modal-body">

                        <div className="course-form-grid">


                            {/* =================================================
                                COURSE CODE
                            ================================================= */}

                            <div className="form-group">

                                <label>
                                    COURSE CODE
                                </label>

                                <input
                                    type="text"
                                    name="code"
                                    value={
                                        formData.code
                                    }
                                    onChange={
                                        handleChange
                                    }
                                    placeholder="e.g., IT101"
                                    disabled={loading}
                                />

                            </div>


                            {/* =================================================
                                COURSE NAME
                            ================================================= */}

                            <div className="form-group">

                                <label>
                                    COURSE NAME
                                </label>

                                <input
                                    type="text"
                                    name="name"
                                    value={
                                        formData.name
                                    }
                                    onChange={
                                        handleChange
                                    }
                                    placeholder="e.g., Introduction to Computing"
                                    disabled={loading}
                                />

                            </div>

                            <div className="form-group">
                                <label>DEPARTMENT</label>

                                <select
                                    name="department"
                                    value={formData.department}
                                    onChange={handleChange}
                                    disabled={loading}
                                    required
                                >
                                    {DEPARTMENTS.map(item => (
                                        <option key={item.value} value={item.value}>
                                            {item.label}
                                        </option>
                                    ))}
                                </select>
                            </div>


                            {/* CURRICULUM ASSIGNMENTS */}

                            <div className="form-group course-prerequisite-group">

                                <label>CURRICULUM ASSIGNMENTS</label>

                                <div className="prerequisite-search">

                                    <Search size={17} />

                                    <input
                                        type="text"
                                        placeholder="Search curriculum, program, or school year..."
                                        value={curriculumSearch}
                                        onChange={event =>
                                            setCurriculumSearch(event.target.value)
                                        }
                                        disabled={loading || loadingCurriculums}
                                    />

                                </div>

                                <div className="prerequisite-results">

                                    {loadingCurriculums ? (

                                        <div className="prerequisite-empty">
                                            Loading curriculums...
                                        </div>

                                    ) : filteredCurriculums.length === 0 ? (

                                        <div className="prerequisite-empty">
                                            No available curriculums found.
                                        </div>

                                    ) : (

                                        filteredCurriculums.slice(0, 8).map(curriculum => (

                                            <div
                                                key={curriculum.id}
                                                className="prerequisite-result"
                                            >

                                                <div className="prerequisite-result-info">

                                                    <strong>
                                                        {curriculum.versionName || "Untitled Curriculum"}
                                                    </strong>

                                                    <span>
                                                        {curriculum.program?.code || curriculum.program?.name || "No Program"}
                                                        {" • "}
                                                        {curriculum.schoolYear || "No School Year"}
                                                    </span>

                                                </div>

                                                <button
                                                    type="button"
                                                    className="prerequisite-add-button"
                                                    onClick={() => handleAddCurriculum(curriculum)}
                                                    disabled={loading}
                                                >
                                                    <Plus size={15} />
                                                    ADD
                                                </button>

                                            </div>

                                        ))

                                    )}

                                </div>

                                <div className="selected-prerequisites">

                                    <div className="selected-prerequisites-header">

                                        <span>SELECTED CURRICULUMS</span>

                                        <span>
                                            {formData.curriculumAssignments.length}
                                        </span>

                                    </div>

                                    {formData.curriculumAssignments.length === 0 ? (

                                        <div className="selected-prerequisites-empty">
                                            No curriculums selected.
                                        </div>

                                    ) : (

                                        <div className="selected-prerequisite-list">

                                            {formData.curriculumAssignments.map(assignment => {

                                                const curriculum = curriculums.find(
                                                    item => item.id === assignment.curriculumId
                                                );

                                                return (

                                                    <div
                                                        key={assignment.curriculumId}
                                                        className="selected-prerequisite-item"
                                                    >

                                                        <div style={{ width: "100%" }}>

                                                            <strong>
                                                                {curriculum?.versionName || "Untitled Curriculum"}
                                                            </strong>

                                                            <span>
                                                                {curriculum?.program?.code || curriculum?.program?.name || "No Program"}
                                                                {" • "}
                                                                {curriculum?.schoolYear || "No School Year"}
                                                            </span>

                                                            <div className="course-form-grid">

                                                                <div className="form-group">

                                                                    <label>YEAR LEVEL</label>

                                                                    <select
                                                                        value={assignment.yearLevel}
                                                                        onChange={event =>
                                                                            handleCurriculumAssignmentChange(
                                                                                assignment.curriculumId,
                                                                                "yearLevel",
                                                                                event.target.value
                                                                            )
                                                                        }
                                                                        disabled={loading}
                                                                    >

                                                                        {YEAR_LEVELS.map(item => (

                                                                            <option
                                                                                key={item.value}
                                                                                value={item.value}
                                                                            >
                                                                                {item.label}
                                                                            </option>

                                                                        ))}

                                                                    </select>

                                                                </div>

                                                                <div className="form-group">

                                                                    <label>SEMESTER</label>

                                                                    <select
                                                                        value={assignment.semester}
                                                                        onChange={event =>
                                                                            handleCurriculumAssignmentChange(
                                                                                assignment.curriculumId,
                                                                                "semester",
                                                                                event.target.value
                                                                            )
                                                                        }
                                                                        disabled={loading}
                                                                    >

                                                                        {SEMESTERS.map(item => (

                                                                            <option
                                                                                key={item.value}
                                                                                value={item.value}
                                                                            >
                                                                                {item.label}
                                                                            </option>

                                                                        ))}

                                                                    </select>

                                                                </div>

                                                            </div>

                                                        </div>

                                                        <button
                                                            type="button"
                                                            className="prerequisite-remove-button"
                                                            onClick={() =>
                                                                handleRemoveCurriculum(
                                                                    assignment.curriculumId
                                                                )
                                                            }
                                                            disabled={loading}
                                                            title="Remove curriculum"
                                                        >
                                                            <Trash2 size={16} />
                                                        </button>

                                                    </div>

                                                );

                                            })}

                                        </div>

                                    )}

                                </div>

                                <small>
                                    Add or remove curriculums and configure the year level and semester separately for each one.
                                </small>

                            </div>


                            {/* =================================================
                                CATEGORY
                            ================================================= */}

                            <div className="form-group">

                                <label>
                                    CATEGORY
                                </label>

                                <select
                                    name="category"
                                    value={
                                        formData.category
                                    }
                                    onChange={
                                        handleChange
                                    }
                                    disabled={loading}
                                >

                                    {CATEGORIES.map(
                                        (item) => (

                                            <option
                                                key={
                                                    item.value
                                                }
                                                value={
                                                    item.value
                                                }
                                            >

                                                {
                                                    item.label
                                                }

                                            </option>

                                        )
                                    )}

                                </select>

                            </div>


                            {/* =================================================
                                LECTURE HOURS
                            ================================================= */}

                            <div className="form-group">

                                <label>
                                    LECTURE HOURS
                                </label>

                                <input
                                    type="number"
                                    name="lectureHours"
                                    min="0"
                                    value={
                                        formData.lectureHours
                                    }
                                    onChange={
                                        handleChange
                                    }
                                    disabled={loading}
                                />

                            </div>


                            {/* =================================================
                                LAB HOURS
                            ================================================= */}

                            <div className="form-group">

                                <label>
                                    LAB HOURS
                                </label>

                                <input
                                    type="number"
                                    name="laboratoryHours"
                                    min="0"
                                    value={
                                        formData.laboratoryHours
                                    }
                                    onChange={
                                        handleChange
                                    }
                                    disabled={loading}
                                />

                            </div>


                            {/* =================================================
                                TOTAL UNITS
                            ================================================= */}

                            <div className="form-group">

                                <label>
                                    TOTAL UNITS
                                </label>

                                <input
                                    type="number"
                                    name="units"
                                    min="1"
                                    value={
                                        formData.units
                                    }
                                    onChange={
                                        handleChange
                                    }
                                    disabled={loading}
                                />

                            </div>


                            {/* =================================================
                                PREREQUISITES
                            ================================================= */}

                            <div className="form-group course-prerequisite-group">

                                <label>
                                    PREREQUISITES
                                </label>


                                <div className="prerequisite-search">

                                    <Search size={17} />

                                    <input
                                        type="text"
                                        placeholder="Search course code or name..."
                                        value={
                                            prerequisiteSearch
                                        }
                                        onChange={
                                            (event) =>
                                                setPrerequisiteSearch(
                                                    event.target.value
                                                )
                                        }
                                        disabled={
                                            loading ||
                                            loadingCourses ||
                                            formData.curriculumAssignments.length === 0
                                        }
                                    />

                                </div>


                                {formData.curriculumAssignments.length > 0 &&
                                    prerequisiteSearch.trim() && (

                                        <div className="prerequisite-results">

                                            {loadingCourses ? (

                                                <div className="prerequisite-empty">

                                                    Loading courses...

                                                </div>

                                            ) : filteredPrerequisiteCourses.length === 0 ? (

                                                <div className="prerequisite-empty">

                                                    No courses found in the selected curriculums.

                                                </div>

                                            ) : (

                                                filteredPrerequisiteCourses
                                                    .slice(0, 8)
                                                    .map(
                                                        (item) => (

                                                            <div
                                                                key={
                                                                    item.id
                                                                }
                                                                className="prerequisite-result"
                                                            >

                                                                <div className="prerequisite-result-info">

                                                                    <strong>
                                                                        {
                                                                            item.code
                                                                        }
                                                                    </strong>

                                                                    <span>
                                                                        {
                                                                            item.name
                                                                        }
                                                                    </span>

                                                                </div>


                                                                <button
                                                                    type="button"
                                                                    className="prerequisite-add-button"
                                                                    onClick={() =>
                                                                        handleAddPrerequisite(
                                                                            item
                                                                        )
                                                                    }
                                                                    disabled={
                                                                        loading
                                                                    }
                                                                >

                                                                    <Plus
                                                                        size={15}
                                                                    />

                                                                    ADD

                                                                </button>

                                                            </div>

                                                        )
                                                    )

                                            )}

                                        </div>

                                    )}


                                {/* -----------------------------------------
                                    SELECTED
                                ----------------------------------------- */}

                                <div className="selected-prerequisites">

                                    <div className="selected-prerequisites-header">

                                        <span>
                                            SELECTED PREREQUISITES
                                        </span>

                                        <span>
                                            {
                                                selectedPrerequisites.length
                                            }
                                        </span>

                                    </div>


                                    {selectedPrerequisites.length === 0 ? (

                                        <div className="selected-prerequisites-empty">

                                            No prerequisites selected.

                                        </div>

                                    ) : (

                                        <div className="selected-prerequisite-list">

                                            {selectedPrerequisites.map(
                                                (item) => (

                                                    <div
                                                        key={
                                                            item.id
                                                        }
                                                        className="selected-prerequisite-item"
                                                    >

                                                        <div>

                                                            <strong>
                                                                {
                                                                    item.code
                                                                }
                                                            </strong>

                                                            <span>
                                                                {
                                                                    item.name
                                                                }
                                                            </span>

                                                        </div>


                                                        <button
                                                            type="button"
                                                            className="prerequisite-remove-button"
                                                            onClick={() =>
                                                                handleRemovePrerequisite(
                                                                    item.id
                                                                )
                                                            }
                                                            disabled={
                                                                loading
                                                            }
                                                            title="Remove prerequisite"
                                                        >

                                                            <Trash2
                                                                size={16}
                                                            />

                                                        </button>

                                                    </div>

                                                )
                                            )}

                                        </div>

                                    )}

                                </div>


                                <small>

                                    Search for another course to add it as a prerequisite.

                                </small>

                            </div>

                        </div>


                        {/* =================================================
                            ERROR
                        ================================================= */}

                        {error && (

                            <div className="form-error">

                                {error}

                            </div>

                        )}

                    </div>


                    {/* =================================================
                        FOOTER
                    ================================================= */}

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
                            disabled={loading}
                        >

                            {loading
                                ? "SAVING..."
                                : "SAVE CHANGES"
                            }

                        </button>

                    </div>

                </form>

            </div>

        </div>

    );


    // ========================================================
    // PORTAL
    // ========================================================

    return createPortal(
        modal,
        document.body
    );

}


export default EditCourseModal;