import {
    X,
    Hash,
    Users,
    CalendarDays,
    Clock3,
    Activity
} from "lucide-react";


const formatDate = (date) => {

    if (!date) {
        return "—";
    }

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
        return "—";
    }

    return parsedDate.toLocaleDateString(
        "en-US",
        {
            month: "long",
            day: "numeric",
            year: "numeric"
        }
    );
};


const formatDateTime = (date) => {

    if (!date) {
        return "—";
    }

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
        return "—";
    }

    return parsedDate.toLocaleString(
        "en-US",
        {
            month: "short",
            day: "numeric",
            year: "numeric",
            hour: "numeric",
            minute: "2-digit"
        }
    );
};


function ViewProgramModal({
    program,
    onClose
}) {

    if (!program) {
        return null;
    }


    const assignedUsers =
        program?._count?.users ?? 0;


    return (
        <div className="modal-overlay">

            <div className="program-sections-modal">

                {/* =====================================================
                    HEADER
                ===================================================== */}

                <div className="modal-header">

                    <div>

                        <h2>
                            {program.name ||
                                "Program Details"}
                        </h2>

                        <p>
                            {program.code ||
                                "—"}{" "}
                            • Program Details
                        </p>

                    </div>


                    <button
                        type="button"
                        className="modal-close"
                        onClick={onClose}
                    >
                        <X size={24} />
                    </button>

                </div>


                {/* =====================================================
                    BODY
                ===================================================== */}

                <div className="modal-body">

                    {/* =================================================
                        PROGRAM OVERVIEW
                    ================================================= */}

                    <div className="program-details-heading">

                        <div>

                            <h3>
                                Program Overview
                            </h3>

                            <span className="program-section-description">
                                Basic information about this academic
                                program.
                            </span>

                        </div>

                    </div>


                    <div className="program-details-grid">

                        {/* PROGRAM CODE */}

                        <div className="program-detail-item">

                            <Hash size={20} />

                            <span className="program-detail-label">
                                PROGRAM CODE
                            </span>

                            <strong>
                                {program.code ||
                                    "—"}
                            </strong>

                        </div>


                        {/* STATUS */}

                        <div className="program-detail-item">

                            <Activity size={20} />

                            <span className="program-detail-label">
                                STATUS
                            </span>

                            <strong
                                className={
                                    program.status ===
                                    "ACTIVE"
                                        ? "program-status-text active"
                                        : "program-status-text archived"
                                }
                            >
                                {program.status ||
                                    "—"}
                            </strong>

                        </div>


                        {/* ASSIGNED USERS */}

                        <div className="program-detail-item">

                            <Users size={20} />

                            <span className="program-detail-label">
                                ASSIGNED USERS
                            </span>

                            <strong>
                                {assignedUsers}
                            </strong>

                        </div>


                        {/* CREATED DATE */}

                        <div className="program-detail-item">

                            <CalendarDays
                                size={20}
                            />

                            <span className="program-detail-label">
                                CREATED
                            </span>

                            <strong>
                                {formatDate(
                                    program.createdAt
                                )}
                            </strong>

                        </div>

                    </div>


                    {/* =================================================
                        PROGRAM INFORMATION
                    ================================================= */}

                    <div className="program-information">

                        <div className="program-information-header">

                            <div>

                                <h3>
                                    Program Information
                                </h3>

                                <p>
                                    Additional information about
                                    this program record.
                                </p>

                            </div>

                        </div>


                        <div className="program-information-row">

                            <div>

                                <span className="program-detail-label">
                                    PROGRAM NAME
                                </span>

                                <strong>
                                    {program.name ||
                                        "—"}
                                </strong>

                            </div>


                            <div>

                                <span className="program-detail-label">
                                    LAST UPDATED
                                </span>

                                <strong>
                                    {formatDateTime(
                                        program.updatedAt
                                    )}
                                </strong>

                            </div>

                        </div>

                    </div>

                </div>


                {/* =====================================================
                    FOOTER
                ===================================================== */}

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
}


export default ViewProgramModal;