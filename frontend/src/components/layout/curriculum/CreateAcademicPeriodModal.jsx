import { useState } from "react";
import { createPortal } from "react-dom";
import {
    CalendarDays,
    X
} from "lucide-react";

import {
    createAcademicPeriod
} from "../../../services/academicPeriodService";
import { sanitizeTextInput } from "../../../utils/sanitizeInput";


function CreateAcademicPeriodModal({
    onClose,
    onCreated
}) {

    const [formData, setFormData] = useState({
        schoolYear: "",
        semester: "",
        remarks: ""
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
            name === "schoolYear" || name === "remarks"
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
     * VALIDATE SCHOOL YEAR
     * ============================================================
     */

    const isValidSchoolYear = (
        schoolYear
    ) => {

        return /^\d{4}-\d{4}$/.test(
            schoolYear
        );

    };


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
         * SCHOOL YEAR
         * --------------------------------------------------------
         */

        const schoolYear =
            formData.schoolYear.trim();


        if (!schoolYear) {

            setError(
                "School year is required."
            );

            return;

        }


        if (!isValidSchoolYear(
            schoolYear
        )) {

            setError(
                "School year must use the format YYYY-YYYY, for example 2026-2027."
            );

            return;

        }


        const [
            startYear,
            endYear
        ] = schoolYear.split("-").map(
            Number
        );


        if (
            endYear !==
            startYear + 1
        ) {

            setError(
                "The second year of the school year must be one year after the first."
            );

            return;

        }


        /*
         * --------------------------------------------------------
         * SEMESTER
         * --------------------------------------------------------
         */

        if (!formData.semester) {

            setError(
                "Please select a semester."
            );

            return;

        }


        try {

            setLoading(true);


            const response =
                await createAcademicPeriod({

                    schoolYear,

                    semester:
                        formData.semester,

                    remarks:
                        formData.remarks.trim() ||
                        undefined

                });


            const newAcademicPeriod =
                response?.academicPeriod ||
                response?.data ||
                response;


            onCreated(
                newAcademicPeriod
            );

        } catch (err) {

            console.error(
                "Failed to create academic period:",
                err
            );


            setError(
                err.message ||
                "Failed to create academic period."
            );

        } finally {

            setLoading(false);

        }

    };


    /*
     * ============================================================
     * MODAL
     * ============================================================
     */

    const modal = (

        <div className="modal-overlay">

            <div className="curriculum-modal">

                {/* =================================================
                    HEADER
                ================================================= */}

                <div className="modal-header">

                    <div>

                        <h2>
                            Create Academic Period
                        </h2>

                        <p>
                            Create an academic year and
                            semester before adding curricula.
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
                            SCHOOL YEAR
                        ----------------------------------------- */}

                        <div className="form-group">

                            <label htmlFor="schoolYear">

                                SCHOOL YEAR

                            </label>


                            <input
                                id="schoolYear"
                                name="schoolYear"
                                type="text"
                                placeholder="e.g., 2026-2027"
                                value={
                                    formData.schoolYear
                                }
                                onChange={
                                    handleChange
                                }
                                disabled={
                                    loading
                                }
                                maxLength={9}
                            />


                            <span className="availability-hint">

                                Enter the school year using
                                the format YYYY-YYYY.

                            </span>

                        </div>


                        {/* -----------------------------------------
                            SEMESTER
                        ----------------------------------------- */}

                        <div className="form-group">

                            <label htmlFor="semester">

                                SEMESTER

                            </label>


                            <select
                                id="semester"
                                name="semester"
                                value={
                                    formData.semester
                                }
                                onChange={
                                    handleChange
                                }
                                disabled={
                                    loading
                                }
                            >

                                <option value="">
                                    Select Semester
                                </option>


                                <option value="FIRST">
                                    1st Semester
                                </option>


                                <option value="SECOND">
                                    2nd Semester
                                </option>


                                <option value="SUMMER">
                                    Summer
                                </option>

                            </select>

                        </div>


                        {/* -----------------------------------------
                            REMARKS
                        ----------------------------------------- */}

                        <div className="form-group">

                            <label htmlFor="remarks">

                                REMARKS

                            </label>


                            <textarea
                                id="remarks"
                                name="remarks"
                                rows="3"
                                placeholder="Optional remarks about this academic period"
                                value={
                                    formData.remarks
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
                            INFORMATION
                        ----------------------------------------- */}

                        <div className="archive-warning">

                            <CalendarDays
                                size={18}
                            />

                            <p>

                                The new academic period will
                                be created as <strong>ACTIVE</strong>.
                                You can use it immediately when
                                creating a curriculum.

                            </p>

                        </div>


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
                                loading
                            }
                        >

                            {
                                loading
                                    ? "CREATING..."
                                    : "CREATE ACADEMIC PERIOD"
                            }

                        </button>

                    </div>

                </form>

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


export default CreateAcademicPeriodModal;