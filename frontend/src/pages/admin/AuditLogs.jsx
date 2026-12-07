import { useEffect, useMemo, useState } from "react";
import {
    CalendarDays,
    ChevronLeft,
    ChevronRight,
    ChevronDown,
    Download,
    Filter,
    RotateCcw
} from "lucide-react";

import api from "../../services/api";
import { getAuditLogs } from "../../services/auditLogService";

import "../../styles/admin/AuditLogs.css";
import usePageTracking from "../../hooks/usePageTracking";

const MODULE_OPTIONS = [
    {
        value: "",
        label: "All Modules"
    },
    {
        value: "SYSTEM",
        label: "System"
    },
    {
        value: "USER_MANAGEMENT",
        label: "User Management"
    },
    {
        value: "FACULTY_HUB",
        label: "Faculty Hub"
    },
    {
        value: "CURRICULUM",
        label: "Curriculum"
    },
    {
        value: "PROGRAMS",
        label: "Programs"
    },
    {
        value: "SUBJECTS",
        label: "Subjects"
    },
    {
        value: "ROOM_MANAGEMENT",
        label: "Room Management"
    },
    {
        value: "SCHEDULE",
        label: "Schedule"
    },
    {
        value: "MASTER_SCHEDULE",
        label: "Master Schedule"
    },
    {
        value: "REPORTS",
        label: "Reports"
    },
    {
        value: "ARCHIVES",
        label: "Archives"
    },
    {
        value: "SETTINGS",
        label: "Settings"
    }
];

const ACTION_OPTIONS = [
    {
        value: "",
        label: "All Actions"
    },
    {
        value: "LOGIN",
        label: "Login"
    },
    {
        value: "CREATE",
        label: "Create"
    },
    {
        value: "UPDATE",
        label: "Update"
    },
    {
        value: "DELETE",
        label: "Delete"
    },
    {
        value: "ARCHIVE",
        label: "Archive"
    },
    {
        value: "RESTORE",
        label: "Restore"
    }
];

const formatModule = (module) => {
    const found = MODULE_OPTIONS.find(
        (item) => item.value === module
    );

    if (found) {
        return found.label;
    }

    return module
        ?.replaceAll("_", " ")
        ?.toLowerCase()
        ?.replace(/\b\w/g, (letter) => letter.toUpperCase()) || "-";
};

const formatAction = (action) => {
    return action
        ?.replaceAll("_", " ")
        ?.toLowerCase()
        ?.replace(/\b\w/g, (letter) => letter.toUpperCase()) || "-";
};

const formatDateTime = (dateValue) => {
    if (!dateValue) {
        return {
            date: "-",
            time: "-"
        };
    }

    const date = new Date(dateValue);

    return {
        date: date.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric"
        }),
        time: date.toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit"
        })
    };
};

const formatUser = (user) => {
    if (!user) {
        return {
            name: "System",
            role: ""
        };
    }

    return {
        name: user.name || "Unknown User",
        role: user.role
            ? user.role
                .replaceAll("_", " ")
                .replace(/\b\w/g, (letter) =>
                    letter.toUpperCase()
                )
            : ""
    };
};

const getActionClass = (action) => {
    switch (action) {
        case "CREATE":
            return "action-create";

        case "UPDATE":
            return "action-update";

        case "DELETE":
            return "action-delete";

        case "LOGIN":
            return "action-login";

        case "ARCHIVE":
            return "action-archive";

        case "RESTORE":
            return "action-restore";

        default:
            return "";
    }
};

const getTodayString = () => {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(
        today.getMonth() + 1
    ).padStart(2, "0");
    const day = String(
        today.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

const getDefaultStartDate = () => {
    const today = new Date();

    today.setDate(
        today.getDate() - 30
    );

    const year = today.getFullYear();
    const month = String(
        today.getMonth() + 1
    ).padStart(2, "0");
    const day = String(
        today.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

function AuditLogs() {

    usePageTracking(
        "Audit Logs",
        "/admin/audit-logs"
    );

    const [logs, setLogs] = useState([]);
    const [users, setUsers] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [filters, setFilters] = useState({
        module: "",
        action: "",
        userId: "",
        startDate: getDefaultStartDate(),
        endDate: getTodayString(),
        academicYear: ""
    });

    const [appliedFilters, setAppliedFilters] = useState({
        module: "",
        action: "",
        userId: "",
        startDate: getDefaultStartDate(),
        endDate: getTodayString(),
        academicYear: ""
    });

    const [page, setPage] = useState(1);
    const [pagination, setPagination] = useState({
        page: 1,
        limit: 7,
        total: 0,
        totalPages: 1
    });

    const [academicYears, setAcademicYears] = useState([]);

    const loadUsers = async () => {
        try {
            const response = await api("/users");

            const data = Array.isArray(response)
                ? response
                : response.data ||
                  response.users ||
                  [];

            setUsers(data);
        } catch (error) {
            console.error(
                "Failed to load users:",
                error
            );
        }
    };

    const loadAcademicYears = async () => {
        try {
            const response = await getAuditLogs({
                page: 1,
                limit: 100
            });

            const logsData = response.logs || [];

            const years = [
                ...new Set(
                    logsData
                        .map(
                            (log) =>
                                log.academicYear
                        )
                        .filter(Boolean)
                )
            ];

            setAcademicYears(years);
        } catch (error) {
            console.error(
                "Failed to load academic years:",
                error
            );
        }
    };

    const loadLogs = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getAuditLogs({
                ...appliedFilters,
                page,
                limit: 7
            });

            setLogs(response.logs || []);

            setPagination(
                response.pagination || {
                    page,
                    limit: 7,
                    total: response.logs?.length || 0,
                    totalPages: 1
                }
            );
        } catch (error) {
            console.error(
                "Failed to load audit logs:",
                error
            );

            setError(
                error.message ||
                "Failed to load audit logs."
            );

            setLogs([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadUsers();
        loadAcademicYears();
    }, []);

    useEffect(() => {
        loadLogs();
    }, [page, appliedFilters]);

    const handleFilterChange = (field, value) => {
        setFilters((previous) => ({
            ...previous,
            [field]: value
        }));
    };

    const applyFilters = () => {
        setPage(1);
        setAppliedFilters({
            ...filters
        });
    };

    const resetFilters = () => {
        const defaultFilters = {
            module: "",
            action: "",
            userId: "",
            startDate: getDefaultStartDate(),
            endDate: getTodayString(),
            academicYear: ""
        };

        setFilters(defaultFilters);
        setAppliedFilters(defaultFilters);
        setPage(1);
    };

    const totalText = useMemo(() => {
        const total = pagination.total || 0;

        if (total === 0) {
            return "Showing 0 of 0 recorded activities";
        }

        const start =
            (pagination.page - 1) *
                pagination.limit +
            1;

        const end = Math.min(
            pagination.page *
                pagination.limit,
            total
        );

        return `Showing ${start}-${end} of ${total} recorded activities`;
    }, [pagination]);

    const downloadReport = async () => {
        try {
            const response = await getAuditLogs({
                ...appliedFilters,
                page: 1,
                limit: 100
            });

            const allLogs = response.logs || [];

            if (allLogs.length === 0) {
                alert(
                    "There are no audit logs to download."
                );

                return;
            }

            const headers = [
                "Date & Time",
                "User",
                "Role",
                "Action",
                "Module",
                "Description",
                "Academic Year",
            ];

            const escapeCsv = (value) => {
                const stringValue =
                    value === null ||
                    value === undefined
                        ? ""
                        : String(value);

                return `"${stringValue.replaceAll(
                    '"',
                    '""'
                )}"`;
            };

            const rows = allLogs.map((log) => {
                const dateTime =
                    formatDateTime(
                        log.createdAt
                    );

                const user =
                    formatUser(log.user);

                return [
                    `${dateTime.date} ${dateTime.time}`,
                    user.name,
                    user.role,
                    formatAction(log.action),
                    formatModule(log.module),
                    log.description || "",
                    log.academicYear || "",
                ].map(escapeCsv).join(",");
            });

            const csv = [
                headers.map(escapeCsv).join(","),
                ...rows
            ].join("\n");

            const blob = new Blob(
                [csv],
                {
                    type: "text/csv;charset=utf-8;"
                }
            );

            const url =
                URL.createObjectURL(blob);

            const link =
                document.createElement("a");

            link.href = url;

            link.download =
                `scheduLogic-audit-log-${getTodayString()}.csv`;

            document.body.appendChild(link);

            link.click();

            document.body.removeChild(link);

            URL.revokeObjectURL(url);
        } catch (error) {
            console.error(
                "Failed to download audit report:",
                error
            );

            alert(
                "Failed to download the audit report."
            );
        }
    };

    return (
        <div className="audit-page">

            {/* Page Header */}
            <div className="audit-page-header">

                <div className="audit-title-area">
                    <div>
                        <div className="audit-title-row">
                            <h1>
                                Activity &amp; Audit Log
                            </h1>

                            <span className="live-badge">
                                <span></span>
                                LIVE MONITORING: ACTIVE
                            </span>
                        </div>
                    </div>
                </div>

                <div className="audit-header-actions">

                    <button
                        className="outline-button"
                        onClick={applyFilters}
                    >
                        <Filter size={16} />
                        Apply Filters
                    </button>

                    <button
                        className="download-button"
                        onClick={downloadReport}
                    >
                        <Download size={16} />
                        Download Full Log Report
                    </button>

                </div>

            </div>

            {/* Filters */}
            <section className="audit-filter-card">

                <div className="audit-filter-group">
                    <label>MODULE</label>

                    <div className="select-wrapper">
                        <select
                            value={filters.module}
                            onChange={(event) =>
                                handleFilterChange(
                                    "module",
                                    event.target.value
                                )
                            }
                        >
                            {MODULE_OPTIONS.map(
                                (option) => (
                                    <option
                                        key={
                                            option.value
                                        }
                                        value={
                                            option.value
                                        }
                                    >
                                        {option.label}
                                    </option>
                                )
                            )}
                        </select>

                        <ChevronDown size={15} />
                    </div>
                </div>

                <div className="audit-filter-group">
                    <label>ACTION</label>

                    <div className="select-wrapper">
                        <select
                            value={filters.action}
                            onChange={(event) =>
                                handleFilterChange(
                                    "action",
                                    event.target.value
                                )
                            }
                        >
                            {ACTION_OPTIONS.map(
                                (option) => (
                                    <option
                                        key={
                                            option.value
                                        }
                                        value={
                                            option.value
                                        }
                                    >
                                        {option.label}
                                    </option>
                                )
                            )}
                        </select>

                        <ChevronDown size={15} />
                    </div>
                </div>

                <div className="audit-filter-group users-filter">
                    <label>USERS</label>

                    <div className="select-wrapper">
                        <select
                            value={filters.userId}
                            onChange={(event) =>
                                handleFilterChange(
                                    "userId",
                                    event.target.value
                                )
                            }
                        >
                            <option value="">
                                All Users
                            </option>

                            {users.map((user) => (
                                <option
                                    key={user.id}
                                    value={user.id}
                                >
                                    {user.name}
                                </option>
                            ))}
                        </select>

                        <ChevronDown size={15} />
                    </div>
                </div>

                <div className="audit-filter-group date-filter">
                    <label>DATE RANGE</label>

                    <div className="date-range-inputs">
                        <input
                            type="date"
                            value={
                                filters.startDate
                            }
                            onChange={(event) =>
                                handleFilterChange(
                                    "startDate",
                                    event.target.value
                                )
                            }
                        />

                        <span>—</span>

                        <input
                            type="date"
                            value={
                                filters.endDate
                            }
                            onChange={(event) =>
                                handleFilterChange(
                                    "endDate",
                                    event.target.value
                                )
                            }
                        />

                        <CalendarDays
                            size={15}
                        />
                    </div>
                </div>

                <div className="audit-filter-group academic-filter">
                    <label>ACADEMIC YEAR</label>

                    <div className="select-wrapper">
                        <select
                            value={
                                filters.academicYear
                            }
                            onChange={(event) =>
                                handleFilterChange(
                                    "academicYear",
                                    event.target.value
                                )
                            }
                        >
                            <option value="">
                                All Academic Years
                            </option>

                            {academicYears.map(
                                (year) => (
                                    <option
                                        key={year}
                                        value={year}
                                    >
                                        {year}
                                    </option>
                                )
                            )}
                        </select>

                        <ChevronDown size={15} />
                    </div>
                </div>

            </section>

            {/* Table */}
            <section className="audit-table-card">

                <div className="audit-table-wrapper">

                    <table className="audit-table">

                        <thead>
                            <tr>
                                <th>DATE &amp; TIME</th>
                                <th>USERS</th>
                                <th>ACTION</th>
                                <th>MODULE</th>
                                <th>DESCRIPTION</th>
                            </tr>
                        </thead>

                        <tbody>

                            {loading && (
                                <tr>
                                    <td
                                        colSpan="6"
                                        className="table-message"
                                    >
                                        Loading audit logs...
                                    </td>
                                </tr>
                            )}

                            {!loading &&
                                error && (
                                    <tr>
                                        <td
                                            colSpan="6"
                                            className="table-message error"
                                        >
                                            {error}
                                        </td>
                                    </tr>
                                )}

                            {!loading &&
                                !error &&
                                logs.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan="6"
                                            className="table-message"
                                        >
                                            No audit activities
                                            found for the
                                            selected filters.
                                        </td>
                                    </tr>
                                )}

                            {!loading &&
                                !error &&
                                logs.map((log) => {
                                    const dateTime =
                                        formatDateTime(
                                            log.createdAt
                                        );

                                    const user =
                                        formatUser(
                                            log.user
                                        );

                                    return (
                                        <tr
                                            key={log.id}
                                        >

                                            <td>
                                                <div className="date-cell">
                                                    <strong>
                                                        {
                                                            dateTime.date
                                                        }
                                                    </strong>

                                                    <span>
                                                        {
                                                            dateTime.time
                                                        }
                                                    </span>
                                                </div>
                                            </td>

                                            <td>
                                                <div className="user-cell">
                                                    <strong>
                                                        {
                                                            user.name
                                                        }
                                                    </strong>

                                                    <span>
                                                        {
                                                            user.role
                                                        }
                                                    </span>
                                                </div>
                                            </td>

                                            <td>
                                                <span
                                                    className={`action-badge ${getActionClass(
                                                        log.action
                                                    )}`}
                                                >
                                                    {formatAction(
                                                        log.action
                                                    )}
                                                </span>
                                            </td>

                                            <td>
                                                <span className="module-cell">
                                                    {formatModule(
                                                        log.module
                                                    )}
                                                </span>
                                            </td>

                                            <td>
                                                <span className="description-cell">
                                                    {log.description ||
                                                        "-"}
                                                </span>
                                            </td>

                                        </tr>
                                    );
                                })}

                        </tbody>

                    </table>

                </div>

                {/* Table Footer */}
                <div className="audit-table-footer">

                    <span>
                        {totalText}
                    </span>

                    <div className="pagination">

                        <button
                            disabled={
                                page <= 1 ||
                                loading
                            }
                            onClick={() =>
                                setPage(
                                    (previous) =>
                                        Math.max(
                                            previous - 1,
                                            1
                                        )
                                )
                            }
                        >
                            <ChevronLeft size={17} />
                        </button>

                        <span className="current-page">
                            {pagination.page}
                        </span>

                        <button
                            disabled={
                                page >=
                                    pagination.totalPages ||
                                loading
                            }
                            onClick={() =>
                                setPage(
                                    (previous) =>
                                        Math.min(
                                            previous + 1,
                                            pagination.totalPages
                                        )
                                )
                            }
                        >
                            <ChevronRight size={17} />
                        </button>

                    </div>

                </div>

            </section>

        </div>
    );
}

export default AuditLogs;