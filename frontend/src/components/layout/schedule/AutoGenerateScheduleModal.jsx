import { createPortal } from "react-dom";
import { useEffect, useState } from "react";
import {
    CalendarPlus,
    Check,
    ChevronLeft,
    LoaderCircle,
    X
} from "lucide-react";

import {
    generateSchedules,
    confirmSchedules
} from "../../../services/scheduleService";

import {
    getPrograms
} from "../../../services/programService";

import {
    formatTime
} from "../../../utils/timeFormatter";

import "../../../styles/admin/autoGenerateScheduleModal.css";


function AutoGenerateScheduleModal({
    onClose,
    onConfirmed,
    programHeadMode = false,
    assignedProgramId = null,
    initialSemester = ""
}) {

    // ============================================================
    // DATA
    // ============================================================

    const [programs, setPrograms] =
        useState([]);

    const [generatedSchedules, setGeneratedSchedules] =
        useState([]);


    // ============================================================
    // FORM
    // ============================================================

    const [programId, setProgramId] =
        useState("");

    const [semester, setSemester] =
        useState(initialSemester || "FIRST");


    // ============================================================
    // STATE
    // ============================================================

    const [loadingPrograms, setLoadingPrograms] =
        useState(true);

    const [generating, setGenerating] =
        useState(false);

    const [confirming, setConfirming] =
        useState(false);

    const [step, setStep] =
        useState("setup");

    const [error, setError] =
        useState("");

    const [success, setSuccess] =
        useState("");


    // ============================================================
    // LOAD PROGRAMS
    // ============================================================

    useEffect(() => {
        loadPrograms();
    }, [programHeadMode, assignedProgramId]);


    const loadPrograms = async () => {

        try {

            setLoadingPrograms(true);
            setError("");

            const data =
                await getPrograms();

            const activePrograms =
                Array.isArray(data)
                    ? data.filter(
                        (program) =>
                            program.status === "ACTIVE"
                    )
                    : [];

            setPrograms(activePrograms);

            if (programHeadMode && assignedProgramId) {
                const assignedProgram = activePrograms.find(
                    (program) =>
                        Number(program.id) === Number(assignedProgramId)
                );

                if (assignedProgram) {
                    setProgramId(String(assignedProgram.id));
                } else {
                    setProgramId("");
                    setError(
                        "Your assigned program is unavailable or inactive."
                    );
                }
            } else if (activePrograms.length > 0) {
                setProgramId(String(activePrograms[0].id));
            } else {
                setProgramId("");
            }

        } catch (error) {

            console.error(
                "Failed to load programs:",
                error
            );

            setError(
                error.message ||
                "Failed to load programs."
            );

        } finally {

            setLoadingPrograms(false);

        }

    };


    // ============================================================
    // GENERATE
    // ============================================================

    const handleGenerate = async () => {

        if (!programId) {

            setError(
                "Please select a program."
            );

            return;

        }

        setError("");
        setSuccess("");
        setGeneratedSchedules([]);
        setGenerating(true);

        try {

            const response =
                await generateSchedules(
                    Number(programId),
                    semester
                );

            const generated =
                Array.isArray(response?.generated)
                    ? response.generated
                    : [];


            // ====================================================
            // NOTHING GENERATED
            // ====================================================

            if (generated.length === 0) {

                const failed =
                    Array.isArray(response?.failed)
                        ? response.failed
                        : [];


                if (failed.length > 0) {

                    const failureMessage =
                        failed
                            .slice(0, 5)
                            .map((failure) => {

                                const course =
                                    failure.courseCode
                                        ? `${failure.courseCode}: `
                                        : "";

                                return (
                                    course +
                                    (
                                        failure.reason ||
                                        "Unable to generate schedule."
                                    )
                                );

                            })
                            .join(" | ");


                    setError(
                        failureMessage ||
                        response?.message ||
                        "No schedules could be generated for the selected program and semester."
                    );

                } else {

                    setError(
                        response?.message ||
                        "No schedules could be generated for the selected program and semester."
                    );

                }

                return;

            }


            // ====================================================
            // SUCCESSFUL GENERATION
            // ====================================================

            setGeneratedSchedules(
                generated
            );

            setStep("preview");

        } catch (error) {

            console.error(
                "Schedule generation error:",
                error
            );

            setError(
                error.message ||
                "Failed to generate schedules."
            );

        } finally {

            setGenerating(false);

        }

    };


    // ============================================================
    // CONFIRM
    // ============================================================

    const handleConfirm = async () => {

        if (
            !programId ||
            generatedSchedules.length === 0
        ) {

            return;

        }


        try {

            setConfirming(true);
            setError("");
            setSuccess("");


            /*
             * The generator response contains additional
             * information such as course, faculty, room,
             * section, and meetingType.
             *
             * The confirm endpoint only needs these fields.
             */

            const schedules =
                generatedSchedules.map(
                    (schedule) => ({

                        courseId:
                            schedule.courseId,

                        facultyId:
                            schedule.facultyId,

                        sectionId:
                            schedule.sectionId,

                        roomId:
                            schedule.roomId,

                        semester:
                            schedule.semester ||
                            semester,

                        component:
                            schedule.component,

                        day:
                            schedule.day,

                        startTime:
                            schedule.startTime,

                        endTime:
                            schedule.endTime

                    })
                );


            const response =
                await confirmSchedules(
                    Number(programId),
                    semester,
                    schedules
                );


            setSuccess(
                response?.message ||
                "Schedules successfully saved."
            );


            if (onConfirmed) {

                onConfirmed(
                    response?.schedules || []
                );

            }


            /*
             * Give the Admin a moment to see
             * the success message before closing.
             */

            setTimeout(() => {

                onClose();

            }, 800);

        } catch (error) {

            console.error(
                "Schedule confirmation error:",
                error
            );

            setError(
                error.message ||
                "Failed to save generated schedules."
            );

        } finally {

            setConfirming(false);

        }

    };


    // ============================================================
    // BACK TO SETUP
    // ============================================================

    const handleBack = () => {

        if (confirming) {
            return;
        }

        setError("");
        setSuccess("");

        setGeneratedSchedules([]);

        setStep("setup");

    };


    // ============================================================
    // FORMAT DAY
    // ============================================================

    const formatDay = (day) => {

        if (!day) {

            return "-";

        }

        return (
            day.charAt(0) +
            day.slice(1).toLowerCase()
        );

    };


    const formatComponent = (component) => {
        if (component === "LABORATORY") {
            return "Laboratory";
        }

        if (component === "LECTURE_AND_LAB") {
            return "Lecture & Lab";
        }

        if (component === "LECTURE") {
            return "Lecture";
        }

        return "-";
    };

    const formatSectionNames = (schedule) => {
        if (Array.isArray(schedule.sections) && schedule.sections.length > 0) {
            return schedule.sections
                .map((section) => section?.name)
                .filter(Boolean)
                .join(", ") || "-";
        }

        return schedule.section?.name || "-";
    };

    // ============================================================
    // SELECTED PROGRAM
    // ============================================================

    const selectedProgram =
        programs.find(
            (program) =>
                String(program.id) ===
                String(programId)
        );


    // ============================================================
    // MODAL
    // ============================================================

    const modal = (

        <div className="auto-generate-overlay">

            <div className="auto-generate-modal">


                {/* ==================================================
                    HEADER
                ================================================== */}

                <div className="auto-generate-header">

                    <div>

                        <div className="auto-generate-title">

                            <CalendarPlus
                                size={22}
                            />

                            <h2>
                                Generate Schedule
                            </h2>

                        </div>

                        <p>

                            {step === "setup"
                                ? "Generate a schedule automatically based on the selected program and semester."
                                : "Review the generated schedule before saving it."
                            }

                        </p>

                    </div>


                    <button
                        type="button"
                        className="auto-generate-close"
                        onClick={onClose}
                        disabled={
                            generating ||
                            confirming
                        }
                    >

                        <X size={20} />

                    </button>

                </div>


                {/* ==================================================
                    ERROR
                ================================================== */}

                {error && (

                    <div className="auto-generate-error">

                        {error}

                    </div>

                )}


                {/* ==================================================
                    SUCCESS
                ================================================== */}

                {success && (

                    <div className="auto-generate-success">

                        {success}

                    </div>

                )}


                {/* ==================================================
                    SETUP
                ================================================== */}

                {step === "setup" && (

                    <div className="auto-generate-body">

                        <div className="auto-generate-info">

                            <strong>
                                Automatic scheduling
                            </strong>

                            <span>
                                The system will assign courses,
                                faculty, rooms, days, and times
                                while checking scheduling conflicts.
                            </span>

                        </div>


                        {/* PROGRAM */}

                        {!programHeadMode && (

                            <div className="auto-generate-form-group">

                                <label>
                                    PROGRAM
                                </label>

                                <select
                                    value={programId}
                                    onChange={(event) =>
                                        setProgramId(
                                            event.target.value
                                        )
                                    }
                                    disabled={
                                        loadingPrograms ||
                                        generating
                                    }
                                >

                                    <option value="">
                                        Select Program
                                    </option>

                                    {programs.map(
                                        (program) => (

                                            <option
                                                key={program.id}
                                                value={program.id}
                                            >

                                                {program.code}
                                                {" - "}
                                                {program.name}

                                            </option>

                                        )
                                    )}

                                </select>

                            </div>
                        )}

                        {/* SEMESTER */}

                        <div className="auto-generate-form-group">

                            <label>
                                SEMESTER
                            </label>

                            <select
                                value={semester}
                                onChange={(event) =>
                                    setSemester(
                                        event.target.value
                                    )
                                }
                                disabled={
                                    generating
                                }
                            >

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


                        {/* INFO */}

                        <div className="auto-generate-rules">

                            <span>
                                The generator will automatically consider:
                            </span>

                            <ul>

                                <li>
                                    Faculty availability
                                </li>

                                <li>
                                    Faculty conflicts
                                </li>

                                <li>
                                    Section conflicts
                                </li>

                                <li>
                                    Room conflicts
                                </li>

                                <li>
                                    Lecture and laboratory room requirements
                                </li>

                                <li>
                                    Monday to Saturday schedule periods
                                </li>

                            </ul>

                        </div>

                    </div>

                )}


                {/* ==================================================
                    PREVIEW
                ================================================== */}

                {step === "preview" && (

                    <div className="auto-generate-preview">

                        <div className="auto-generate-preview-summary">

                            <div>

                                <span>
                                    PROGRAM
                                </span>

                                <strong>
                                    {
                                        selectedProgram?.code ||
                                        "-"
                                    }
                                </strong>

                            </div>

                            <div>

                                <span>
                                    SEMESTER
                                </span>

                                <strong>

                                    {
                                        semester === "FIRST"
                                            ? "1st Semester"
                                            : semester === "SECOND"
                                                ? "2nd Semester"
                                                : "Summer"
                                    }

                                </strong>

                            </div>

                            <div>

                                <span>
                                    GENERATED
                                </span>

                                <strong>

                                    {
                                        generatedSchedules.length
                                    }
                                    {" "}
                                    schedule
                                    {
                                        generatedSchedules.length !== 1
                                            ? "s"
                                            : ""
                                    }

                                </strong>

                            </div>

                        </div>


                        <div className="auto-generate-table-wrapper">

                            <table className="auto-generate-table">

                                <thead>

                                    <tr>

                                        <th>
                                            COURSE
                                        </th>

                                        <th>
                                            SECTION
                                        </th>

                                        <th>
                                            FACULTY
                                        </th>

                                        <th>
                                            ROOM
                                        </th>

                                        <th>
                                            DAY
                                        </th>

                                        <th>
                                            TIME
                                        </th>

                                    </tr>

                                </thead>


                                <tbody>

                                    {generatedSchedules.map(
                                        (schedule, index) => (

                                            <tr
                                                key={
                                                    `${schedule.courseId}-${schedule.sectionId}-${schedule.day}-${schedule.startTime}-${index}`
                                                }
                                            >

                                                <td>

                                                    <strong>
                                                        {
                                                            schedule.course?.code ||
                                                            "-"
                                                        }
                                                    </strong>

                                                    <span>
                                                        {
                                                            schedule.course?.name ||
                                                            "-"
                                                        }
                                                    </span>

                                                </td>


                                                <td>

                                                    <strong>
                                                        {
                                                            formatSectionNames(
                                                                schedule
                                                            )
                                                        }
                                                    </strong>

                                                    <span>
                                                        {
                                                            formatComponent(
                                                                schedule.component
                                                            )
                                                        }
                                                    </span>

                                                </td>


                                                <td>

                                                    {
                                                        schedule.faculty?.name ||
                                                        "-"
                                                    }

                                                </td>


                                                <td>

                                                    {
                                                        schedule.room?.name ||
                                                        schedule.room?.code ||
                                                        "-"
                                                    }

                                                </td>


                                                <td>

                                                    {
                                                        formatDay(
                                                            schedule.day
                                                        )
                                                    }

                                                </td>


                                                <td>

                                                    <strong>
                                                        {
                                                            formatTime(
                                                                schedule.startTime,
                                                                "12-hour"
                                                            ) || "-"
                                                        }
                                                        {" - "}
                                                        {
                                                            formatTime(
                                                                schedule.endTime,
                                                                "12-hour"
                                                            ) || "-"
                                                        }
                                                    </strong>

                                                </td>

                                            </tr>

                                        )
                                    )}

                                </tbody>

                            </table>

                        </div>

                    </div>

                )}


                {/* ==================================================
                    FOOTER
                ================================================== */}

                <div className="auto-generate-footer">


                    {step === "setup" ? (

                        <>

                            <button
                                type="button"
                                className="auto-generate-cancel"
                                onClick={onClose}
                                disabled={
                                    generating
                                }
                            >

                                CANCEL

                            </button>


                            <button
                                type="button"
                                className="auto-generate-submit"
                                onClick={handleGenerate}
                                disabled={
                                    generating ||
                                    loadingPrograms ||
                                    !programId
                                }
                            >

                                {generating ? (

                                    <>

                                        <LoaderCircle
                                            size={17}
                                            className="auto-generate-spinner"
                                        />

                                        GENERATING...

                                    </>

                                ) : (

                                    <>

                                        <CalendarPlus
                                            size={17}
                                        />

                                        GENERATE

                                    </>

                                )}

                            </button>

                        </>

                    ) : (

                        <>

                            <button
                                type="button"
                                className="auto-generate-back"
                                onClick={handleBack}
                                disabled={
                                    confirming
                                }
                            >

                                <ChevronLeft
                                    size={17}
                                />

                                BACK

                            </button>


                            <button
                                type="button"
                                className="auto-generate-confirm"
                                onClick={handleConfirm}
                                disabled={
                                    confirming ||
                                    generatedSchedules.length === 0
                                }
                            >

                                {confirming ? (

                                    <>

                                        <LoaderCircle
                                            size={17}
                                            className="auto-generate-spinner"
                                        />

                                        SAVING...

                                    </>

                                ) : (

                                    <>

                                        <Check
                                            size={17}
                                        />

                                        CONFIRM & SAVE

                                    </>

                                )}

                            </button>

                        </>

                    )}

                </div>

            </div>

        </div>

    );


    // ============================================================
    // PORTAL
    // ============================================================

    return createPortal(
        modal,
        document.body
    );

}


export default AutoGenerateScheduleModal;