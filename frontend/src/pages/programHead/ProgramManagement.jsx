import {
    useEffect,
    useState
} from "react";

import {
    Search,
    MoreVertical,
    Eye
} from "lucide-react";

import "../../styles/programHead/programManagement.css";

import {
    getCurrentUser
} from "../../services/authService";

import {
    getProgramById
} from "../../services/programService";

import {
    getSectionById
} from "../../services/sectionService";

import ViewSectionModal from "../../components/layout/program/ProgramHeadViewSectionModal";


function ProgramManagement() {

    // ========================================================
    // STATE
    // ========================================================

    const [program, setProgram] =
        useState(null);

    const [sections, setSections] =
        useState([]);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");

    const [search, setSearch] =
        useState("");

    const [sectionSearch, setSectionSearch] =
        useState("");

    const [openSectionMenu, setOpenSectionMenu] =
        useState(null);

    const [showSectionModal, setShowSectionModal] =
        useState(false);

    const [selectedSection, setSelectedSection] =
        useState(null);

    const [sectionLoading, setSectionLoading] =
        useState(false);

    const [sectionError, setSectionError] =
        useState("");


    // ========================================================
    // LOAD PROGRAM HEAD DATA
    // ========================================================

    useEffect(() => {

        loadProgram();

    }, []);


    // ========================================================
    // LOAD ASSIGNED PROGRAM
    // ========================================================

    const loadProgram = async () => {

        try {

            setLoading(true);

            setError("");

            const user =
                await getCurrentUser();


            if (!user) {

                throw new Error(
                    "Unable to identify the current user."
                );

            }


            if (!user.programId) {

                throw new Error(
                    "No program is assigned to this Program Head."
                );

            }


            const data =
                await getProgramById(
                    user.programId
                );


            setProgram(data);

            setSections(
                data.sections || []
            );

        } catch (error) {

            console.error(
                "Failed to load Program Head program:",
                error
            );

            setError(
                error.message ||
                "Failed to load program."
            );

        } finally {

            setLoading(false);

        }

    };


    // ========================================================
    // VIEW SECTION DETAILS
    // ========================================================

    const handleViewSection = async (section) => {

        try {

            setOpenSectionMenu(null);

            setShowSectionModal(true);

            setSectionLoading(true);

            setSectionError("");

            setSelectedSection(null);


            const data =
                await getSectionById(
                    section.id
                );


            setSelectedSection(
                data?.section ||
                data
            );

        } catch (error) {

            console.error(
                "Failed to load section details:",
                error
            );

            setSectionError(
                error.message ||
                "Failed to load section details."
            );

        } finally {

            setSectionLoading(false);

        }

    };


    // ========================================================
    // CLOSE SECTION MODAL
    // ========================================================

    const handleCloseSectionModal = () => {

        if (sectionLoading) {
            return;
        }

        setShowSectionModal(false);

        setSelectedSection(null);

        setSectionError("");

    };


    // ========================================================
    // FILTER PROGRAM
    // ========================================================

    const programMatchesSearch = () => {

        if (!program) {
            return false;
        }

        const searchValue =
            search
                .toLowerCase()
                .trim();

        if (!searchValue) {
            return true;
        }

        return (
            program.code
                ?.toLowerCase()
                .includes(searchValue) ||

            program.name
                ?.toLowerCase()
                .includes(searchValue)
        );

    };


    // ========================================================
    // FILTER SECTIONS
    // ========================================================

    const filteredSections =
        sections.filter((section) => {

            const searchValue =
                sectionSearch
                    .toLowerCase()
                    .trim();


            if (!searchValue) {
                return true;
            }


            return (

                section.name
                    ?.toLowerCase()
                    .includes(searchValue) ||

                section.curriculum?.versionName
                    ?.toLowerCase()
                    .includes(searchValue)

            );

        });


    // ========================================================
    // LOADING
    // ========================================================

    if (loading) {

        return (

            <div className="page program-head-program-page">

                <div className="page-loading">

                    Loading program...

                </div>

            </div>

        );

    }


    // ========================================================
    // ERROR
    // ========================================================

    if (error) {

        return (

            <div className="page program-head-program-page">

                <div className="program-head-page-header">

                    <div>

                        <h1>
                            Program
                        </h1>

                        <p>
                            Manage your assigned academic program
                        </p>

                    </div>

                </div>


                <div className="program-head-error">

                    {error}

                </div>

            </div>

        );

    }


    return (

        <div className="page program-head-program-page">


            {/* =================================================
                HEADER
            ================================================= */}

            <div className="program-head-page-header">

                <div>

                    <h1>
                        Program
                    </h1>

                    <p>
                        Manage your assigned academic program
                    </p>

                </div>

            </div>


            {/* =================================================
                PROGRAM INFORMATION
            ================================================= */}

            <div className="program-head-program-card">

                <div className="program-head-program-info">

                    <div className="program-head-program-code">

                        {program?.code || "—"}

                    </div>


                    <div>

                        <span className="program-head-label">
                            PROGRAM
                        </span>

                        <h2>
                            {program?.name || "—"}
                        </h2>

                    </div>

                </div>


                <div className="program-head-program-stats">

                    <div>

                        <span>
                            STATUS
                        </span>

                        <strong
                            className={
                                `program-head-status ${program?.status
                                    ?.toLowerCase() || ""
                                }`
                            }
                        >
                            {program?.status === "ARCHIVED"
                                ? "ARCHIVED"
                                : "ACTIVE"}
                        </strong>

                    </div>


                    <div>

                        <span>
                            SECTIONS
                        </span>

                        <strong>
                            {sections.length}
                        </strong>

                    </div>


                    <div>

                        <span>
                            CURRICULUMS
                        </span>

                        <strong>
                            {program?._count?.curricula ?? 0}
                        </strong>

                    </div>

                </div>

            </div>


            {/* =================================================
                PROGRAM SEARCH
            ================================================= */}

            <div className="program-head-search-card">

                <Search size={18} />

                <span>
                    SEARCH PROGRAM
                </span>

                <input
                    type="text"
                    placeholder="Program Code / Name"
                    value={search}
                    onChange={(event) =>
                        setSearch(
                            event.target.value
                        )
                    }
                />

            </div>


            {/* =================================================
                PROGRAM RESULT
            ================================================= */}

            {!programMatchesSearch() ? (

                <div className="program-head-empty">

                    <h3>
                        No program found
                    </h3>

                    <p>
                        No matching program was found.
                    </p>

                </div>

            ) : (

                <div className="program-head-program-result">

                    <div className="program-head-result-header">

                        <div>

                            <span>
                                ASSIGNED PROGRAM
                            </span>

                            <h2>
                                {program.code}
                            </h2>

                            <p>
                                {program.name}
                            </p>

                        </div>


                        <div className="program-head-readonly-badge">

                            <Eye size={15} />

                            View Only

                        </div>

                    </div>


                    <div className="program-head-result-details">

                        <div>

                            <span>
                                PROGRAM CODE
                            </span>

                            <strong>
                                {program.code}
                            </strong>

                        </div>


                        <div>

                            <span>
                                PROGRAM NAME
                            </span>

                            <strong>
                                {program.name}
                            </strong>

                        </div>


                        <div>

                            <span>
                                TOTAL SECTIONS
                            </span>

                            <strong>
                                {sections.length}
                            </strong>

                        </div>

                    </div>

                </div>

            )}


            {/* =================================================
                SECTION DIRECTORY
            ================================================= */}

            <div className="program-head-section-directory">

                <div className="program-head-section-header">

                    <div>

                        <h2>
                            Section Directory
                        </h2>

                        <p>
                            Sections assigned to your program.
                        </p>

                    </div>

                </div>


                {/* =================================================
                    SECTION SEARCH
                ================================================= */}

                <div className="program-head-search-card">

                    <Search size={18} />

                    <span>
                        SEARCH SECTION
                    </span>

                    <input
                        type="text"
                        placeholder="Section Name / Curriculum"
                        value={sectionSearch}
                        onChange={(event) =>
                            setSectionSearch(
                                event.target.value
                            )
                        }
                    />

                </div>


                {/* =================================================
                    SECTION TABLE
                ================================================= */}

                <div className="program-head-table-card">

                    <table className="program-head-table">

                        <thead>

                            <tr>

                                <th>
                                    SECTION NAME
                                </th>

                                <th>
                                    PROGRAM
                                </th>

                                <th>
                                    CURRICULUM
                                </th>

                                <th>
                                    STATUS
                                </th>

                                <th>
                                    ACTIONS
                                </th>

                            </tr>

                        </thead>


                        <tbody>

                            {filteredSections.length === 0 ? (

                                <tr>

                                    <td
                                        colSpan="5"
                                        className="program-head-empty-cell"
                                    >

                                        No sections found.

                                    </td>

                                </tr>

                            ) : (

                                filteredSections.map(
                                    (section) => (

                                        <tr
                                            key={
                                                section.id
                                            }
                                        >

                                            <td>

                                                <strong>
                                                    {
                                                        section.name
                                                    }
                                                </strong>

                                            </td>


                                            <td>

                                                {
                                                    section.name
                                                }

                                            </td>


                                            <td>

                                                <strong>
                                                    {
                                                        section
                                                            .program
                                                            ?.code ||
                                                        program?.code
                                                    }
                                                </strong>

                                            </td>


                                            <td>

                                                <strong>
                                                    {
                                                        section
                                                            .curriculum
                                                            ?.versionName ||
                                                        "—"
                                                    }
                                                </strong>

                                            </td>


                                            <td>

                                                <span
                                                    className={
                                                        `program-head-status ${section.status
                                                            ?.toLowerCase() ||
                                                        "active"
                                                        }`
                                                    }
                                                >

                                                    {
                                                        section.status ===
                                                            "ARCHIVED"
                                                            ? "ARCHIVED"
                                                            : "ACTIVE"
                                                    }

                                                </span>

                                            </td>


                                            <td>

                                                <div className="program-head-action-wrapper">

                                                    <button
                                                        type="button"
                                                        className="program-head-table-icon"
                                                        onClick={() =>
                                                            setOpenSectionMenu(
                                                                openSectionMenu ===
                                                                    section.id
                                                                    ? null
                                                                    : section.id
                                                            )
                                                        }
                                                    >

                                                        <MoreVertical
                                                            size={19}
                                                        />

                                                    </button>


                                                    {openSectionMenu ===
                                                        section.id && (

                                                            <div className="program-head-action-menu">

                                                                <span>
                                                                    SECTION ACTIONS
                                                                </span>


                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        handleViewSection(
                                                                            section
                                                                        )
                                                                    }
                                                                >

                                                                    <Eye
                                                                        size={17}
                                                                    />

                                                                    View Details

                                                                </button>

                                                            </div>

                                                        )}

                                                </div>

                                            </td>

                                        </tr>

                                    )

                                )

                            )}

                        </tbody>

                    </table>


                    <div className="program-head-table-footer">

                        Showing{" "}

                        {filteredSections.length}{" "}

                        of{" "}

                        {sections.length}{" "}

                        sections

                    </div>

                </div>

            </div>


            {/* =================================================
                VIEW SECTION MODAL
            ================================================= */}

            {showSectionModal && (

                <ViewSectionModal
                    section={selectedSection}
                    loading={sectionLoading}
                    error={sectionError}
                    onClose={
                        handleCloseSectionModal
                    }
                />

            )}

        </div>

    );

}


export default ProgramManagement;