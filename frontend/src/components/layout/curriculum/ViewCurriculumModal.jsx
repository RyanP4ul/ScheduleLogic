import { createPortal } from "react-dom";
import { CalendarDays, X } from "lucide-react";


function ViewCurriculumModal({
    curriculum,
    loading,
    error,
    onClose
}) {

    const courses =
        Array.isArray(
            curriculum?.curriculumCourses
        )
            ? curriculum.curriculumCourses
            : [];


    const program =
        curriculum?.program;


    const academicPeriod =
        curriculum?.academicPeriod;


    const courseCount =
        courses.length;


    const lectureHours =
        courses.reduce(
            (total, item) =>
                total +
                Number(
                    item.course?.lectureHours ||
                    item.lectureHours ||
                    0
                ),
            0
        );


    const laboratoryHours =
        courses.reduce(
            (total, item) =>
                total +
                Number(
                    item.course?.laboratoryHours ||
                    item.laboratoryHours ||
                    0
                ),
            0
        );


    const creditUnits =
        courses.reduce(
            (total, item) =>
                total +
                Number(
                    item.course?.units ||
                    item.units ||
                    0
                ),
            0
        );


    const formatSemester = (
        semester
    ) => {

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

    };


    const formatCategory = (
        category
    ) => {

        if (category === "MAJOR") {
            return "Major";
        }

        if (category === "GE") {
            return "General Education";
        }

        if (category === "ELECTIVE") {
            return "Elective";
        }

        if (category === "OTHER") {
            return "Other";
        }

        return category || "—";

    };


    const formatStatus = (
        status
    ) => {

        if (status === "ACTIVE") {
            return "Active";
        }

        if (status === "ARCHIVED") {
            return "Archived";
        }

        return status || "—";

    };


    /*
     * ============================================================
     * MODAL
     * ============================================================
     */

    const modal = (

        <div
            className="modal-overlay"
            onMouseDown={(event) => {

                if (
                    event.target ===
                    event.currentTarget
                ) {
                    onClose();
                }

            }}
        >

            <div
                className="curriculum-modal curriculum-view-modal"
                onMouseDown={(event) =>
                    event.stopPropagation()
                }
            >

                {/* ==================================================
                    HEADER
                ================================================== */}

                <div className="modal-header">

                    <div>

                        <h2>
                            Curriculum Details
                        </h2>

                        <p>
                            View curriculum information
                            and assigned courses.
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


                {/* ==================================================
                    LOADING
                ================================================== */}

                {loading && (

                    <div className="curriculum-view-loading">

                        <div className="curriculum-spinner" />

                        <p>
                            Loading curriculum details...
                        </p>

                    </div>

                )}


                {/* ==================================================
                    ERROR
                ================================================== */}

                {!loading && error && (

                    <div className="curriculum-view-error">

                        <strong>
                            Unable to load curriculum
                        </strong>

                        <p>
                            {error}
                        </p>

                    </div>

                )}


                {/* ==================================================
                    CURRICULUM DETAILS
                ================================================== */}

                {!loading &&
                    !error &&
                    curriculum && (

                        <div className="curriculum-view-body">

                            <div className="curriculum-view-info-grid">

                                <div className="curriculum-view-info-item">

                                    <span>
                                        CURRICULUM NAME
                                    </span>

                                    <strong>
                                        {
                                            curriculum.versionName ||
                                            "—"
                                        }
                                    </strong>

                                </div>


                                <div className="curriculum-view-info-item">

                                    <span>
                                        VERSION
                                    </span>

                                    <strong>
                                        {
                                            curriculum.versionName ||
                                            "—"
                                        }
                                    </strong>

                                </div>


                                <div className="curriculum-view-info-item">

                                    <span>
                                        PROGRAM
                                    </span>

                                    <strong>
                                        {program?.code
                                            ? `${program.code} - ${program.name}`
                                            : program?.name || "—"}
                                    </strong>

                                </div>


                                <div className="curriculum-view-info-item">

                                    <span>
                                        SCHOOL YEAR
                                    </span>

                                    <strong>
                                        {
                                            curriculum.schoolYear ||
                                            "—"
                                        }
                                    </strong>

                                </div>


                                <div className="curriculum-view-info-item">

                                    <span>
                                        ACADEMIC PERIOD
                                    </span>

                                    <strong>

                                        {academicPeriod
                                            ? `${academicPeriod.schoolYear || curriculum.schoolYear || "—"} — ${formatSemester(academicPeriod.semester)}`
                                            : "—"}

                                    </strong>

                                </div>


                                <div className="curriculum-view-info-item">

                                    <span>
                                        STATUS
                                    </span>

                                    <strong>
                                        {
                                            formatStatus(
                                                curriculum.status
                                            )
                                        }
                                    </strong>

                                </div>

                            </div>


                            {/* ==================================================
                            SUMMARY
                        ================================================== */}

                            <div className="curriculum-view-summary">

                                <div className="curriculum-view-summary-card">

                                    <span>
                                        COURSES
                                    </span>

                                    <strong>
                                        {courseCount}
                                    </strong>

                                </div>


                                <div className="curriculum-view-summary-card">

                                    <span>
                                        LECTURE
                                    </span>

                                    <strong>
                                        {lectureHours}
                                    </strong>

                                </div>


                                <div className="curriculum-view-summary-card">

                                    <span>
                                        LABORATORY
                                    </span>

                                    <strong>
                                        {laboratoryHours}
                                    </strong>

                                </div>


                                <div className="curriculum-view-summary-card">

                                    <span>
                                        CREDIT UNITS
                                    </span>

                                    <strong>
                                        {creditUnits}
                                    </strong>

                                </div>

                            </div>


                            {/* ==================================================
                            COURSES
                        ================================================== */}

                            <div className="curriculum-view-courses">

                                <div className="curriculum-view-courses-header">

                                    <div>

                                        <h3>
                                            Curriculum Courses
                                        </h3>

                                        <span>
                                            {courseCount} course
                                            {courseCount !== 1
                                                ? "s"
                                                : ""} assigned
                                        </span>

                                    </div>

                                </div>


                                {courses.length === 0 ? (

                                    <div className="curriculum-view-empty">

                                        <CalendarDays
                                            size={32}
                                        />

                                        <p>
                                            No courses have
                                            been assigned to
                                            this curriculum.
                                        </p>

                                    </div>

                                ) : (

                                    <div className="curriculum-view-course-table-wrapper">

                                        <table className="curriculum-view-course-table">

                                            <thead>

                                                <tr>

                                                    <th>
                                                        YEAR
                                                    </th>

                                                    <th>
                                                        SEMESTER
                                                    </th>

                                                    <th>
                                                        CODE
                                                    </th>

                                                    <th>
                                                        COURSE NAME
                                                    </th>

                                                    <th>
                                                        CATEGORY
                                                    </th>

                                                    <th>
                                                        LEC
                                                    </th>

                                                    <th>
                                                        LAB
                                                    </th>

                                                    <th>
                                                        UNITS
                                                    </th>

                                                    <th>
                                                        STATUS
                                                    </th>

                                                </tr>

                                            </thead>


                                            <tbody>

                                                {courses.map(
                                                    (
                                                        item,
                                                        index
                                                    ) => {

                                                        const course =
                                                            item.course ||
                                                            item;


                                                        return (

                                                            <tr
                                                                key={
                                                                    item.id ??
                                                                    course.id ??
                                                                    index
                                                                }
                                                            >

                                                                <td>
                                                                    {item.yearLevel != null
                                                                        ? `Year ${item.yearLevel}`
                                                                        : item.track
                                                                            ? `Track: ${item.track}`
                                                                            : "Elective"}
                                                                </td>


                                                                <td>
                                                                    {item.semester
                                                                        ? formatSemester(item.semester)
                                                                        : item.isTrackElective
                                                                            ? "Track Elective"
                                                                            : "—"}
                                                                </td>


                                                                <td>

                                                                    <strong>
                                                                        {
                                                                            course.code ||
                                                                            "—"
                                                                        }
                                                                    </strong>

                                                                </td>


                                                                <td>

                                                                    <strong>
                                                                        {
                                                                            course.name ||
                                                                            "—"
                                                                        }
                                                                    </strong>

                                                                </td>


                                                                <td>
                                                                    {
                                                                        formatCategory(
                                                                            course.category
                                                                        )
                                                                    }
                                                                </td>


                                                                <td>
                                                                    {
                                                                        Number(
                                                                            course.lectureHours ||
                                                                            0
                                                                        )
                                                                    }
                                                                </td>


                                                                <td>
                                                                    {
                                                                        Number(
                                                                            course.laboratoryHours ||
                                                                            0
                                                                        )
                                                                    }
                                                                </td>


                                                                <td>
                                                                    {
                                                                        Number(
                                                                            course.units ||
                                                                            0
                                                                        )
                                                                    }
                                                                </td>


                                                                <td>

                                                                    <span
                                                                        className={
                                                                            course.status ===
                                                                                "ACTIVE"
                                                                                ? "curriculum-view-status active"
                                                                                : "curriculum-view-status"
                                                                        }
                                                                    >

                                                                        {
                                                                            formatStatus(
                                                                                course.status
                                                                            )
                                                                        }

                                                                    </span>

                                                                </td>

                                                            </tr>

                                                        );

                                                    }
                                                )}

                                            </tbody>

                                        </table>

                                    </div>

                                )}

                            </div>

                        </div>

                    )}


                {/* ==================================================
                    FOOTER
                ================================================== */}

                <div className="modal-footer">

                    <button
                        type="button"
                        className="modal-cancel"
                        onClick={onClose}
                        disabled={loading}
                    >
                        CLOSE
                    </button>

                </div>

            </div>

        </div>

    );


    /*
     * ============================================================
     * RENDER THROUGH PORTAL
     * ============================================================
     */

    return createPortal(
        modal,
        document.body
    );

}


export default ViewCurriculumModal;