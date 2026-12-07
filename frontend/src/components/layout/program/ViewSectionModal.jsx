import React from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

const formatSemester = (semester) => {
    const semesterMap = {
        FIRST: "1st Semester",
        SECOND: "2nd Semester",
        SUMMER: "Summer",
    };

    return semesterMap[semester] || semester || "—";
};

const formatAcademicPeriod = (academicPeriod) => {
    if (!academicPeriod) return "—";

    return `${academicPeriod.schoolYear} • ${formatSemester(
        academicPeriod.semester
    )}`;
};

const ViewSectionModal = ({ section, onClose }) => {
    if (!section) return null;

    return createPortal(
        <div className="modal-overlay">
            <div className="view-section-modal">

                {/* ============================================================
                    HEADER
                ============================================================ */}

                <div className="modal-header">
                    <div>
                        <h2>Section Details</h2>

                        <p>
                            View section information
                        </p>
                    </div>

                    <button
                        type="button"
                        className="modal-close"
                        onClick={onClose}
                        aria-label="Close"
                    >
                        <X size={20} />
                    </button>
                </div>


                {/* ============================================================
                    BODY
                ============================================================ */}

                <div className="modal-body">

                    <div className="section-details-grid">

                        {/* SECTION NAME */}

                        <div className="section-detail-item">
                            <span className="section-detail-label">
                                Section
                            </span>

                            <span className="section-detail-value">
                                {section.name || "—"}
                            </span>
                        </div>


                        {/* PROGRAM */}

                        <div className="section-detail-item">
                            <span className="section-detail-label">
                                Program
                            </span>

                            <span className="section-detail-value">
                                {section.program?.name || "—"}
                            </span>
                        </div>


                        {/* PROGRAM CODE */}

                        <div className="section-detail-item">
                            <span className="section-detail-label">
                                Program Code
                            </span>

                            <span className="section-detail-value">
                                {section.program?.code || "—"}
                            </span>
                        </div>


                        {/* CURRICULUM */}

                        <div className="section-detail-item">
                            <span className="section-detail-label">
                                Curriculum
                            </span>

                            <span className="section-detail-value">
                                {section.curriculum?.versionName || "—"}
                            </span>
                        </div>


                        {/* ACADEMIC PERIOD */}

                        <div className="section-detail-item">
                            <span className="section-detail-label">
                                Academic Period
                            </span>

                            <span className="section-detail-value">
                                {formatAcademicPeriod(
                                    section.academicPeriod
                                )}
                            </span>
                        </div>


                        {/* YEAR LEVEL */}

                        <div className="section-detail-item">
                            <span className="section-detail-label">
                                Year Level
                            </span>

                            <span className="section-detail-value">
                                {section.yearLevel || "—"}
                            </span>
                        </div>


                        {/* STATUS */}

                        <div className="section-detail-item">
                            <span className="section-detail-label">
                                Status
                            </span>

                            <span className="section-detail-value">
                                {section.status || "—"}
                            </span>
                        </div>

                    </div>


                    {/* ========================================================
                        SUBJECTS
                    ======================================================== */}

                    <div className="section-subjects">

                        <h3>Subjects</h3>

                        {section.subjects?.length > 0 ? (

                            <div className="section-subject-list">

                                {section.subjects.map(
                                    (subject) => (
                                        <div
                                            key={subject.id}
                                            className="section-subject-item"
                                        >
                                            <div>
                                                <strong>
                                                    {subject.code || "—"}
                                                </strong>

                                                <span>
                                                    {subject.name || "—"}
                                                </span>
                                            </div>
                                        </div>
                                    )
                                )}

                            </div>

                        ) : (

                            <p className="empty-section-message">
                                No subjects assigned to this section.
                            </p>

                        )}

                    </div>

                </div>


                {/* ============================================================
                    FOOTER
                ============================================================ */}

                <div className="modal-footer">

                    <button
                        type="button"
                        className="modal-cancel"
                        onClick={onClose}
                    >
                        Close
                    </button>

                </div>

            </div>
        </div>,
        document.body
    );
};

export default ViewSectionModal;