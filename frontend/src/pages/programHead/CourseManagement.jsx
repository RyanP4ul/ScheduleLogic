import {
    useEffect,
    useMemo,
    useState
} from "react";

import {
    Search,
    Filter
} from "lucide-react";

import "../../styles/programHead/courseManagement.css";

import {
    getCourses
} from "../../services/courseService";


const categoryLabels = {
    MAJOR: "Major",
    GE: "GE",
    ELECTIVE: "Elective",
    OTHER: "Other"
};


function CourseManagement() {

    const [courses, setCourses] =
        useState([]);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");

    const [search, setSearch] =
        useState("");

    const [categoryFilter, setCategoryFilter] =
        useState("ALL");

    const [statusFilter, setStatusFilter] =
        useState("ACTIVE");


    // ========================================================
    // LOAD COURSES
    // ========================================================

    useEffect(() => {

        const loadCourses = async () => {

            try {

                setLoading(true);

                setError("");

                const data =
                    await getCourses();

                setCourses(
                    Array.isArray(data)
                        ? data
                        : []
                );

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


        loadCourses();

    }, []);


    // ========================================================
    // FILTER COURSES
    // ========================================================

    const filteredCourses =
        useMemo(() => {

            const searchValue =
                search
                    .toLowerCase()
                    .trim();


            return courses.filter(
                (course) => {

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
                            );


                    const matchesCategory =
                        categoryFilter === "ALL" ||
                        course.category ===
                        categoryFilter;


                    const matchesStatus =
                        statusFilter === "ALL" ||
                        course.status ===
                        statusFilter;


                    return (
                        matchesSearch &&
                        matchesCategory &&
                        matchesStatus
                    );

                }
            );

        }, [
            courses,
            search,
            categoryFilter,
            statusFilter
        ]);


    // ========================================================
    // PROGRAM / CURRICULUM DISPLAY
    // ========================================================

    const getCurriculum =
        (course) => {

            const curriculum =
                course.curriculumCourses?.[0]
                    ?.curriculum;

            if (!curriculum) {

                return "—";

            }

            return (
                curriculum.versionName ||
                curriculum.program?.code ||
                "—"
            );

        };


    // ========================================================
    // CATEGORY
    // ========================================================

    const getCategoryLabel =
        (category) => {

            return (
                categoryLabels[category] ||
                "Other"
            );

        };


    // ========================================================
    // RENDER
    // ========================================================

    return (

        <div className="program-head-course-page">

            {/* =================================================
                HEADER
            ================================================= */}

            <div className="program-head-course-header">

                <div>

                    <h1>
                        Courses Directory
                    </h1>

                    <p>
                        Master Inventory of Academic Courses
                        for your assigned program.
                    </p>

                </div>

            </div>


            {/* =================================================
                FILTERS
            ================================================= */}

            <div className="program-head-course-filters">

                <div className="program-head-filter-title">

                    <Filter size={17} />

                    <span>
                        FILTERS:
                    </span>

                </div>


                {/* PROGRAM */}

                <div className="program-head-filter-field">

                    <span>
                        PROGRAM
                    </span>

                    <div className="program-head-filter-static">

                        Your Assigned Program

                    </div>

                </div>


                {/* CATEGORY */}

                <div className="program-head-filter-field">

                    <span>
                        CATEGORY
                    </span>

                    <select
                        value={
                            categoryFilter
                        }
                        onChange={(event) =>
                            setCategoryFilter(
                                event.target.value
                            )
                        }
                    >

                        <option value="ALL">
                            All Categories
                        </option>

                        <option value="MAJOR">
                            Major
                        </option>

                        <option value="GE">
                            GE
                        </option>

                        <option value="ELECTIVE">
                            Elective
                        </option>

                        <option value="OTHER">
                            Other
                        </option>

                    </select>

                </div>


                {/* STATUS */}

                <div className="program-head-filter-field">

                    <span>
                        STATUS
                    </span>

                    <select
                        value={
                            statusFilter
                        }
                        onChange={(event) =>
                            setStatusFilter(
                                event.target.value
                            )
                        }
                    >

                        <option value="ACTIVE">
                            Active
                        </option>

                        <option value="ARCHIVED">
                            Archived
                        </option>

                        <option value="ALL">
                            All Status
                        </option>

                    </select>

                </div>


                {/* SEARCH */}

                <div className="program-head-course-search">

                    <Search size={17} />

                    <input
                        type="text"
                        placeholder="Search course code or name..."
                        value={search}
                        onChange={(event) =>
                            setSearch(
                                event.target.value
                            )
                        }
                    />

                </div>

            </div>


            {/* =================================================
                ERROR
            ================================================= */}

            {error && (

                <div className="program-head-course-error">

                    {error}

                </div>

            )}


            {/* =================================================
                TABLE
            ================================================= */}

            {loading ? (

                <div className="program-head-course-loading">

                    Loading courses...

                </div>

            ) : (

                <div className="program-head-course-table-card">

                    <table className="program-head-course-table">

                        <thead>

                            <tr>

                                <th>
                                    COURSE
                                    <br />
                                    CODE
                                </th>

                                <th>
                                    COURSE NAME
                                </th>

                                <th>
                                    CURRICULUM
                                </th>

                                <th>
                                    TOTAL
                                    <br />
                                    UNITS
                                </th>

                                <th>
                                    LEC/LAB
                                    <br />
                                    HOURS
                                </th>

                                <th>
                                    CATEGORY
                                </th>

                                <th>
                                    STATUS
                                </th>

                            </tr>

                        </thead>


                        <tbody>

                            {filteredCourses.length === 0 ? (

                                <tr>

                                    <td
                                        colSpan="7"
                                        className="program-head-course-empty"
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


                                            {/* CURRICULUM */}

                                            <td>

                                                {
                                                    getCurriculum(
                                                        course
                                                    )
                                                }

                                            </td>


                                            {/* UNITS */}

                                            <td>

                                                {
                                                    course.units ??
                                                    0
                                                }

                                            </td>


                                            {/* LEC/LAB */}

                                            <td>

                                                {
                                                    course.lectureHours ??
                                                    0
                                                }

                                                {" / "}

                                                {
                                                    course.laboratoryHours ??
                                                    0
                                                }

                                            </td>


                                            {/* CATEGORY */}

                                            <td>

                                                <span
                                                    className={
                                                        `program-head-course-category ${course.category
                                                            ?.toLowerCase()}`
                                                    }
                                                >

                                                    {
                                                        getCategoryLabel(
                                                            course.category
                                                        )
                                                    }

                                                </span>

                                            </td>


                                            {/* STATUS */}

                                            <td>

                                                <span
                                                    className={
                                                        `program-head-course-status ${course.status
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

                                        </tr>

                                    )
                                )

                            )}

                        </tbody>

                    </table>


                    {/* =================================================
                        FOOTER
                    ================================================= */}

                    <div className="program-head-course-footer">

                        <span>

                            Showing{" "}

                            {filteredCourses.length}

                            {" "}of{" "}

                            {courses.length}

                            {" "}subjects

                        </span>

                        <div className="program-head-course-pagination">

                            <button
                                disabled
                            >
                                Previous
                            </button>

                            <button
                                className="active"
                            >
                                1
                            </button>

                            <button
                                disabled
                            >
                                Next
                            </button>

                        </div>

                    </div>

                </div>

            )}

        </div>

    );

}


export default CourseManagement;