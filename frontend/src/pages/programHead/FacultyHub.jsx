import { useEffect, useMemo, useState } from "react";

import {
    Search,
    Users,
    UserCheck,
    Eye,
    Pencil,
    AlertTriangle,
    Plus
} from "lucide-react";

import "../../styles/programHead/faculty.css";

import FacultyProfileModal
    from "../../components/layout/faculty/FacultyProfileModal";

import {
    getProgramHeadFaculty,
    getProgramHeadFacultyById
} from "../../services/programHeadFacultyService";

import ProgramHeadAddFacultyModal
    from "../../components/layout/faculty/ProgramHeadAddFacultyModal";

import ProgramHeadEditFacultyModal
    from "../../components/layout/faculty/ProgramHeadEditFacultyModal";

function FacultyHub() {

    const [faculty, setFaculty] =
        useState([]);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");

    const [search, setSearch] =
        useState("");

    const [classification, setClassification] =
        useState("ALL");

    const [selectedFaculty, setSelectedFaculty] = useState(null);
    const [showProfileModal, setShowProfileModal] = useState(false);
    const [showAddFacultyModal, setShowAddFacultyModal] = useState(false);
    const [showEditFacultyModal, setShowEditFacultyModal] = useState(false);


    // ========================================================
    // LOAD
    // ========================================================

    useEffect(() => {
        loadFaculty();
    }, []);


    const loadFaculty = async () => {

        try {

            setLoading(true);
            setError("");

            const data =
                await getProgramHeadFaculty();

            setFaculty(
                Array.isArray(data)
                    ? data
                    : []
            );

        } catch (error) {

            console.error(error);

            setError(
                error.message ||
                "Failed to load faculty."
            );

        } finally {

            setLoading(false);

        }

    };

    // ========================================================
    // HELPERS
    // ========================================================

    const getFullName = (member) => {

        return (
            member.name ||
            member.email ||
            `Faculty #${member.id}`
        );

    };


    const getClassification = (member) => {

        return (
            member.classification ||
            "FULL_TIME"
        );

    };


    const getProgramName = (member) => {

        if (member.program) {

            return (
                member.program.code ||
                member.program.name
            );

        }

        return "-";

    };


    const getLoadDetails = (member) => {

        const assignedLoad =
            Number(member.assignedLoad ?? 0);

        const isPartTime =
            getClassification(member) === "PART_TIME";

        const maximumLoad =
            isPartTime ? 15 : 40;

        const percentage =
            Math.round(
                (assignedLoad / maximumLoad) * 100
            );

        const isOverload =
            assignedLoad > maximumLoad;

        return {
            assignedLoad,
            maximumLoad,
            percentage,
            isOverload
        };

    };

    // ========================================================
    // STATISTICS
    // ========================================================

    const statistics = useMemo(() => {

        const total =
            faculty.length;

        const fullTime =
            faculty.filter(
                member =>
                    member.classification ===
                    "FULL_TIME"
            ).length;

        const partTime =
            faculty.filter(
                member =>
                    member.classification ===
                    "PART_TIME"
            ).length;

        const overloaded =
            faculty.filter(member =>
                getLoadDetails(member).isOverload
            ).length;


        return {
            total,
            fullTime,
            partTime,
            overloaded
        };

    }, [faculty]);

    // ========================================================
    // FILTER + ALPHABETICAL SORT
    // ========================================================

    const filteredFaculty = useMemo(() => {

        const searchValue =
            search.toLowerCase().trim();

        return faculty
            .filter(member => {

                const fullName =
                    getFullName(member).toLowerCase();

                const email =
                    String(member.email || "").toLowerCase();

                const id =
                    String(member.displayId || "");

                const matchesSearch =
                    !searchValue ||
                    fullName.includes(searchValue) ||
                    email.includes(searchValue) ||
                    id.includes(searchValue);

                const memberClassification =
                    getClassification(member);

                const matchesClassification =
                    classification === "ALL" ||
                    memberClassification === classification;

                return (
                    matchesSearch &&
                    matchesClassification
                );

            })
            .sort((a, b) =>
                getFullName(a).localeCompare(
                    getFullName(b),
                    undefined,
                    { sensitivity: "base" }
                )
            );

    }, [
        faculty,
        search,
        classification
    ]);


    // ========================================================
    // VIEW PROFILE
    // ========================================================

    const handleViewFaculty = async (id) => {

        try {

            setError("");

            const data =
                await getProgramHeadFacultyById(
                    id
                );

            setSelectedFaculty(data);

            setShowProfileModal(true);

        } catch (error) {

            console.error(error);

            setError(
                error.message ||
                "Failed to load faculty profile."
            );

        }

    };

    const handleEditFaculty = async (id) => {
        try {
            setError("");

            const data =
                await getProgramHeadFacultyById(id);

            setSelectedFaculty(data);
            setShowEditFacultyModal(true);
        } catch (error) {
            console.error(error);
            setError(
                error.message ||
                "Failed to load faculty profile."
            );
        }
    };


    // ========================================================
    // RENDER
    // ========================================================

    return (

        <div className="program-head-faculty-page">

            {/* =================================================
                HEADER
            ================================================= */}

            <div className="program-head-faculty-header">

                <div>
                    <h1>Faculty Hub</h1>

                    <p>
                        Manage faculty members and their
                        academic assignments for your program.
                    </p>
                </div>

                <button
                    type="button"
                    className="program-add-faculty-button"
                    onClick={() =>
                        setShowAddFacultyModal(true)
                    }
                >
                    <Plus size={18} />
                    Add Faculty
                </button>

            </div>


            {/* =================================================
                PROGRAM SCOPE NOTICE
            ================================================= */}

            <div className="program-faculty-notice">

                <Users size={18} />

                <span>
                    Showing faculty members assigned
                    to your program.
                </span>

            </div>


            {/* =================================================
                STATISTICS
            ================================================= */}

            <div className="program-faculty-stats">

                <div className="program-faculty-stat-card">

                    <div className="program-faculty-stat-content">

                        <span>
                            TOTAL FACULTY
                        </span>

                        <strong>
                            {statistics.total}
                        </strong>

                    </div>

                    <div className="program-stat-icon blue">
                        <Users size={21} />
                    </div>

                </div>


                <div className="program-faculty-stat-card">

                    <div className="program-faculty-stat-content">

                        <span>
                            FULL-TIME
                        </span>

                        <strong>
                            {statistics.fullTime}
                        </strong>

                    </div>

                    <div className="program-stat-icon green">
                        <UserCheck size={21} />
                    </div>

                </div>


                <div className="program-faculty-stat-card">

                    <div className="program-faculty-stat-content">

                        <span>
                            PART-TIME
                        </span>

                        <strong>
                            {statistics.partTime}
                        </strong>

                    </div>

                    <div className="program-stat-icon yellow">
                        <Users size={21} />
                    </div>

                </div>


                <div className="program-faculty-stat-card">

                    <div className="program-faculty-stat-content">

                        <span>
                            HIGH LOAD
                        </span>

                        <strong>
                            {statistics.overloaded}
                        </strong>

                    </div>

                    <div className="program-stat-icon red">
                        <AlertTriangle size={21} />
                    </div>

                </div>

            </div>


            {/* =================================================
                SEARCH + FILTER
            ================================================= */}

            <div className="program-faculty-filter-card">

                <div className="program-faculty-search">

                    <Search size={19} />

                    <input
                        type="text"
                        placeholder="Search by name, or ID..."
                        value={search}
                        onChange={(event) =>
                            setSearch(
                                event.target.value
                            )
                        }
                    />

                </div>


                <select
                    value={classification}
                    onChange={(event) =>
                        setClassification(
                            event.target.value
                        )
                    }
                >

                    <option value="ALL">
                        All Classifications
                    </option>

                    <option value="FULL_TIME">
                        Full-Time
                    </option>

                    <option value="PART_TIME">
                        Part-Time
                    </option>

                </select>

            </div>


            {/* =================================================
                ERROR
            ================================================= */}

            {error && (

                <div className="program-faculty-error">

                    {error}

                </div>

            )}


            {/* =================================================
                TABLE
            ================================================= */}

            <div className="program-faculty-table-card">

                {loading ? (

                    <div className="program-faculty-loading">
                        Loading faculty...
                    </div>

                ) : (

                    <table className="program-faculty-table">

                        <thead>

                            <tr>

                                <th>
                                    FACULTY MEMBER
                                </th>

                                <th>
                                    PROGRAM
                                </th>

                                <th>
                                    CLASSIFICATION
                                </th>

                                <th>
                                    ASSIGNED LOADS
                                </th>

                                <th>
                                    AVAILABILITY
                                </th>

                                <th>
                                    ACTIONS
                                </th>

                            </tr>

                        </thead>


                        <tbody>

                            {filteredFaculty.length === 0 ? (

                                <tr>

                                    <td
                                        colSpan="6"
                                        className="program-faculty-empty"
                                    >
                                        No faculty members found.
                                    </td>

                                </tr>

                            ) : (

                                filteredFaculty.map(member => {

                                    const fullName =
                                        getFullName(member);

                                    const memberClassification =
                                        getClassification(member);

                                    const loadDetails =
                                        getLoadDetails(member);


                                    return (

                                        <tr
                                            key={member.id}
                                        >

                                            {/* FACULTY */}

                                            <td>

                                                <div className="program-faculty-member">

                                                    <div className="program-faculty-avatar">

                                                        {fullName
                                                            .charAt(0)
                                                            .toUpperCase()}

                                                    </div>

                                                    <div>

                                                        <strong>
                                                            {fullName}
                                                        </strong>

                                                        <span>
                                                            {member.displayId || "-"}
                                                        </span>

                                                    </div>

                                                </div>

                                            </td>


                                            {/* PROGRAM */}

                                            <td>
                                                {getProgramName(member)}
                                            </td>


                                            {/* CLASSIFICATION */}

                                            <td>

                                                <span
                                                    className={`program-classification-badge ${memberClassification
                                                        .toLowerCase()
                                                        }`}
                                                >

                                                    {memberClassification ===
                                                        "PART_TIME"
                                                        ? "Part-Time"
                                                        : "Full-Time"}

                                                </span>

                                            </td>


                                            {/* LOAD */}

                                            <td>

                                                <div className="program-faculty-load">

                                                    <div className="program-load-top">

                                                        <span>
                                                            {loadDetails.assignedLoad}/
                                                            {loadDetails.maximumLoad} Units
                                                        </span>

                                                        <span>
                                                            {loadDetails.percentage}%
                                                        </span>

                                                    </div>

                                                    <div className="program-load-bar">

                                                        <div
                                                            className={
                                                                loadDetails.isOverload
                                                                    ? "overload"
                                                                    : ""
                                                            }
                                                            style={{
                                                                width: `${Math.min(loadDetails.percentage, 100)}%`
                                                            }}
                                                        />

                                                    </div>

                                                    {loadDetails.isOverload && (
                                                        <span className="faculty-load-status">
                                                            OVERLOAD
                                                        </span>
                                                    )}

                                                </div>

                                            </td>


                                            {/* AVAILABILITY */}

                                            <td>

                                                <span className="program-availability-badge active">
                                                    ACTIVE
                                                </span>

                                            </td>


                                            {/* ACTION */}

                                            <td>

                                                <div className="program-faculty-actions">

                                                    <button
                                                        type="button"
                                                        title="View Faculty Profile"
                                                        className="program-table-icon-button"
                                                        onClick={() =>
                                                            handleViewFaculty(
                                                                member.id
                                                            )
                                                        }
                                                    >

                                                        <Eye size={18} />

                                                    </button>

                                                    <button
                                                        type="button"
                                                        title="Edit Faculty"
                                                        className="program-table-icon-button"
                                                        onClick={() => handleEditFaculty(member.id)}
                                                    >
                                                        <Pencil size={18} />
                                                    </button>

                                                </div>

                                            </td>

                                        </tr>

                                    );

                                })

                            )}

                        </tbody>

                    </table>

                )}


                {!loading && (

                    <div className="program-faculty-table-footer">

                        Showing{" "}
                        {filteredFaculty.length} of{" "}
                        {faculty.length} faculty members

                    </div>

                )}

            </div>


            {/* =================================================
                PROFILE MODAL
            ================================================= */}

            {showProfileModal && (

                <FacultyProfileModal
                    faculty={selectedFaculty}
                    onClose={() => {

                        setShowProfileModal(false);

                        setSelectedFaculty(null);

                    }}
                />

            )}

            {showEditFacultyModal && (
                <ProgramHeadEditFacultyModal
                    faculty={selectedFaculty}
                    onClose={() => {
                        setShowEditFacultyModal(false);
                        setSelectedFaculty(null);
                    }}
                    onUpdated={(updatedFaculty) => {
                        setFaculty((previous) =>
                            previous.map((member) =>
                                member.id === updatedFaculty.id
                                    ? {
                                        ...member,
                                        ...updatedFaculty
                                    }
                                    : member
                            )
                        );

                        setShowEditFacultyModal(false);
                        setSelectedFaculty(null);
                    }}
                />
            )}

            {/* =================================================
                ADD FACULTY MODAL
            ================================================= */}

            {showAddFacultyModal && (
                <ProgramHeadAddFacultyModal
                    onClose={() =>
                        setShowAddFacultyModal(false)
                    }
                    onCreated={(newFaculty) => {
                        setFaculty((previous) => [
                            ...previous,
                            newFaculty
                        ]);

                        setShowAddFacultyModal(false);
                    }}
                />
            )}

        </div>

    );

}


export default FacultyHub;