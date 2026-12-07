import { useEffect, useMemo, useState } from "react";
import {
    Plus,
    Search,
    MoreVertical,
    Eye,
    Pencil,
    ArchiveRestore,
    Archive,
} from "lucide-react";
import { createPortal } from "react-dom";

import AddProgramModal from "../../components/layout/program/AddProgramModal";
import AddSectionModal from "../../components/layout/program/AddSectionModal";
import EditSectionModal from "../../components/layout/program/EditSectionModal";
import EditProgramModal from "../../components/layout/program/EditProgramModal";
import ViewProgramModal from "../../components/layout/program/ViewProgramModal";
import ViewSectionModal from "../../components/layout/program/ViewSectionModal";

import {
    getPrograms,
    getProgramById,
    archiveProgram,
    restoreProgram,
} from "../../services/programService";

import {
    getSections,
    getSectionById,
    archiveSection,
    restoreSection,
} from "../../services/sectionService";

import { getCurriculums } from "../../services/curriculumService";
import { getAcademicPeriods } from "../../services/academicPeriodService";

import "../../styles/admin/programManagement.css";
import usePageTracking from "../../hooks/usePageTracking";


const formatSemester = (semester) => {
    const semesterMap = {
        FIRST: "1st Semester",
        SECOND: "2nd Semester",
        SUMMER: "Summer",
    };

    return semesterMap[semester] || semester || "—";
};


const formatAcademicPeriod = (academicPeriod) => {
    if (!academicPeriod) {
        return "—";
    }

    return `${academicPeriod.schoolYear} • ${formatSemester(
        academicPeriod.semester
    )}`;
};


const ProgramManagement = () => {

    usePageTracking(
        "Programs",
        "/admin/programs"
    );
    /* =========================================================
       PROGRAM STATE
    ========================================================= */

    const [programs, setPrograms] = useState([]);
    const [curriculums, setCurriculums] = useState([]);
    const [academicPeriods, setAcademicPeriods] = useState([]);
    const [sections, setSections] = useState([]);

    const [loadingPrograms, setLoadingPrograms] = useState(true);
    const [loadingCurriculums, setLoadingCurriculums] = useState(true);
    const [loadingAcademicPeriods, setLoadingAcademicPeriods] = useState(true);
    const [loadingSections, setLoadingSections] = useState(true);

    const [programError, setProgramError] = useState("");
    const [sectionError, setSectionError] = useState("");


    /* =========================================================
       SEARCH / FILTER STATE
    ========================================================= */

    const [programSearch, setProgramSearch] = useState("");
    const [sectionSearch, setSectionSearch] = useState("");

    const [showArchivedPrograms, setShowArchivedPrograms] =
        useState(false);

    const [showArchivedSections, setShowArchivedSections] =
        useState(false);

    const [sectionProgramFilter, setSectionProgramFilter] =
        useState("ALL");


    /* =========================================================
       MODAL STATE
    ========================================================= */

    const [showAddProgramModal, setShowAddProgramModal] =
        useState(false);

    const [showAddSectionModal, setShowAddSectionModal] =
        useState(false);

    const [showEditProgramModal, setShowEditProgramModal] =
        useState(false);

    const [showViewProgramModal, setShowViewProgramModal] =
        useState(false);

    const [showEditSectionModal, setShowEditSectionModal] =
        useState(false);

    const [showViewSectionModal, setShowViewSectionModal] = useState(false);

    const [selectedProgram, setSelectedProgram] =
        useState(null);

    const [selectedSection, setSelectedSection] =
        useState(null);


    /* =========================================================
       ACTION MENU STATE
       ---------------------------------------------------------
       The program action menu is now rendered outside the table.
       ========================================================= */

    const [openProgramMenu, setOpenProgramMenu] =
        useState(null);

    const [openSectionMenu, setOpenSectionMenu] =
        useState(null);


    /* =========================================================
       LOAD PROGRAMS
    ========================================================= */

    const loadPrograms = async () => {

        try {

            setLoadingPrograms(true);
            setProgramError("");

            const data = await getPrograms();

            setPrograms(
                Array.isArray(data)
                    ? data
                    : []
            );

        } catch (error) {

            console.error(
                "Failed to load programs:",
                error
            );

            setProgramError(
                error?.message ||
                "Failed to load programs."
            );

        } finally {

            setLoadingPrograms(false);

        }

    };


    /* =========================================================
       LOAD CURRICULUMS
    ========================================================= */

    const loadCurriculums = async () => {

        try {

            setLoadingCurriculums(true);

            const data =
                await getCurriculums();

            setCurriculums(
                Array.isArray(data)
                    ? data
                    : []
            );

        } catch (error) {

            console.error(
                "Failed to load curriculums:",
                error
            );

            setCurriculums([]);

        } finally {

            setLoadingCurriculums(false);

        }

    };


    /* =========================================================
       LOAD ACADEMIC PERIODS
    ========================================================= */

    const loadAcademicPeriods = async () => {

        try {

            setLoadingAcademicPeriods(true);

            const data =
                await getAcademicPeriods();

            const activePeriods =
                (
                    Array.isArray(data)
                        ? data
                        : []
                ).filter(
                    (period) =>
                        period.status === "ACTIVE"
                );

            setAcademicPeriods(
                activePeriods
            );

        } catch (error) {

            console.error(
                "Failed to load academic periods:",
                error
            );

            setAcademicPeriods([]);

        } finally {

            setLoadingAcademicPeriods(false);

        }

    };


    /* =========================================================
       LOAD SECTIONS
    ========================================================= */

    const loadSections = async () => {

        try {

            setLoadingSections(true);
            setSectionError("");

            const data =
                await getSections();

            setSections(
                Array.isArray(data)
                    ? data
                    : []
            );

        } catch (error) {

            console.error(
                "Failed to load sections:",
                error
            );

            setSectionError(
                error?.message ||
                "Failed to load sections."
            );

        } finally {

            setLoadingSections(false);

        }

    };


    /* =========================================================
       INITIAL LOAD
    ========================================================= */

    useEffect(() => {

        loadPrograms();
        loadCurriculums();
        loadAcademicPeriods();
        loadSections();

    }, []);

    useEffect(() => {

        if (!openSectionMenu) {
            return;
        }

        const handleEscape = (event) => {

            if (event.key === "Escape") {
                setOpenSectionMenu(null);
            }

        };

        const handleScroll = () => {
            setOpenSectionMenu(null);
        };

        window.addEventListener(
            "keydown",
            handleEscape
        );

        window.addEventListener(
            "scroll",
            handleScroll,
            true
        );

        return () => {

            window.removeEventListener(
                "keydown",
                handleEscape
            );

            window.removeEventListener(
                "scroll",
                handleScroll,
                true
            );

        };

    }, [openSectionMenu]);

    /* =========================================================
       CLOSE PROGRAM MENU WHEN CLICKING OUTSIDE
    ========================================================= */

    useEffect(() => {

        if (!openProgramMenu) {
            return;
        }

        const handleEscape = (event) => {

            if (event.key === "Escape") {
                setOpenProgramMenu(null);
            }

        };

        const handleScroll = () => {
            setOpenProgramMenu(null);
        };

        window.addEventListener(
            "keydown",
            handleEscape
        );

        window.addEventListener(
            "scroll",
            handleScroll,
            true
        );

        return () => {

            window.removeEventListener(
                "keydown",
                handleEscape
            );

            window.removeEventListener(
                "scroll",
                handleScroll,
                true
            );

        };

    }, [openProgramMenu]);


    /* =========================================================
       PROGRAM ACTION MENU
    ========================================================= */

    const handleProgramActionClick = (
        event,
        program
    ) => {

        event.stopPropagation();

        if (
            openProgramMenu &&
            openProgramMenu.id === program.id
        ) {

            setOpenProgramMenu(null);
            return;

        }

        const rect =
            event.currentTarget.getBoundingClientRect();

        const menuWidth = 220;
        const menuHeight =
            program.status === "ACTIVE"
                ? 170
                : 120;

        const spacing = 6;

        let left =
            rect.right - menuWidth;

        let top =
            rect.bottom + spacing;


        /* -----------------------------------------------------
           Prevent menu from going outside the viewport
        ----------------------------------------------------- */

        if (
            left + menuWidth >
            window.innerWidth - 8
        ) {

            left =
                window.innerWidth -
                menuWidth -
                8;

        }

        if (left < 8) {
            left = 8;
        }


        if (
            top + menuHeight >
            window.innerHeight - 8
        ) {

            top =
                rect.top -
                menuHeight -
                spacing;

        }

        if (top < 8) {
            top = 8;
        }


        setOpenProgramMenu({
            id: program.id,
            program,
            top,
            left,
        });

    };


    /* =========================================================
       VIEW PROGRAM
    ========================================================= */

    const handleViewProgram = async (
        program
    ) => {

        try {

            setOpenProgramMenu(null);
            setProgramError("");

            const data =
                await getProgramById(
                    program.id
                );

            setSelectedProgram(data);
            setShowViewProgramModal(true);

        } catch (error) {

            console.error(
                "Failed to load program:",
                error
            );

            setProgramError(
                error?.message ||
                "Failed to load program details."
            );

        }

    };

    const handleViewSection = async (section) => {
        try {
            setOpenSectionMenu(null);

            const data = await getSectionById(section.id);

            setSelectedSection(data);
            setShowViewSectionModal(true);
        } catch (error) {
            console.error("Failed to load section:", error);
        }
    };


    /* =========================================================
       EDIT PROGRAM
    ========================================================= */

    const handleEditProgram = (
        program
    ) => {

        setOpenProgramMenu(null);

        setSelectedProgram(program);

        setShowEditProgramModal(true);

    };


    /* =========================================================
       PROGRAM CREATED
    ========================================================= */

    const handleProgramCreated = async () => {

        setShowAddProgramModal(false);
        setOpenProgramMenu(null);

        await loadPrograms();
        await loadCurriculums();
        await loadSections();

    };


    /* =========================================================
       PROGRAM UPDATED
    ========================================================= */

    const handleProgramUpdated = async () => {

        setShowEditProgramModal(false);
        setSelectedProgram(null);
        setOpenProgramMenu(null);

        await loadPrograms();
        await loadCurriculums();
        await loadSections();

    };


    /* =========================================================
       ARCHIVE PROGRAM
    ========================================================= */

    const handleArchiveProgram = async (
        programId
    ) => {

        const confirmed =
            window.confirm(
                "Are you sure you want to archive this program?"
            );

        if (!confirmed) {
            return;
        }

        try {

            setProgramError("");
            setOpenProgramMenu(null);

            await archiveProgram(
                programId
            );

            await loadPrograms();
            await loadCurriculums();
            await loadSections();

        } catch (error) {

            console.error(
                "Failed to archive program:",
                error
            );

            setProgramError(
                error?.message ||
                "Failed to archive program."
            );

        }

    };


    /* =========================================================
       RESTORE PROGRAM
    ========================================================= */

    const handleRestoreProgram = async (
        programId
    ) => {

        const confirmed =
            window.confirm(
                "Are you sure you want to restore this program?"
            );

        if (!confirmed) {
            return;
        }

        try {

            setProgramError("");
            setOpenProgramMenu(null);

            await restoreProgram(
                programId
            );

            await loadPrograms();
            await loadCurriculums();
            await loadSections();

        } catch (error) {

            console.error(
                "Failed to restore program:",
                error
            );

            setProgramError(
                error?.message ||
                "Failed to restore program."
            );

        }

    };

    const handleSectionActionClick = (
        event,
        section
    ) => {

        event.stopPropagation();

        if (
            openSectionMenu &&
            openSectionMenu.id === section.id
        ) {

            setOpenSectionMenu(null);
            return;

        }

        const rect =
            event.currentTarget.getBoundingClientRect();

        const menuWidth = 220;

        const menuHeight =
            section.status === "ACTIVE"
                ? 170
                : 120;

        const spacing = 6;

        let left =
            rect.right - menuWidth;

        let top =
            rect.bottom + spacing;


        /* ---------------------------------------------------------
           Prevent menu from going outside the viewport
        --------------------------------------------------------- */

        if (
            left + menuWidth >
            window.innerWidth - 8
        ) {

            left =
                window.innerWidth -
                menuWidth -
                8;

        }

        if (left < 8) {
            left = 8;
        }


        if (
            top + menuHeight >
            window.innerHeight - 8
        ) {

            top =
                rect.top -
                menuHeight -
                spacing;

        }

        if (top < 8) {
            top = 8;
        }


        setOpenSectionMenu({

            id: section.id,

            section,

            top,

            left,

        });

    };

    /* =========================================================
       SECTION HANDLERS
    ========================================================= */

    const handleSectionCreated = async () => {

        setShowAddSectionModal(false);

        await loadSections();

    };


    const handleEditSection = (
        section
    ) => {

        setSelectedSection(section);
        setOpenSectionMenu(null);
        setShowEditSectionModal(true);

    };


    const handleSectionUpdated = async () => {

        setShowEditSectionModal(false);
        setSelectedSection(null);

        await loadSections();

    };


    const handleArchiveSection = async (
        sectionId
    ) => {

        const confirmed =
            window.confirm(
                "Are you sure you want to archive this section?"
            );

        if (!confirmed) {
            return;
        }

        try {

            setSectionError("");

            await archiveSection(
                sectionId
            );

            setOpenSectionMenu(null);

            await loadSections();

        } catch (error) {

            console.error(
                "Failed to archive section:",
                error
            );

            setSectionError(
                error?.message ||
                "Failed to archive section."
            );

        }

    };


    const handleRestoreSection = async (
        sectionId
    ) => {

        const confirmed =
            window.confirm(
                "Are you sure you want to restore this section?"
            );

        if (!confirmed) {
            return;
        }

        try {

            setSectionError("");

            await restoreSection(
                sectionId
            );

            setOpenSectionMenu(null);

            await loadSections();

        } catch (error) {

            console.error(
                "Failed to restore section:",
                error
            );

            setSectionError(
                error?.message ||
                "Failed to restore section."
            );

        }

    };


    /* =========================================================
       FILTERED PROGRAMS
    ========================================================= */

    const filteredPrograms = useMemo(() => {

        const search =
            programSearch
                .trim()
                .toLowerCase();

        return programs.filter(
            (program) => {

                const matchesArchiveStatus =
                    showArchivedPrograms
                        ? program.status ===
                        "ARCHIVED"
                        : program.status ===
                        "ACTIVE";

                if (!matchesArchiveStatus) {
                    return false;
                }

                if (!search) {
                    return true;
                }

                return (
                    program.code
                        ?.toLowerCase()
                        .includes(search) ||

                    program.name
                        ?.toLowerCase()
                        .includes(search) ||

                    program.description
                        ?.toLowerCase()
                        .includes(search)
                );

            }
        );

    }, [
        programs,
        programSearch,
        showArchivedPrograms,
    ]);


    /* =========================================================
       FILTERED SECTIONS
    ========================================================= */

    const filteredSections = useMemo(() => {

        const search =
            sectionSearch
                .trim()
                .toLowerCase();

        return sections.filter(
            (section) => {

                const matchesArchiveStatus =
                    showArchivedSections
                        ? section.status ===
                        "ARCHIVED"
                        : section.status ===
                        "ACTIVE";

                if (!matchesArchiveStatus) {
                    return false;
                }


                if (
                    sectionProgramFilter !==
                    "ALL"
                ) {

                    if (
                        String(
                            section.programId
                        ) !==
                        String(
                            sectionProgramFilter
                        )
                    ) {

                        return false;

                    }

                }


                if (!search) {
                    return true;
                }


                const academicPeriodText =
                    formatAcademicPeriod(
                        section.academicPeriod
                    ).toLowerCase();


                return (
                    section.name
                        ?.toLowerCase()
                        .includes(search) ||

                    section.program?.code
                        ?.toLowerCase()
                        .includes(search) ||

                    section.program?.name
                        ?.toLowerCase()
                        .includes(search) ||

                    section.curriculum?.versionName
                        ?.toLowerCase()
                        .includes(search) ||

                    academicPeriodText
                        .includes(search)
                );

            }
        );

    }, [
        sections,
        sectionSearch,
        showArchivedSections,
        sectionProgramFilter,
    ]);


    /* =========================================================
       PROGRAM FILTER OPTIONS
    ========================================================= */

    const programFilterOptions = useMemo(() => {

        return programs
            .filter(
                (program) =>
                    program.status ===
                    "ACTIVE"
            )
            .sort(
                (a, b) =>
                    (
                        a.code || ""
                    ).localeCompare(
                        b.code || ""
                    )
            );

    }, [programs]);


    /* =========================================================
       PROGRAM ACTION MENU COMPONENT
       ---------------------------------------------------------
       Rendered through a portal so it is NOT inside the table.
       ========================================================= */

    const programActionMenu =
        openProgramMenu
            ? createPortal(
                <div
                    className="program-action-menu-floating"
                    style={{
                        top:
                            openProgramMenu.top,
                        left:
                            openProgramMenu.left,
                    }}
                    onClick={(event) =>
                        event.stopPropagation()
                    }
                >

                    <div className="program-action-menu-label">
                        PRIMARY ACTIONS
                    </div>


                    {/* VIEW */}

                    <button
                        type="button"
                        className="program-action-menu-item"
                        onClick={() =>
                            handleViewProgram(
                                openProgramMenu.program
                            )
                        }
                    >
                        <Eye size={16} />

                        <span>
                            View Program
                        </span>
                    </button>


                    {/* EDIT */}

                    {openProgramMenu.program.status ===
                        "ACTIVE" && (

                            <button
                                type="button"
                                className="program-action-menu-item"
                                onClick={() =>
                                    handleEditProgram(
                                        openProgramMenu.program
                                    )
                                }
                            >
                                <Pencil size={16} />

                                <span>
                                    Edit Details
                                </span>
                            </button>

                        )}


                    {/* ARCHIVE / RESTORE */}

                    {openProgramMenu.program.status ===
                        "ACTIVE" ? (

                        <button
                            type="button"
                            className="program-action-menu-item danger"
                            onClick={() =>
                                handleArchiveProgram(
                                    openProgramMenu
                                        .program.id
                                )
                            }
                        >
                            <Archive size={16} />

                            <span>
                                Archive Program
                            </span>
                        </button>

                    ) : (

                        <button
                            type="button"
                            className="program-action-menu-item"
                            onClick={() =>
                                handleRestoreProgram(
                                    openProgramMenu
                                        .program.id
                                )
                            }
                        >
                            <ArchiveRestore
                                size={16}
                            />

                            <span>
                                Restore Program
                            </span>
                        </button>

                    )}

                </div>,

                document.body
            )
            : null;


    const sectionActionMenu =
        openSectionMenu
            ? createPortal(

                <div
                    className="program-action-menu-floating"
                    style={{
                        top:
                            openSectionMenu.top,
                        left:
                            openSectionMenu.left,
                    }}
                    onClick={(event) =>
                        event.stopPropagation()
                    }
                >

                    <div className="program-action-menu-label">
                        SECTION ACTIONS
                    </div>


                    {/* VIEW */}

                    <button
                        type="button"
                        className="program-action-menu-item"
                        onClick={() => handleViewSection(openSectionMenu.section)}
                    >
                        <Eye size={16} />
                        <span>View Section</span>
                    </button>


                    {openSectionMenu.section.status ===
                        "ACTIVE" ? (
                        <>

                            {/* EDIT */}

                            <button
                                type="button"
                                className="program-action-menu-item"
                                onClick={() =>
                                    handleEditSection(
                                        openSectionMenu.section
                                    )
                                }
                            >

                                <Pencil size={16} />

                                <span>
                                    Edit Section
                                </span>

                            </button>


                            {/* ARCHIVE */}

                            <button
                                type="button"
                                className="program-action-menu-item danger"
                                onClick={() =>
                                    handleArchiveSection(
                                        openSectionMenu
                                            .section
                                            .id
                                    )
                                }
                            >

                                <Archive size={16} />

                                <span>
                                    Archive Section
                                </span>

                            </button>

                        </>
                    ) : (

                        /* RESTORE */

                        <button
                            type="button"
                            className="program-action-menu-item"
                            onClick={() =>
                                handleRestoreSection(
                                    openSectionMenu
                                        .section
                                        .id
                                )
                            }
                        >

                            <ArchiveRestore
                                size={16}
                            />

                            <span>
                                Restore Section
                            </span>

                        </button>

                    )}

                </div>,

                document.body

            )
            : null;


    /* =========================================================
       RENDER
    ========================================================= */

    return (
        <div className="program-management-page">

            {/* =====================================================
                PAGE HEADER
            ===================================================== */}

            <div className="program-page-header">

                <div>

                    <h1>
                        Program Management
                    </h1>

                    <p>
                        Manage academic programs
                        and their sections.
                    </p>

                </div>

            </div>


            {/* =====================================================
                PROGRAM DIRECTORY
            ===================================================== */}

            <section className="management-section">

                <div className="section-header">

                    <div>

                        <h2>
                            Program Directory
                        </h2>

                        <p>
                            Manage the programs
                            available in the
                            academic system.
                        </p>

                    </div>


                    <button
                        type="button"
                        className="primary-button"
                        onClick={() =>
                            setShowAddProgramModal(
                                true
                            )
                        }
                    >
                        <Plus size={18} />

                        <span>
                            Add Program
                        </span>
                    </button>

                </div>


                {/* PROGRAM TOOLBAR */}

                <div className="management-toolbar">

                    <div className="search-box">

                        <Search size={18} />

                        <input
                            type="text"
                            placeholder="Search programs..."
                            value={programSearch}
                            onChange={(event) =>
                                setProgramSearch(
                                    event.target.value
                                )
                            }
                        />

                    </div>


                    <button
                        type="button"
                        className={
                            showArchivedPrograms
                                ? "secondary-button active"
                                : "secondary-button"
                        }
                        onClick={() =>
                            setShowArchivedPrograms(
                                (current) =>
                                    !current
                            )
                        }
                    >
                        {showArchivedPrograms
                            ? "Show Active"
                            : "Show Archived"}
                    </button>

                </div>


                {/* PROGRAM ERROR */}

                {programError && (

                    <div className="management-error">
                        {programError}
                    </div>

                )}


                {/* PROGRAM TABLE */}

                <div className="management-table-wrapper">

                    <table className="management-table">

                        <thead>

                            <tr>
                                <th>
                                    Program Code
                                </th>

                                <th>
                                    Program Name
                                </th>

                                <th>
                                    Status
                                </th>

                                <th>
                                    Actions
                                </th>
                            </tr>

                        </thead>


                        <tbody>

                            {loadingPrograms ? (

                                <tr>

                                    <td
                                        colSpan="4"
                                        className="table-empty"
                                    >
                                        Loading programs...
                                    </td>

                                </tr>

                            ) : filteredPrograms.length ===
                                0 ? (

                                <tr>

                                    <td
                                        colSpan="4"
                                        className="table-empty"
                                    >
                                        No programs found.
                                    </td>

                                </tr>

                            ) : (

                                filteredPrograms.map(
                                    (program) => (

                                        <tr
                                            key={
                                                program.id
                                            }
                                        >

                                            <td>

                                                <strong>
                                                    {
                                                        program.code
                                                    }
                                                </strong>

                                            </td>


                                            <td>
                                                {
                                                    program.name
                                                }
                                            </td>


                                            <td>

                                                <span
                                                    className={
                                                        program.status ===
                                                            "ACTIVE"
                                                            ? "status-badge active"
                                                            : "status-badge archived"
                                                    }
                                                >
                                                    {
                                                        program.status
                                                    }
                                                </span>

                                            </td>


                                            <td className="table-actions">

                                                <button
                                                    type="button"
                                                    className="icon-button"
                                                    aria-label={`Actions for ${program.name}`}
                                                    onClick={(
                                                        event
                                                    ) =>
                                                        handleProgramActionClick(
                                                            event,
                                                            program
                                                        )
                                                    }
                                                >
                                                    <MoreVertical
                                                        size={
                                                            18
                                                        }
                                                    />
                                                </button>

                                            </td>

                                        </tr>

                                    )
                                )

                            )}

                        </tbody>

                    </table>

                </div>

            </section>


            {/* =====================================================
                SECTION DIRECTORY
            ===================================================== */}

            <section className="management-section">

                <div className="section-header">

                    <div>

                        <h2>
                            Section Directory
                        </h2>

                        <p>
                            Manage sections under
                            their programs,
                            curriculums, and
                            academic periods.
                        </p>

                    </div>


                    <button
                        type="button"
                        className="primary-button"
                        onClick={() =>
                            setShowAddSectionModal(
                                true
                            )
                        }
                        disabled={
                            loadingAcademicPeriods ||
                            academicPeriods.length ===
                            0
                        }
                        title={
                            academicPeriods.length ===
                                0
                                ? "Create an active academic period first."
                                : ""
                        }
                    >
                        <Plus size={18} />

                        <span>
                            Add Section
                        </span>
                    </button>

                </div>


                {/* SECTION TOOLBAR */}

                <div className="management-toolbar">

                    <div className="search-box">

                        <Search size={18} />

                        <input
                            type="text"
                            placeholder="Search sections..."
                            value={sectionSearch}
                            onChange={(event) =>
                                setSectionSearch(
                                    event.target.value
                                )
                            }
                        />

                    </div>


                    <select
                        className="management-select"
                        value={
                            sectionProgramFilter
                        }
                        onChange={(event) =>
                            setSectionProgramFilter(
                                event.target.value
                            )
                        }
                    >

                        <option value="ALL">
                            All Programs
                        </option>

                        {programFilterOptions.map(
                            (program) => (

                                <option
                                    key={
                                        program.id
                                    }
                                    value={
                                        program.id
                                    }
                                >
                                    {program.code} —{" "}
                                    {program.name}
                                </option>

                            )
                        )}

                    </select>


                    <button
                        type="button"
                        className={
                            showArchivedSections
                                ? "secondary-button active"
                                : "secondary-button"
                        }
                        onClick={() =>
                            setShowArchivedSections(
                                (current) =>
                                    !current
                            )
                        }
                    >
                        {showArchivedSections
                            ? "Show Active"
                            : "Show Archived"}
                    </button>

                </div>


                {/* SECTION ERROR */}

                {sectionError && (

                    <div className="management-error">
                        {sectionError}
                    </div>

                )}


                {/* NO ACTIVE ACADEMIC PERIOD */}

                {!loadingAcademicPeriods &&
                    academicPeriods.length ===
                    0 && (

                        <div className="management-warning">
                            No active academic period
                            is available. Create an
                            active academic period
                            before adding a section.
                        </div>

                    )}


                {/* SECTION TABLE */}

                <div className="management-table-wrapper">

                    <table className="management-table">

                        <thead>

                            <tr>

                                <th>
                                    Section Name
                                </th>

                                <th>
                                    Program
                                </th>

                                <th>
                                    Curriculum
                                </th>

                                <th>
                                    Academic Period
                                </th>

                                <th>
                                    Year Level
                                </th>

                                <th>
                                    Status
                                </th>

                                <th>
                                    Actions
                                </th>

                            </tr>

                        </thead>


                        <tbody>

                            {loadingSections ? (

                                <tr>

                                    <td
                                        colSpan="7"
                                        className="table-empty"
                                    >
                                        Loading sections...
                                    </td>

                                </tr>

                            ) : filteredSections.length ===
                                0 ? (

                                <tr>

                                    <td
                                        colSpan="7"
                                        className="table-empty"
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
                                                {
                                                    section.name
                                                }
                                            </td>


                                            <td>

                                                <div className="table-primary-text">
                                                    {
                                                        section
                                                            .program
                                                            ?.code ||
                                                        "—"
                                                    }
                                                </div>

                                                <div className="table-secondary-text">
                                                    {
                                                        section
                                                            .program
                                                            ?.name ||
                                                        "—"
                                                    }
                                                </div>

                                            </td>


                                            <td>
                                                {
                                                    section
                                                        .curriculum
                                                        ?.versionName ||
                                                    "—"
                                                }
                                            </td>


                                            <td>
                                                {formatAcademicPeriod(
                                                    section.academicPeriod
                                                )}
                                            </td>


                                            <td>
                                                {section.yearLevel
                                                    ? `Year ${section.yearLevel}`
                                                    : "—"}
                                            </td>


                                            <td>

                                                <span
                                                    className={
                                                        section.status ===
                                                            "ACTIVE"
                                                            ? "status-badge active"
                                                            : "status-badge archived"
                                                    }
                                                >
                                                    {
                                                        section.status
                                                    }
                                                </span>

                                            </td>


                                            <td className="table-actions">

                                                <div className="action-menu-container">

                                                    <button
                                                        type="button"
                                                        className="icon-button"
                                                        onClick={(event) =>
                                                            handleSectionActionClick(
                                                                event,
                                                                section
                                                            )
                                                        }
                                                    >
                                                        <MoreVertical
                                                            size={
                                                                18
                                                            }
                                                        />
                                                    </button>

                                                </div>

                                            </td>

                                        </tr>

                                    )
                                )

                            )}

                        </tbody>

                    </table>

                </div>

            </section>


            {/* =====================================================
                FLOATING PROGRAM ACTION MENU
            ===================================================== */}

            {programActionMenu}

            {sectionActionMenu}


            {/* =====================================================
                ADD PROGRAM MODAL
            ===================================================== */}

            {showAddProgramModal && (

                <AddProgramModal
                    onClose={() =>
                        setShowAddProgramModal(
                            false
                        )
                    }
                    onCreated={
                        handleProgramCreated
                    }
                />

            )}


            {/* =====================================================
                VIEW PROGRAM MODAL
            ===================================================== */}

            {showViewProgramModal &&
                selectedProgram &&
                createPortal(
                    <ViewProgramModal
                        program={selectedProgram}
                        onClose={() => {
                            setShowViewProgramModal(false);
                            setSelectedProgram(null);
                        }}
                    />,
                    document.body
                )}


            {/* =====================================================
                EDIT PROGRAM MODAL
            ===================================================== */}

            {showEditProgramModal &&
                selectedProgram && (

                    <EditProgramModal
                        program={
                            selectedProgram
                        }
                        onClose={() => {
                            setShowEditProgramModal(
                                false
                            );

                            setSelectedProgram(
                                null
                            );
                        }}
                        onUpdated={
                            handleProgramUpdated
                        }
                    />

                )}


            {/* =====================================================
                ADD SECTION MODAL
            ===================================================== */}

            {showAddSectionModal && (

                <AddSectionModal
                    programs={programs}
                    curriculums={
                        curriculums
                    }
                    academicPeriods={
                        academicPeriods
                    }
                    onClose={() =>
                        setShowAddSectionModal(
                            false
                        )
                    }
                    onCreated={
                        handleSectionCreated
                    }
                />

            )}

            {showViewSectionModal && selectedSection && (
                <ViewSectionModal
                    section={selectedSection}
                    onClose={() => {
                        setShowViewSectionModal(false);
                        setSelectedSection(null);
                    }}
                />
            )}


            {/* =====================================================
                EDIT SECTION MODAL
            ===================================================== */}

            {showEditSectionModal &&
                selectedSection && (

                    <EditSectionModal
                        section={
                            selectedSection
                        }
                        programs={programs}
                        curriculums={
                            curriculums
                        }
                        academicPeriods={
                            academicPeriods
                        }
                        onClose={() => {
                            setShowEditSectionModal(
                                false
                            );

                            setSelectedSection(
                                null
                            );
                        }}
                        onUpdated={
                            handleSectionUpdated
                        }
                    />

                )}

        </div>
    );
};


export default ProgramManagement;