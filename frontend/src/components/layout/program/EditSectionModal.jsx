import {
    useEffect,
    useMemo,
    useState
} from "react";

import {
    X
} from "lucide-react";

import {
    updateSection
} from "../../../services/sectionService";


const YEAR_LEVELS = [
    {
        value: 1,
        label: "1st Year"
    },
    {
        value: 2,
        label: "2nd Year"
    },
    {
        value: 3,
        label: "3rd Year"
    },
    {
        value: 4,
        label: "4th Year"
    },
    {
        value: 5,
        label: "5th Year"
    },
    {
        value: 6,
        label: "6th Year"
    }
];


function formatSemester(semester) {

    const labels = {
        FIRST: "1st Semester",
        SECOND: "2nd Semester",
        SUMMER: "Summer"
    };

    return labels[semester] || semester;

}


function EditSectionModal({
    section,
    programs,
    curriculums,
    academicPeriods,
    onClose,
    onUpdated
}) {

    const [formData, setFormData] =
        useState({

            name: "",

            yearLevel: "",

            programId: "",

            academicPeriodId: "",

            curriculumId: ""

        });


    const [loading, setLoading] =
        useState(false);


    const [error, setError] =
        useState("");


    // ========================================================
    // LOAD SECTION
    // ========================================================

    useEffect(() => {

        setFormData({

            name:
                section.name || "",

            yearLevel:
                section.yearLevel || "",

            programId:
                section.programId || "",

            academicPeriodId:
                section.academicPeriodId || "",

            curriculumId:
                section.curriculumId || ""

        });

    }, [
        section
    ]);


    // ========================================================
    // ACTIVE PROGRAMS
    // ========================================================

    const activePrograms =
        useMemo(() => {

            return programs.filter(
                (program) =>
                    program.status === "ACTIVE"
            );

        }, [
            programs
        ]);


    // ========================================================
    // ACTIVE ACADEMIC PERIODS
    // ========================================================

    const activeAcademicPeriods =
        useMemo(() => {

            return academicPeriods.filter(
                (period) =>
                    period.status === "ACTIVE"
            );

        }, [
            academicPeriods
        ]);


    // ========================================================
    // AVAILABLE CURRICULUMS
    // ========================================================

    const availableCurriculums =
        useMemo(() => {

            if (
                !formData.programId ||
                !formData.academicPeriodId
            ) {

                return [];

            }


            return curriculums.filter(
                (curriculum) => {

                    return (
                        Number(
                            curriculum.programId
                        ) ===
                        Number(
                            formData.programId
                        ) &&

                        Number(
                            curriculum.academicPeriodId
                        ) ===
                        Number(
                            formData.academicPeriodId
                        )
                    );

                }
            );

        }, [
            curriculums,
            formData.programId,
            formData.academicPeriodId
        ]);


    // ========================================================
    // CHANGE
    // ========================================================

    const handleChange =
        (event) => {

            const {
                name,
                value
            } = event.target;


            if (name === "programId") {

                setFormData(
                    (previous) => ({

                        ...previous,

                        programId:
                            value,

                        curriculumId:
                            ""

                    })
                );

                return;

            }


            if (
                name ===
                "academicPeriodId"
            ) {

                setFormData(
                    (previous) => ({

                        ...previous,

                        academicPeriodId:
                            value,

                        curriculumId:
                            ""

                    })
                );

                return;

            }


            setFormData(
                (previous) => ({

                    ...previous,

                    [name]:
                        value

                })
            );

        };


    // ========================================================
    // SUBMIT
    // ========================================================

    const handleSubmit =
        async (event) => {

            event.preventDefault();

            setError("");

            if (!formData.name.trim()) {

                setError(
                    "Section name is required."
                );

                return;

            }


            if (!formData.yearLevel) {

                setError(
                    "Please select a year level."
                );

                return;

            }


            if (!formData.programId) {

                setError(
                    "Please select a program."
                );

                return;

            }


            if (
                !formData.academicPeriodId
            ) {

                setError(
                    "Please select an academic period."
                );

                return;

            }


            if (!formData.curriculumId) {

                setError(
                    "Please select a curriculum."
                );

                return;

            }


            try {

                setLoading(true);


                const updated =
                    await updateSection(

                        section.id,

                        {
                            name:
                                formData.name.trim(),

                            yearLevel:
                                Number(
                                    formData.yearLevel
                                ),

                            programId:
                                Number(
                                    formData.programId
                                ),

                            academicPeriodId:
                                Number(
                                    formData.academicPeriodId
                                ),

                            curriculumId:
                                Number(
                                    formData.curriculumId
                                )

                        }

                    );


                onUpdated(updated);

                onClose();


            } catch (error) {

                console.error(error);

                setError(
                    error.message ||
                    "Failed to update section."
                );

            } finally {

                setLoading(false);

            }

        };


    return (

        <div className="modal-overlay">

            <div className="program-modal">

                <div className="modal-header">

                    <h2>
                        Edit Section
                    </h2>

                    <button
                        type="button"
                        className="modal-close"
                        onClick={onClose}
                        disabled={loading}
                    >
                        <X size={24} />
                    </button>

                </div>


                <form
                    onSubmit={handleSubmit}
                >

                    <div className="modal-body">

                        <div className="program-form-grid">

                            {/* SECTION NAME */}

                            <div className="form-group">

                                <label>
                                    SECTION NAME
                                </label>

                                <input
                                    name="name"
                                    value={
                                        formData.name
                                    }
                                    onChange={
                                        handleChange
                                    }
                                    disabled={loading}
                                />

                            </div>


                            {/* PROGRAM */}

                            <div className="form-group">

                                <label>
                                    PROGRAM
                                </label>

                                <select
                                    name="programId"
                                    value={
                                        formData.programId
                                    }
                                    onChange={
                                        handleChange
                                    }
                                    disabled={loading}
                                >

                                    <option value="">
                                        Select Program
                                    </option>

                                    {activePrograms.map(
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
                                                {" — "}
                                                {
                                                    program.name
                                                }
                                            </option>

                                        )
                                    )}

                                </select>

                            </div>


                            {/* ACADEMIC PERIOD */}

                            <div className="form-group">

                                <label>
                                    ACADEMIC PERIOD
                                </label>

                                <select
                                    name="academicPeriodId"
                                    value={
                                        formData.academicPeriodId
                                    }
                                    onChange={
                                        handleChange
                                    }
                                    disabled={loading}
                                >

                                    <option value="">
                                        Select Academic Period
                                    </option>

                                    {activeAcademicPeriods.map(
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

                            </div>


                            {/* CURRICULUM */}

                            <div className="form-group">

                                <label>
                                    CURRICULUM
                                </label>

                                <select
                                    name="curriculumId"
                                    value={
                                        formData.curriculumId
                                    }
                                    onChange={
                                        handleChange
                                    }
                                    disabled={
                                        loading ||
                                        !formData.programId ||
                                        !formData.academicPeriodId ||
                                        availableCurriculums.length === 0
                                    }
                                >

                                    <option value="">

                                        {!formData.programId
                                            ? "Select Program First"
                                            : !formData.academicPeriodId
                                                ? "Select Academic Period First"
                                                : availableCurriculums.length === 0
                                                    ? "No Curriculum Available"
                                                    : "Select Curriculum"}

                                    </option>


                                    {availableCurriculums.map(
                                        (curriculum) => (

                                            <option
                                                key={
                                                    curriculum.id
                                                }
                                                value={
                                                    curriculum.id
                                                }
                                            >

                                                {
                                                    curriculum.versionName || "—"
                                                }

                                            </option>

                                        )
                                    )}

                                </select>

                            </div>


                            {/* YEAR LEVEL */}

                            <div className="form-group">

                                <label>
                                    YEAR LEVEL
                                </label>

                                <select
                                    name="yearLevel"
                                    value={
                                        formData.yearLevel
                                    }
                                    onChange={
                                        handleChange
                                    }
                                    disabled={loading}
                                >

                                    <option value="">
                                        Select Year Level
                                    </option>

                                    {YEAR_LEVELS.map(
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

                        </div>


                        {error && (

                            <div className="form-error">
                                {error}
                            </div>

                        )}

                    </div>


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
                                : "SAVE CHANGES"}
                        </button>

                    </div>

                </form>

            </div>

        </div>

    );

}


export default EditSectionModal;