import { useEffect, useMemo, useState } from "react";
import {
    CalendarDays,
    Search,
    Printer,
    Eye,
    ChevronDown,
    BookOpen,
    Archive
} from "lucide-react";
import api from "../../services/api";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import ViewCurriculumModal from "../../components/layout/curriculum/ViewCurriculumModal";
import "../../styles/programHead/curriculum.css";


function Curriculum() {

    const [curriculums, setCurriculums] = useState([]);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");


    const [filters, setFilters] = useState({
        schoolYear: "",
        versionName: ""
    });


    // =========================================================
    // VIEW CURRICULUM MODAL
    // =========================================================

    const [showViewModal, setShowViewModal] =
        useState(false);

    const [selectedCurriculum, setSelectedCurriculum] =
        useState(null);

    const [viewLoading, setViewLoading] =
        useState(false);

    const [viewError, setViewError] =
        useState("");


    // =========================================================
    // LOAD CURRICULUM
    // =========================================================

    useEffect(() => {

        loadCurriculum();

    }, []);


    const loadCurriculum = async () => {

        try {

            setLoading(true);
            setError("");

            const response =
                await api("/curriculums");

            const data =
                Array.isArray(response)
                    ? response
                    : response.data ||
                    response.curriculums ||
                    [];

            setCurriculums(data);

        } catch (err) {

            console.error(
                "Failed to load curriculum:",
                err
            );

            setError(
                err.message ||
                "Failed to load curriculum."
            );

        } finally {

            setLoading(false);

        }

    };


    // =========================================================
    // FILTER OPTIONS
    // =========================================================

    const schoolYears = useMemo(() => {

        return [
            ...new Set(
                curriculums
                    .map(item => item.schoolYear)
                    .filter(Boolean)
            )
        ].sort().reverse();

    }, [curriculums]);


    const versions = useMemo(() => {

        return [
            ...new Set(
                curriculums
                    .map(item => item.versionName)
                    .filter(Boolean)
            )
        ].sort();

    }, [curriculums]);


    // =========================================================
    // FILTERED CURRICULUM
    // =========================================================

    const filteredCurriculums = useMemo(() => {

        return curriculums.filter(curriculum => {

            const matchesSchoolYear =
                !filters.schoolYear ||
                curriculum.schoolYear ===
                filters.schoolYear;


            const matchesVersion =
                !filters.versionName ||
                curriculum.versionName ===
                filters.versionName;


            return (
                matchesSchoolYear &&
                matchesVersion
            );

        });

    }, [
        curriculums,
        filters
    ]);


    // =========================================================
    // HELPERS
    // =========================================================

    const getProgramCode = curriculum => {

        return (
            curriculum.program?.code ||
            curriculum.programCode ||
            "PROGRAM"
        );

    };


    const getProgramName = curriculum => {

        return (
            curriculum.program?.name ||
            curriculum.programName ||
            "Assigned Program"
        );

    };


    const getCareer = curriculum => {

        return (
            curriculum.career ||
            curriculum.careerType ||
            "Baccalaureate"
        );

    };


    const getVersion = curriculum => {

        return curriculum.versionName || "—";

    };


    const getSchoolYear = curriculum => {

        return (
            curriculum.schoolYear ||
            "—"
        );

    };


    const getCourseStats = curriculum => {

        return curriculum.courseStats || {};

    };


    const getCourseCount = curriculum => {

        const stats =
            getCourseStats(curriculum);

        return (
            stats.courseCount ??
            curriculum.courses?.length ??
            0
        );

    };


    const getLectureUnits = curriculum => {

        const stats =
            getCourseStats(curriculum);

        return (
            stats.lectureUnits ??
            0
        );

    };


    const getLaboratoryUnits = curriculum => {

        const stats =
            getCourseStats(curriculum);

        return (
            stats.laboratoryUnits ??
            0
        );

    };


    const getCreditUnits = curriculum => {

        const stats =
            getCourseStats(curriculum);

        return (
            stats.creditUnits ??
            0
        );

    };


    // =========================================================
    // FILTER CHANGE
    // =========================================================

    const handleFilterChange = (
        field,
        value
    ) => {

        setFilters(prev => ({
            ...prev,
            [field]: value
        }));

    };


    // =========================================================
    // PRINT
    // =========================================================

    const handlePrint = async () => {
        try {
            setError("");

            const curriculumsToPrint = filteredCurriculums;

            if (curriculumsToPrint.length === 0) {
                setError("There are no curriculum records to export.");
                return;
            }

            // Fetch complete curriculum details
            const detailedCurriculums = await Promise.all(
                curriculumsToPrint.map(async (curriculum) => {
                    const response = await api(
                        `/curriculums/${curriculum.id}`
                    );

                    return (
                        response?.data ||
                        response?.curriculum ||
                        response
                    );
                })
            );

            const doc = new jsPDF({
                orientation: "landscape",
                unit: "mm",
                format: "a4"
            });

            const pageWidth =
                doc.internal.pageSize.getWidth();

            const pageHeight =
                doc.internal.pageSize.getHeight();

            const formatSemesterLabel = (semester) => {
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

            const semesterOrderMap = {
                FIRST: 1,
                SECOND: 2,
                SUMMER: 3
            };

            detailedCurriculums.forEach(
                (curriculum, curriculumIndex) => {

                    // Start each curriculum on a new page
                    if (curriculumIndex > 0) {
                        doc.addPage();
                    }

                    const courses = Array.isArray(
                        curriculum?.curriculumCourses
                    )
                        ? [...curriculum.curriculumCourses]
                        : [];

                    const program =
                        curriculum?.program;

                    const academicPeriod =
                        curriculum?.academicPeriod;

                    const sortedCourses = courses.sort(
                        (a, b) => {

                            const yearA =
                                Number(a.yearLevel) || 0;

                            const yearB =
                                Number(b.yearLevel) || 0;

                            if (yearA !== yearB) {
                                return yearA - yearB;
                            }

                            const semesterA =
                                semesterOrderMap[
                                a.semester
                                ] || 99;

                            const semesterB =
                                semesterOrderMap[
                                b.semester
                                ] || 99;

                            if (
                                semesterA !== semesterB
                            ) {
                                return semesterA - semesterB;
                            }

                            const codeA =
                                (a.course || a).code || "";

                            const codeB =
                                (b.course || b).code || "";

                            return codeA.localeCompare(
                                codeB
                            );
                        }
                    );

                    const lectureHours =
                        sortedCourses.reduce(
                            (total, item) =>
                                total +
                                Number(
                                    item.course
                                        ?.lectureHours ??
                                    item.lectureHours ??
                                    0
                                ),
                            0
                        );

                    const laboratoryHours =
                        sortedCourses.reduce(
                            (total, item) =>
                                total +
                                Number(
                                    item.course
                                        ?.laboratoryHours ??
                                    item.laboratoryHours ??
                                    0
                                ),
                            0
                        );

                    const creditUnits =
                        sortedCourses.reduce(
                            (total, item) =>
                                total +
                                Number(
                                    item.course?.units ??
                                    item.units ??
                                    0
                                ),
                            0
                        );

                    /*
                     * ====================================================
                     * HEADER
                     * ====================================================
                     */

                    doc.setFont(
                        "helvetica",
                        "bold"
                    );

                    doc.setFontSize(16);
                    doc.setTextColor(6, 40, 78);

                    doc.text(
                        "STI COLLEGE BALAGTAS",
                        pageWidth / 2,
                        15,
                        {
                            align: "center"
                        }
                    );

                    doc.setFontSize(11);

                    doc.text(
                        "ACADEMIC CURRICULUM",
                        pageWidth / 2,
                        22,
                        {
                            align: "center"
                        }
                    );

                    doc.setTextColor(0, 0, 0);

                    doc.setFont(
                        "helvetica",
                        "normal"
                    );

                    doc.setFontSize(9);

                    doc.text(
                        `Program: ${program?.code
                            ? `${program.code} - ${program.name}`
                            : program?.name ||
                            getProgramName(
                                curriculum
                            )
                        }`,
                        14,
                        32
                    );

                    doc.text(
                        `Curriculum: ${curriculum.versionName || "—"}`,
                        14,
                        38
                    );

                    doc.text(
                        `School Year: ${curriculum.schoolYear ||
                        getSchoolYear(curriculum)
                        }`,
                        110,
                        32
                    );

                    doc.text(
                        `Academic Period: ${academicPeriod
                            ? `${academicPeriod.schoolYear ||
                            curriculum.schoolYear ||
                            "—"
                            } — ${formatSemesterLabel(
                                academicPeriod.semester
                            )}`
                            : curriculum.semester
                                ? formatSemesterLabel(
                                    curriculum.semester
                                )
                                : "—"
                        }`,
                        110,
                        38
                    );

                    doc.text(
                        `Status: ${curriculum.status || "—"
                        }`,
                        110,
                        44
                    );

                    /*
                     * ====================================================
                     * COURSE TABLE
                     * ====================================================
                     */

                    const tableRows =
                        sortedCourses.map((item) => {

                            const course =
                                item.course || item;

                            const category =
                                course.category ===
                                    "MAJOR"
                                    ? "Major"
                                    : course.category ===
                                        "GE"
                                        ? "General Education"
                                        : course.category ===
                                            "ELECTIVE"
                                            ? "Elective"
                                            : course.category ===
                                                "OTHER"
                                                ? "Other"
                                                : course.category ||
                                                "—";

                            return [
                                item.yearLevel != null
                                    ? `Year ${item.yearLevel}`
                                    : item.track
                                        ? `Track: ${item.track}`
                                        : "Elective",
                                item.semester
                                    ? formatSemesterLabel(item.semester)
                                    : item.isTrackElective
                                        ? "Track Elective"
                                        : "—",
                                course.code || "—",
                                course.name || "—",
                                category,
                                Number(
                                    course.lectureHours ||
                                    0
                                ),
                                Number(
                                    course.laboratoryHours ||
                                    0
                                ),
                                Number(
                                    course.units || 0
                                )
                            ];
                        });

                    let summaryY = 58;

                    if (tableRows.length > 0) {

                        autoTable(doc, {
                            startY: 50,

                            head: [[
                                "YEAR",
                                "SEMESTER",
                                "CODE",
                                "COURSE NAME",
                                "CATEGORY",
                                "LEC",
                                "LAB",
                                "UNITS"
                            ]],

                            body: tableRows,

                            theme: "grid",

                            styles: {
                                font: "helvetica",
                                fontSize: 8,
                                cellPadding: 2.2,
                                valign: "middle"
                            },

                            headStyles: {
                                fontStyle: "bold",
                                halign: "center",
                                fillColor: [6, 40, 78],
                                textColor: [255, 255, 255]
                            },

                            columnStyles: {
                                0: {
                                    cellWidth: 23
                                },
                                1: {
                                    cellWidth: 30
                                },
                                2: {
                                    cellWidth: 22
                                },
                                3: {
                                    cellWidth: 70
                                },
                                4: {
                                    cellWidth: 42
                                },
                                5: {
                                    cellWidth: 15,
                                    halign: "center"
                                },
                                6: {
                                    cellWidth: 15,
                                    halign: "center"
                                },
                                7: {
                                    cellWidth: 18,
                                    halign: "center"
                                }
                            },

                            didParseCell: (data) => {

                                if (
                                    data.section ===
                                    "head"
                                ) {
                                    data.cell.styles.halign =
                                        "center";
                                }

                                if (
                                    data.section ===
                                    "body" &&
                                    [0, 1, 2].includes(
                                        data.column.index
                                    )
                                ) {
                                    data.cell.styles.fontStyle =
                                        "bold";
                                }
                            },

                            margin: {
                                left: 14,
                                right: 14,
                                bottom: 15
                            }
                        });

                        summaryY =
                            doc.lastAutoTable.finalY +
                            10;

                    } else {

                        doc.setFont(
                            "helvetica",
                            "italic"
                        );

                        doc.setFontSize(9);

                        doc.text(
                            "No courses assigned to this curriculum.",
                            14,
                            55
                        );
                    }

                    /*
                     * ====================================================
                     * CURRICULUM SUMMARY
                     * ====================================================
                     */

                    if (
                        summaryY >
                        pageHeight - 35
                    ) {
                        doc.addPage();
                        summaryY = 20;
                    }

                    doc.setFont(
                        "helvetica",
                        "bold"
                    );

                    doc.setFontSize(10);
                    doc.setTextColor(6, 40, 78);

                    doc.text(
                        "CURRICULUM SUMMARY",
                        14,
                        summaryY
                    );

                    doc.setFont(
                        "helvetica",
                        "normal"
                    );

                    doc.setFontSize(9);
                    doc.setTextColor(0, 0, 0);

                    doc.text(
                        `Total Courses: ${sortedCourses.length}`,
                        14,
                        summaryY + 7
                    );

                    doc.text(
                        `Lecture Hours: ${lectureHours}`,
                        70,
                        summaryY + 7
                    );

                    doc.text(
                        `Laboratory Hours: ${laboratoryHours}`,
                        125,
                        summaryY + 7
                    );

                    doc.text(
                        `Credit Units: ${creditUnits}`,
                        195,
                        summaryY + 7
                    );
                }
            );

            /*
             * ============================================================
             * FOOTER AND PAGE NUMBERS
             * ============================================================
             */

            const pageCount =
                doc.internal.getNumberOfPages();

            const generatedDate =
                new Date().toLocaleDateString(
                    "en-US",
                    {
                        month: "long",
                        day: "numeric",
                        year: "numeric"
                    }
                );

            for (
                let page = 1;
                page <= pageCount;
                page++
            ) {

                doc.setPage(page);

                doc.setFont(
                    "helvetica",
                    "normal"
                );

                doc.setFontSize(7);

                doc.text(
                    "ScheduLogic — Academic Scheduling System",
                    14,
                    pageHeight - 8
                );

                doc.text(
                    `Generated: ${generatedDate}`,
                    pageWidth - 14,
                    pageHeight - 8,
                    {
                        align: "right"
                    }
                );

                doc.text(
                    `Page ${page} of ${pageCount}`,
                    pageWidth / 2,
                    pageHeight - 8,
                    {
                        align: "center"
                    }
                );
            }

            /*
             * ============================================================
             * SAVE PDF
             * ============================================================
             */

            const programCode =
                getProgramCode(
                    detailedCurriculums[0]
                );

            const schoolYear =
                detailedCurriculums[0]
                    ?.schoolYear ||
                "Academic-Year";

            const safeProgramCode =
                String(programCode)
                    .replace(
                        /[^a-z0-9-_]/gi,
                        "-"
                    );

            const safeSchoolYear =
                String(schoolYear)
                    .replace(
                        /[^a-z0-9-_]/gi,
                        "-"
                    );

            doc.save(
                `Curriculum-${safeProgramCode}-${safeSchoolYear}.pdf`
            );

        } catch (err) {

            console.error(
                "Failed to generate curriculum PDF:",
                err
            );

            setError(
                err.message ||
                "Failed to generate curriculum PDF."
            );
        }
    };


    // =========================================================
    // VIEW CURRICULUM
    // =========================================================

    const handleViewCurriculum = async (
        curriculum
    ) => {

        try {

            setShowViewModal(true);

            setViewLoading(true);

            setViewError("");

            setSelectedCurriculum(null);


            const response =
                await api(
                    `/curriculums/${curriculum.id}`
                );


            const curriculumData =
                response?.data ||
                response?.curriculum ||
                response;


            setSelectedCurriculum(
                curriculumData
            );

        } catch (err) {

            console.error(
                "Failed to load curriculum details:",
                err
            );

            setViewError(
                err.message ||
                "Failed to load curriculum details."
            );

        } finally {

            setViewLoading(false);

        }

    };


    // =========================================================
    // CLOSE VIEW MODAL
    // =========================================================

    const handleCloseViewCurriculum = () => {

        if (viewLoading) {
            return;
        }


        setShowViewModal(false);

        setSelectedCurriculum(null);

        setViewError("");

    };


    return (

        <div className="program-head-curriculum-page">


            {/* =================================================
                PAGE HEADER
            ================================================= */}

            <div className="program-head-curriculum-header">

                <div>

                    <h1>
                        Curriculum
                    </h1>

                    <p>
                        View the curriculum and academic
                        course structure for your program.
                    </p>

                </div>


                <div className="program-head-curriculum-actions">

                    <button
                        type="button"
                        className="program-head-curriculum-button"
                        onClick={handlePrint}
                    >

                        <Printer size={17} />

                        Print Curriculum

                    </button>

                </div>

            </div>


            {/* =================================================
                PROGRAM INFORMATION
            ================================================= */}

            {!loading &&
                filteredCurriculums.length > 0 && (

                    <div className="program-head-curriculum-scope">

                        <div className="program-head-scope-item">

                            <span>
                                CAMPUS
                            </span>

                            <strong>
                                Balagtas
                            </strong>

                        </div>


                        <div className="program-head-scope-item">

                            <span>
                                PROGRAM
                            </span>

                            <strong>
                                {getProgramCode(
                                    filteredCurriculums[0]
                                )}
                            </strong>

                        </div>


                        <div className="program-head-scope-item">

                            <span>
                                CAREER
                            </span>

                            <strong>
                                {getCareer(
                                    filteredCurriculums[0]
                                )}
                            </strong>

                        </div>


                        <div className="program-head-scope-item">

                            <span>
                                CURRICULUM NAME
                            </span>

                            <strong>
                                {getVersion(
                                    filteredCurriculums[0]
                                )}
                            </strong>

                        </div>


                        <div className="program-head-scope-item">

                            <span>
                                ACADEMIC YEAR
                            </span>

                            <strong>
                                {getSchoolYear(
                                    filteredCurriculums[0]
                                )}
                            </strong>

                        </div>

                    </div>

                )}


            {/* =================================================
                FILTERS
            ================================================= */}

            <div className="program-head-curriculum-filter-card">


                <div className="program-head-filter-group">

                    <label>
                        Academic Year
                    </label>

                    <div className="program-head-select-wrapper">

                        <select
                            value={
                                filters.schoolYear
                            }
                            onChange={event =>
                                handleFilterChange(
                                    "schoolYear",
                                    event.target.value
                                )
                            }
                        >

                            <option value="">
                                All Academic Years
                            </option>

                            {schoolYears.map(
                                schoolYear => (

                                    <option
                                        key={schoolYear}
                                        value={schoolYear}
                                    >
                                        {schoolYear}
                                    </option>

                                )
                            )}

                        </select>

                        <ChevronDown size={16} />

                    </div>

                </div>


                <div className="program-head-filter-group">

                    <label>
                        Curriculum Name
                    </label>

                    <div className="program-head-select-wrapper">

                        <select
                            value={
                                filters.versionName
                            }
                            onChange={event =>
                                handleFilterChange(
                                    "versionName",
                                    event.target.value
                                )
                            }
                        >

                            <option value="">
                                All Curriculum Names
                            </option>

                            {versions.map(
                                version => (

                                    <option
                                        key={version}
                                        value={version}
                                    >
                                        {version}
                                    </option>

                                )
                            )}

                        </select>

                        <ChevronDown size={16} />

                    </div>

                </div>

            </div>


            {/* =================================================
                ERROR
            ================================================= */}

            {error && (

                <div className="program-head-curriculum-error">

                    {error}

                </div>

            )}


            {/* =================================================
                LOADING
            ================================================= */}

            {loading ? (

                <div className="program-head-curriculum-card">

                    <div className="program-head-curriculum-loading">

                        Loading curriculum...

                    </div>

                </div>

            ) : filteredCurriculums.length === 0 ? (

                <div className="program-head-curriculum-card">

                    <div className="program-head-curriculum-empty">

                        <BookOpen size={42} />

                        <h3>
                            No Curriculum Found
                        </h3>

                        <p>
                            There is no curriculum available
                            for your assigned program.
                        </p>

                    </div>

                </div>

            ) : (

                /* =================================================
                   CURRICULUM LIST
                ================================================= */

                <div className="program-head-curriculum-list">

                    {filteredCurriculums.map(
                        curriculum => (

                            <section
                                className="program-head-semester-card"
                                key={curriculum.id}
                            >


                                {/* =====================================
                                SEMESTER HEADER
                            ===================================== */}

                                <div className="program-head-semester-header">

                                    <div className="program-head-semester-title">

                                        <CalendarDays
                                            size={19}
                                        />

                                        <div>

                                            <strong>
                                                {curriculum.yearLevel
                                                    ? `${curriculum.yearLevel} Year`
                                                    : "Curriculum"}
                                                {" - "}
                                                {curriculum.semester
                                                    ? curriculum.semester
                                                    : "Semester"}
                                            </strong>

                                            <span>
                                                {getProgramCode(
                                                    curriculum
                                                )}
                                            </span>

                                        </div>

                                    </div>


                                    <span className="program-head-total-units">

                                        Total Units:{" "}

                                        {getCreditUnits(
                                            curriculum
                                        ).toFixed
                                            ? getCreditUnits(
                                                curriculum
                                            ).toFixed(2)
                                            : getCreditUnits(
                                                curriculum
                                            )}

                                    </span>

                                </div>


                                {/* =====================================
                                TABLE
                            ===================================== */}

                                <div className="program-head-semester-table-wrapper">

                                    <table className="program-head-semester-table">

                                        <thead>

                                            <tr>

                                                <th>
                                                    ID
                                                </th>

                                                <th>
                                                    CURRICULUM NAME
                                                </th>

                                                <th>
                                                    NO. OF
                                                    COURSES
                                                </th>

                                                <th>
                                                    LECTURE
                                                    UNITS
                                                </th>

                                                <th>
                                                    LABORATORY
                                                    UNITS
                                                </th>

                                                <th>
                                                    CREDIT
                                                    UNITS
                                                </th>

                                                <th>
                                                    ACTIONS
                                                </th>

                                            </tr>

                                        </thead>


                                        <tbody>

                                            <tr>

                                                <td>

                                                    <strong>
                                                        {curriculum.displayId || `CUR-${String(curriculum.id).padStart(4, "0")}`}
                                                    </strong>

                                                </td>


                                                <td>

                                                    <div className="program-head-curriculum-name">

                                                        <strong>
                                                            {curriculum.versionName || "—"}
                                                        </strong>

                                                        <span>
                                                            {getProgramCode(curriculum)}
                                                        </span>

                                                    </div>

                                                </td>


                                                <td>

                                                    <span className="program-head-number">

                                                        {getCourseCount(
                                                            curriculum
                                                        )}

                                                    </span>

                                                </td>


                                                <td>

                                                    {getLectureUnits(
                                                        curriculum
                                                    )}

                                                </td>


                                                <td>

                                                    {getLaboratoryUnits(
                                                        curriculum
                                                    )}

                                                </td>


                                                <td>

                                                    <strong>
                                                        {getCreditUnits(
                                                            curriculum
                                                        )}
                                                    </strong>

                                                </td>


                                                <td>

                                                    <button
                                                        type="button"
                                                        className="program-head-view-button"
                                                        onClick={() =>
                                                            handleViewCurriculum(
                                                                curriculum
                                                            )
                                                        }
                                                    >

                                                        <Eye
                                                            size={15}
                                                        />

                                                        View

                                                    </button>

                                                </td>

                                            </tr>

                                        </tbody>

                                    </table>

                                </div>

                            </section>

                        ))}

                </div>

            )}


            {/* =================================================
                ARCHIVED INFORMATION
            ================================================= */}

            {!loading &&
                filteredCurriculums.length > 0 && (

                    <section className="program-head-archive-card">

                        <div className="program-head-archive-header">

                            <div className="program-head-archive-title">

                                <div className="program-head-archive-icon">

                                    <Archive size={18} />

                                </div>

                                <div>

                                    <h2>
                                        Curriculum Archive
                                    </h2>

                                    <p>
                                        Archived curriculum records
                                        are available for viewing.
                                    </p>

                                </div>

                            </div>

                        </div>


                        <div className="program-head-archive-message">

                            <Archive size={18} />

                            <span>
                                Archived curriculum records are
                                managed by the Administrator.
                            </span>

                        </div>

                    </section>

                )}


            {/* =================================================
                VIEW CURRICULUM MODAL
            ================================================= */}

            {showViewModal && (

                <ViewCurriculumModal
                    curriculum={
                        selectedCurriculum
                    }
                    loading={
                        viewLoading
                    }
                    error={
                        viewError
                    }
                    onClose={
                        handleCloseViewCurriculum
                    }
                />

            )}

        </div>

    );

}


export default Curriculum;