import { useEffect, useMemo, useState } from "react";

import {
    Search,
    Plus,
    Users,
    GraduationCap,
    UserCheck,
    Eye,
    Pencil,
} from "lucide-react";

import "../../styles/admin/faculty.css";

import AddFacultyModal from "../../components/layout/faculty/AddFacultyModal";
import FacultyProfileModal from "../../components/layout/faculty/FacultyProfileModal";
import EditFacultyModal from "../../components/layout/faculty/EditFacultyModal";

import { getFaculty, getFacultyById } from "../../services/facultyService";

import { getPrograms } from "../../services/programService";

import usePageTracking from "../../hooks/usePageTracking";

const CANONICAL_DEPARTMENTS = {
    "ICT AND ENGINEERING": "ICT and Engineering",
    "ICT": "ICT and Engineering",
    "BUSINESS MANAGEMENT": "Business Management",
    "BUSINESS AND MANAGEMENT": "Business Management",
    "GENERAL EDUCATION": "General Education",
    "GEN ED": "General Education",
    "CRIMINOLOGY": "Criminology",
    "TMHM": "TMHM",
};

const normalizeDepartment = (value) => {
    if (typeof value !== "string") {
        return "";
    }

    const trimmed = value.trim().replace(/\s+/g, " ");

    if (!trimmed) {
        return "";
    }

    return CANONICAL_DEPARTMENTS[trimmed.toUpperCase()] || trimmed;
};

function FacultyHub() {

    usePageTracking(
        "Faculty",
        "/admin/faculty"
    );

    const [faculty, setFaculty] = useState([]);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [search, setSearch] = useState("");

    const [department, setDepartment] = useState("ALL");

    const [classification, setClassification] = useState("ALL");

    const [programs, setPrograms] = useState([]);

    const [showAddModal, setShowAddModal] = useState(false);

    const [selectedFaculty, setSelectedFaculty] = useState(null);

    const [showProfileModal, setShowProfileModal] = useState(false);

    const [showEditModal, setShowEditModal] = useState(false);

    // --------------------------------
    // INITIAL LOAD
    // --------------------------------

    useEffect(() => {
        loadFaculty();
        loadPrograms();
    }, []);

    // --------------------------------
    // LOAD FACULTY
    // --------------------------------

    const loadFaculty = async () => {
        try {
            setLoading(true);
            setError("");

            const data = await getFaculty();

            setFaculty(data);
        } catch (error) {
            console.error(error);

            setError(error.message || "Failed to load faculty.");
        } finally {
            setLoading(false);
        }
    };

    // --------------------------------
    // LOAD PROGRAMS
    // --------------------------------

    const loadPrograms = async () => {
        try {
            const data = await getPrograms();

            setPrograms(data);
        } catch (error) {
            console.error(error);
        }
    };

    // --------------------------------
    // STATISTICS
    // --------------------------------

    const statistics = useMemo(() => {
        const total = faculty.length;

        const programHeads = faculty.filter(
            (member) => member.role === "PROGRAM_HEAD",
        ).length;

        const assigned = faculty.filter(
            (member) => member.programId !== null && member.programId !== undefined,
        ).length;

        return {
            total,
            programHeads,
            assigned,
        };
    }, [faculty]);

    // --------------------------------
    // DEPARTMENTS
    // --------------------------------

    const departments = useMemo(() => {
        const departmentMap = new Map();

        faculty.forEach((member) => {
            const normalized = normalizeDepartment(member.department);

            if (!normalized) {
                return;
            }

            const key = normalized.toUpperCase();

            if (!departmentMap.has(key)) {
                departmentMap.set(key, normalized);
            }
        });

        return Array.from(departmentMap.values()).sort((a, b) =>
            a.localeCompare(b, undefined, { sensitivity: "base" })
        );
    }, [faculty]);

    // --------------------------------
    // HELPERS
    // --------------------------------

    const getFullName = (member) => {
        if (member.name) {
            return member.name;
        }

        return (
            [member.firstName, member.middleName, member.lastName]
                .filter(Boolean)
                .join(" ") || member.email
        );
    };

    const getClassification = (member) => {
        return member.classification || "FULL_TIME";
    };

    const getLoadDetails = (member) => {
        const assignedLoad = Number(member.assignedLoad ?? 0);

        const isPartTime = getClassification(member) === "PART_TIME";

        const maximumLoad = isPartTime ? 15 : 40;

        const percentage = Math.round(
            (assignedLoad / maximumLoad) * 100
        );

        const isPartTimeFullLoad =
            isPartTime && assignedLoad >= 15;

        const isOverload =
            isPartTime
                ? assignedLoad > 15
                : assignedLoad > 40;

        return {
            assignedLoad,
            maximumLoad,
            percentage,
            isPartTimeFullLoad,
            isOverload
        };
    };

    const getDepartment = (member) => {
        return normalizeDepartment(member.department) || "-";
    };

    // --------------------------------
    // FILTER + ALPHABETICAL SORT
    // --------------------------------

    const filteredFaculty = useMemo(() => {
        const searchValue = search.toLowerCase().trim();

        return faculty
            .filter((member) => {
                const fullName = getFullName(member);

                const matchesSearch =
                    !searchValue ||
                    fullName.toLowerCase().includes(searchValue) ||
                    String(member.displayId || "")
                        .toLowerCase()
                        .includes(searchValue) ||
                    String(member.email).toLowerCase().includes(searchValue);

                const matchesDepartment =
                    department === "ALL" ||
                    normalizeDepartment(member.department).toUpperCase() ===
                        normalizeDepartment(department).toUpperCase();

                const memberClassification = getClassification(member);

                const matchesClassification =
                    classification === "ALL" ||
                    memberClassification === classification;

                return (
                    matchesSearch &&
                    matchesDepartment &&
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
    }, [faculty, search, department, classification]);

    // --------------------------------
    // FACULTY CREATED
    // --------------------------------

    const handleFacultyCreated = (newFaculty) => {
        setFaculty((previous) => [...previous, newFaculty]);
    };

    // --------------------------------
    // FACULTY UPDATED
    // --------------------------------

    const handleFacultyUpdated = (updatedFaculty) => {
        setFaculty((previous) =>
            previous.map((member) =>
                member.id === updatedFaculty.id ? updatedFaculty : member,
            ),
        );
    };

    // --------------------------------
    // RENDER
    // --------------------------------

    return (
        <div className="page faculty-page">
            {/* HEADER */}

            <div className="faculty-page-header">
                <div>
                    <h1>Faculty Hub</h1>

                    <p>
                        Manage faculty members and their academic assignments for the
                        campus.
                    </p>
                </div>

                <button
                    className="primary-button"
                    onClick={() => setShowAddModal(true)}
                >
                    <Plus size={17} />
                    Add Faculty Member
                </button>
            </div>

            {/* STATISTICS */}

            <div className="faculty-stats">
                <div className="faculty-stat-card">
                    <div className="faculty-stat-content">
                        <span>TOTAL FACULTY</span>

                        <strong>{statistics.total}</strong>
                    </div>

                    <div className="stat-icon blue">
                        <Users size={21} />
                    </div>
                </div>

                <div className="faculty-stat-card">
                    <div className="faculty-stat-content">
                        <span>PROGRAM HEADS</span>

                        <strong>{statistics.programHeads}</strong>
                    </div>

                    <div className="stat-icon yellow">
                        <GraduationCap size={21} />
                    </div>
                </div>

                <div className="faculty-stat-card">
                    <div className="faculty-stat-content">
                        <span>ASSIGNED TO PROGRAM</span>

                        <strong>{statistics.assigned}</strong>
                    </div>

                    <div className="stat-icon green">
                        <UserCheck size={21} />
                    </div>
                </div>
            </div>

            {/* SEARCH + FILTERS */}

            <div className="faculty-filter-card">
                <div className="faculty-search">
                    <Search size={19} />

                    <input
                        type="text"
                        placeholder="Search by name, or ID..."
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                    />
                </div>

                <select
                    value={department}
                    onChange={(event) => setDepartment(event.target.value)}
                >
                    <option value="ALL">All Departments</option>

                    {departments.map((item) => (
                        <option key={item} value={item}>
                            {item}
                        </option>
                    ))}
                </select>

                <select
                    value={classification}
                    onChange={(event) => setClassification(event.target.value)}
                >
                    <option value="ALL">All Classifications</option>

                    <option value="FULL_TIME">Full-Time</option>

                    <option value="PART_TIME">Part-Time</option>
                </select>
            </div>

            {/* ERROR */}

            {error && <div className="page-error">{error}</div>}

            {/* TABLE */}

            <div className="faculty-table-card">
                {loading ? (
                    <div className="page-loading">Loading faculty...</div>
                ) : (
                    <table className="faculty-table">
                        <thead>
                            <tr>
                                <th>FACULTY MEMBER</th>

                                <th>DEPARTMENT</th>

                                <th>CLASSIFICATION</th>

                                <th>ASSIGNED LOADS</th>

                                <th>AVAILABILITY</th>

                                <th>ACTIONS</th>
                            </tr>
                        </thead>

                        <tbody>
                            {filteredFaculty.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="faculty-empty">
                                        No faculty members found.
                                    </td>
                                </tr>
                            ) : (
                                filteredFaculty.map((member) => {
                                    const fullName = getFullName(member);

                                    const classification = getClassification(member);
                                    const loadDetails = getLoadDetails(member);

                                    return (
                                        <tr key={member.id}>
                                            {/* FACULTY */}

                                            <td>
                                                <div className="faculty-member">
                                                    <div className="faculty-avatar">
                                                        {fullName.charAt(0).toUpperCase()}
                                                    </div>

                                                    <div>
                                                        <strong>{fullName}</strong>

                                                        <span>{member.displayId || "-"}</span>
                                                    </div>
                                                </div>
                                            </td>

                                            {/* DEPARTMENT */}

                                            <td>{getDepartment(member)}</td>

                                            {/* CLASSIFICATION */}

                                            <td>
                                                <span
                                                    className={`classification-badge ${loadDetails.isPartTimeFullLoad
                                                        ? "part-time-full-load"
                                                        : classification.toLowerCase()
                                                        }`}
                                                >
                                                    {loadDetails.isPartTimeFullLoad
                                                        ? "Part-Time Full Load"
                                                        : classification === "PART_TIME"
                                                            ? "Part-Time"
                                                            : "Full-Time"}
                                                </span>
                                            </td>

                                            {/* LOADS */}

                                            {/* LOADS */}

                                            <td>
                                                <div
                                                    className={`faculty-load-bar ${loadDetails.isOverload ? "overload" : ""
                                                        }`}
                                                >
                                                    <div className="faculty-load-info">
                                                        <span>
                                                            {loadDetails.assignedLoad}/{loadDetails.maximumLoad} Units
                                                        </span>

                                                        <span>
                                                            {loadDetails.percentage}%
                                                        </span>
                                                    </div>

                                                    <div className="faculty-load-track">
                                                        <div
                                                            className="faculty-load-progress"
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
                                                <span className="availability-badge active">
                                                    ACTIVE
                                                </span>
                                            </td>

                                            {/* ACTIONS */}

                                            <td>
                                                <div className="faculty-actions">
                                                    <button
                                                        type="button"
                                                        title="View"
                                                        className="table-icon-button"
                                                        onClick={async () => {
                                                            try {
                                                                const data = await getFacultyById(member.id);

                                                                setSelectedFaculty(data);

                                                                setShowProfileModal(true);
                                                            } catch (error) {
                                                                setError(
                                                                    error.message ||
                                                                    "Failed to load faculty profile.",
                                                                );
                                                            }
                                                        }}
                                                    >
                                                        <Eye size={18} />
                                                    </button>

                                                    <button
                                                        type="button"
                                                        title="Edit"
                                                        className="table-icon-button"
                                                        onClick={async () => {
                                                            try {
                                                                const data = await getFacultyById(member.id);

                                                                setSelectedFaculty(data);

                                                                setShowEditModal(true);
                                                            } catch (error) {
                                                                console.error(error);

                                                                setError(
                                                                    error.message ||
                                                                    "Failed to load faculty for editing.",
                                                                );
                                                            }
                                                        }}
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
                    <div className="faculty-table-footer">
                        Showing {filteredFaculty.length} of {faculty.length} faculty members
                    </div>
                )}
            </div>

            {/* ADD FACULTY MODAL */}

            {showAddModal && (
                <AddFacultyModal
                    programs={programs}
                    onClose={() => setShowAddModal(false)}
                    onCreated={handleFacultyCreated}
                />
            )}

            {/* FACULTY PROFILE MODAL */}

            {showProfileModal && (
                <FacultyProfileModal
                    faculty={selectedFaculty}
                    onClose={() => {
                        setShowProfileModal(false);
                        setSelectedFaculty(null);
                    }}
                />
            )}

            {/* EDIT FACULTY MODAL */}

            {showEditModal && (
                <EditFacultyModal
                    faculty={selectedFaculty}
                    programs={programs}
                    onClose={() => {
                        setShowEditModal(false);
                        setSelectedFaculty(null);
                    }}
                    onUpdated={handleFacultyUpdated}
                />
            )}
        </div>
    );
}

export default FacultyHub;
