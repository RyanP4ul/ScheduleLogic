import { createPortal } from "react-dom";

import {
    X
} from "lucide-react";

import "../../../styles/admin/courseManagement.css";


// ============================================================
// HELPERS
// ============================================================

const getYearLevelLabel = (yearLevel) => {

    if (yearLevel === 1) {
        return "1st Year";
    }

    if (yearLevel === 2) {
        return "2nd Year";
    }

    if (yearLevel === 3) {
        return "3rd Year";
    }

    if (yearLevel === 4) {
        return "4th Year";
    }

    if (yearLevel) {
        return `${yearLevel}th Year`;
    }

    return "N/A";

};


const getSemesterLabel = (semester) => {

    if (semester === "FIRST") {
        return "First Semester";
    }

    if (semester === "SECOND") {
        return "Second Semester";
    }

    if (semester === "SUMMER") {
        return "Summer";
    }

    return "N/A";

};


const getCategoryLabel = (category) => {

    if (category === "MAJOR") {
        return "Major";
    }

    if (category === "GE") {
        return "General Education";
    }

    if (category === "ELECTIVE") {
        return "Elective";
    }

    return "Other";

};


// ============================================================
// COMPONENT
// ============================================================

function ViewCourseModal({
    course,
    onClose
}) {

    if (!course) {
        return null;
    }


    const curriculumCourses =
        course.curriculumCourses || [];


    const prerequisites =
        course.prerequisites || [];


    // ========================================================
    // MODAL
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
                            Course Details
                        </h2>

                        <p>
                            Complete academic course information.
                        </p>

                    </div>


                    <button
                        type="button"
                        className="modal-close"
                        onClick={onClose}
                        aria-label="Close modal"
                    >

                        <X size={20} />

                    </button>

                </div>


                {/* =================================================
                    BODY
                ================================================= */}

                <div className="modal-body course-modal-body">


                    {/* =================================================
                        COURSE HEADER
                    ================================================= */}

                    <div
                        style={{
                            marginBottom: "24px"
                        }}
                    >

                        <div
                            style={{
                                fontSize: "13px",
                                fontWeight: "700",
                                letterSpacing: "0.5px",
                                color: "#6b7280",
                                marginBottom: "6px"
                            }}
                        >

                            COURSE

                        </div>


                        <div
                            style={{
                                fontSize: "24px",
                                fontWeight: "700",
                                marginBottom: "4px"
                            }}
                        >

                            {course.code}

                        </div>


                        <div
                            style={{
                                fontSize: "15px",
                                color: "#6b7280"
                            }}
                        >

                            {course.name}

                        </div>

                    </div>


                    {/* =================================================
                        BASIC INFORMATION
                    ================================================= */}

                    <div className="course-form-grid">


                        {/* COURSE CODE */}

                        <div className="form-group">

                            <label>
                                COURSE CODE
                            </label>

                            <input
                                type="text"
                                value={
                                    course.code || ""
                                }
                                disabled
                                readOnly
                            />

                        </div>


                        {/* COURSE NAME */}

                        <div className="form-group">

                            <label>
                                COURSE NAME
                            </label>

                            <input
                                type="text"
                                value={
                                    course.name || ""
                                }
                                disabled
                                readOnly
                            />

                        </div>


                        {/* CATEGORY */}

                        <div className="form-group">

                            <label>
                                CATEGORY
                            </label>

                            <input
                                type="text"
                                value={
                                    getCategoryLabel(
                                        course.category
                                    )
                                }
                                disabled
                                readOnly
                            />

                        </div>


                        {/* UNITS */}

                        <div className="form-group">

                            <label>
                                TOTAL UNITS
                            </label>

                            <input
                                type="text"
                                value={
                                    course.units ?? 0
                                }
                                disabled
                                readOnly
                            />

                        </div>


                        {/* LECTURE HOURS */}

                        <div className="form-group">

                            <label>
                                LECTURE HOURS
                            </label>

                            <input
                                type="text"
                                value={
                                    course.lectureHours ?? 0
                                }
                                disabled
                                readOnly
                            />

                        </div>


                        {/* LAB HOURS */}

                        <div className="form-group">

                            <label>
                                LAB HOURS
                            </label>

                            <input
                                type="text"
                                value={
                                    course.laboratoryHours ?? 0
                                }
                                disabled
                                readOnly
                            />

                        </div>

                    </div>


                    {/* =================================================
                        STATUS
                    ================================================= */}

                    <div
                        style={{
                            marginTop: "24px"
                        }}
                    >

                        <label
                            style={{
                                display: "block",
                                fontSize: "12px",
                                fontWeight: "700",
                                marginBottom: "8px"
                            }}
                        >

                            STATUS

                        </label>


                        <span
                            className={
                                `course-status ${course.status?.toLowerCase()}`
                            }
                        >

                            {
                                course.status ===
                                    "ARCHIVED"
                                    ? "ARCHIVED"
                                    : "ACTIVE"
                            }

                        </span>

                    </div>


                    {/* =================================================
                        CURRICULUM INFORMATION
                    ================================================= */}

                    <div
                        style={{
                            marginTop: "28px"
                        }}
                    >

                        <div
                            style={{
                                fontSize: "13px",
                                fontWeight: "700",
                                marginBottom: "12px"
                            }}
                        >

                            CURRICULUM ASSIGNMENTS

                        </div>


                        {curriculumCourses.length === 0 ? (

                            <div className="selected-prerequisites-empty">

                                No curriculum assignment found.

                            </div>

                        ) : (

                            <div className="selected-prerequisite-list">

                                {curriculumCourses.map(
                                    (item) => {

                                        const curriculum =
                                            item.curriculum;


                                        const program =
                                            curriculum?.program;


                                        return (

                                            <div
                                                key={
                                                    item.id
                                                }
                                                className="selected-prerequisite-item"
                                            >

                                                <div>

                                                    <strong>
                                                        {
                                                            curriculum?.versionName ||
                                                            "Unknown Curriculum"
                                                        }
                                                    </strong>


                                                    <span>
                                                        {
                                                            curriculum?.schoolYear ||
                                                            "No school year"
                                                        }
                                                    </span>


                                                    <span>

                                                        Program:{" "}

                                                        {
                                                            program?.code ||
                                                            program?.name ||
                                                            "N/A"
                                                        }

                                                        {item.yearLevel != null && (
                                                            <>
                                                                {" • "}
                                                                {getYearLevelLabel(item.yearLevel)}
                                                            </>
                                                        )}

                                                        {item.semester && (
                                                            <>
                                                                {" • "}
                                                                {getSemesterLabel(item.semester)}
                                                            </>
                                                        )}

                                                        {item.track && (
                                                            <>
                                                                {" • "}
                                                                {`Track: ${item.track}`}
                                                            </>
                                                        )}

                                                        {item.isElectiveSlot && (
                                                            <>
                                                                {" • "}
                                                                Elective Slot
                                                            </>
                                                        )}

                                                    </span>

                                                </div>

                                            </div>

                                        );

                                    }
                                )}

                            </div>

                        )}

                    </div>


                    {/* =================================================
                        PREREQUISITES
                    ================================================= */}

                    <div
                        style={{
                            marginTop: "28px"
                        }}
                    >

                        <div
                            style={{
                                fontSize: "13px",
                                fontWeight: "700",
                                marginBottom: "12px"
                            }}
                        >

                            PREREQUISITES

                        </div>


                        {prerequisites.length === 0 ? (

                            <div className="selected-prerequisites-empty">

                                No prerequisites.

                            </div>

                        ) : (

                            <div className="selected-prerequisite-list">

                                {prerequisites.map(
                                    (prerequisite) => (

                                        <div
                                            key={
                                                prerequisite.id
                                            }
                                            className="selected-prerequisite-item"
                                        >

                                            <div>

                                                <strong>
                                                    {
                                                        prerequisite.code
                                                    }
                                                </strong>

                                                <span>
                                                    {
                                                        prerequisite.name
                                                    }
                                                </span>

                                            </div>

                                        </div>

                                    )
                                )}

                            </div>

                        )}

                    </div>

                </div>


                {/* =================================================
                    FOOTER
                ================================================= */}

                <div className="modal-footer">

                    <button
                        type="button"
                        className="modal-cancel"
                        onClick={onClose}
                    >

                        CLOSE

                    </button>

                </div>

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


export default ViewCourseModal;