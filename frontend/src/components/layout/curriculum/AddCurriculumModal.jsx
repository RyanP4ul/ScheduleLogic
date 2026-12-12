import { useState } from "react";
import { X } from "lucide-react";

import {
    createCurriculum
} from "../../../services/curriculumService";
import { sanitizeTextInput } from "../../../utils/sanitizeInput";


function AddCurriculumModal({
    programs,
    academicPeriods,
    onClose,
    onCreated
}) {

    const [formData, setFormData] = useState({
        programId: "",
        academicPeriodId: "",
        versionName: ""
    });


    const [loading, setLoading] =
        useState(false);

    const [error, setError] =
        useState("");


    /*
     * ============================================================
     * HANDLE INPUT
     * ============================================================
     */

    const handleChange = (
        event
    ) => {

        const {
            name,
            value
        } = event.target;


        const sanitizedValue =
            name === "versionName"
                ? sanitizeTextInput(value)
                : value;

        setFormData(
            (previous) => ({
                ...previous,
                [name]: sanitizedValue
            })
        );


        setError("");

    };


    /*
     * ============================================================
     * SELECTED ACADEMIC PERIOD
     * ============================================================
     */

    const selectedAcademicPeriod =
        academicPeriods?.find(
            (period) =>
                String(period.id) ===
                String(
                    formData.academicPeriodId
                )
        );


    /*
     * ============================================================
     * SUBMIT
     * ============================================================
     */

    const handleSubmit = async (
        event
    ) => {

        event.preventDefault();

        setError("");

        /*
         * --------------------------------------------------------
         * PROGRAM
         * --------------------------------------------------------
         */

        if (
            !formData.programId
        ) {

            setError(
                "Please select a program."
            );

            return;

        }


        /*
         * --------------------------------------------------------
         * ACADEMIC PERIOD
         * --------------------------------------------------------
         */

        if (
            !formData.academicPeriodId
        ) {

            setError(
                "Please select an academic period."
            );

            return;

        }


        /*
         * --------------------------------------------------------
         * VERSION
         * --------------------------------------------------------
         */

        if (
            !formData.versionName.trim()
        ) {

            setError(
                "Curriculum name is required."
            );

            return;

        }


        /*
         * --------------------------------------------------------
         * VERIFY SELECTED PERIOD
         * --------------------------------------------------------
         */

        if (!selectedAcademicPeriod) {

            setError(
                "The selected academic period is no longer available."
            );

            return;

        }


        try {

            setLoading(true);


            /*
             * The school year is intentionally taken
             * from the selected AcademicPeriod.
             *
             * The user no longer types it manually.
             */

            const curriculum =
                await createCurriculum({

                    programId:
                        Number(
                            formData.programId
                        ),

                    academicPeriodId:
                        Number(
                            formData.academicPeriodId
                        ),

                    versionName:
                        formData.versionName.trim(),

                    schoolYear:
                        selectedAcademicPeriod.schoolYear

                });


            onCreated(
                curriculum
            );


            onClose();

        } catch (err) {

            console.error(
                "Failed to create curriculum:",
                err
            );


            setError(
                err.message ||
                "Failed to create curriculum."
            );

        } finally {

            setLoading(false);

        }

    };


    /*
     * ============================================================
     * RENDER
     * ============================================================
     */

    return (

        <div className="modal-overlay">

            <div className="curriculum-modal">

                {/* =================================================
                    HEADER
                ================================================= */}

                <div className="modal-header">

                    <div>

                        <h2>
                            Add New Curriculum
                        </h2>

                        <p>
                            Create a curriculum under
                            an existing academic period.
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


                {/* =================================================
                    FORM
                ================================================= */}

                <form
                    onSubmit={
                        handleSubmit
                    }
                >

                    <div className="modal-body">

                        {/* -----------------------------------------
                            CURRICULUM VERSION
                        ----------------------------------------- */}

                        <div className="form-group">

                            <label htmlFor="versionName">

                                CURRICULUM VERSION NAME

                            </label>


                            <input
                                id="versionName"
                                name="versionName"
                                type="text"
                                placeholder="e.g., 2026 Curriculum"
                                value={
                                    formData.versionName
                                }
                                onChange={
                                    handleChange
                                }
                                disabled={
                                    loading
                                }
                            />

                        </div>

                        {/* -----------------------------------------
                            PROGRAM
                        ----------------------------------------- */}

                        <div className="form-group">

                            <label htmlFor="programId">
                                PROGRAM
                            </label>


                            <select
                                id="programId"
                                name="programId"
                                value={
                                    formData.programId
                                }
                                onChange={
                                    handleChange
                                }
                                disabled={
                                    loading ||
                                    !programs?.length
                                }
                            >

                                <option value="">
                                    Select a program
                                </option>


                                {programs?.map(
                                    (program) => (

                                        <option
                                            key={
                                                program.id
                                            }
                                            value={
                                                program.id
                                            }
                                        >

                                            {
                                                program.code
                                            }

                                            {" - "}

                                            {
                                                program.name
                                            }

                                        </option>

                                    )
                                )}

                            </select>


                            {!programs?.length && (

                                <span className="availability-hint">

                                    No programs available.

                                </span>

                            )}

                        </div>


                        {/* -----------------------------------------
                            ACADEMIC PERIOD
                        ----------------------------------------- */}

                        <div className="form-group">

                            <label htmlFor="academicPeriodId">

                                ACADEMIC PERIOD

                            </label>


                            <select
                                id="academicPeriodId"
                                name="academicPeriodId"
                                value={
                                    formData.academicPeriodId
                                }
                                onChange={
                                    handleChange
                                }
                                disabled={
                                    loading ||
                                    !academicPeriods?.length
                                }
                            >

                                <option value="">
                                    Select Academic Period
                                </option>


                                {academicPeriods?.map(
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


                            {!academicPeriods?.length && (

                                <span className="availability-hint">

                                    No active academic periods
                                    available. Create an
                                    academic period first.

                                </span>

                            )}

                        </div>


                        {/* -----------------------------------------
                            SELECTED PERIOD INFORMATION
                        ----------------------------------------- */}

                        {selectedAcademicPeriod && (

                            <div className="academic-period-hint">

                                <strong>
                                    Academic Year:
                                </strong>

                                {" "}

                                {
                                    selectedAcademicPeriod.schoolYear
                                }

                                {" · "}

                                {
                                    formatSemester(
                                        selectedAcademicPeriod.semester
                                    )
                                }

                            </div>

                        )}

                        {/* -----------------------------------------
                            ERROR
                        ----------------------------------------- */}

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
                            disabled={
                                loading
                            }
                        >
                            CANCEL
                        </button>


                        <button
                            type="submit"
                            className="modal-submit"
                            disabled={
                                loading ||
                                !academicPeriods?.length
                            }
                        >

                            {
                                loading
                                    ? "ADDING..."
                                    : "ADD CURRICULUM"
                            }

                        </button>

                    </div>

                </form>

            </div>

        </div>

    );

}


/*
 * ============================================================
 * SEMESTER FORMATTER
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


export default AddCurriculumModal;