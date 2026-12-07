import { useEffect, useMemo, useState } from "react";
import {
    ArrowRight,
    Bell,
    CheckCircle2,
    CircleAlert,
    DoorOpen,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";
import usePageTracking from "../../hooks/usePageTracking";
import "../../styles/admin/Dashboard.css";
import { getSettings } from "../../services/settingsService";

function Dashboard() {
    const navigate = useNavigate();

    usePageTracking(
        "Dashboard",
        "/admin/dashboard"
    );

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [schedules, setSchedules] = useState([]);
    const [rooms, setRooms] = useState([]);
    const [users, setUsers] = useState([]);
    const [sections, setSections] = useState([]);
    const [aiAnalysis, setAiAnalysis] = useState(null);
    const [aiAnalysisError, setAiAnalysisError] = useState("");
    const [aiEnabled, setAiEnabled] = useState(false);
    const [currentDate, setCurrentDate] = useState(
        new Date(
            new Date().getFullYear(),
            new Date().getMonth(),
            1
        )
    );


    /*
     * ------------------------------------------------------------
     * LOAD DASHBOARD DATA
     * ------------------------------------------------------------
     */

    const loadDashboard = async () => {
        try {
            setLoading(true);
            setError("");

            const [
                schedulesResponse,
                roomsResponse,
                usersResponse,
                sectionsResponse
            ] = await Promise.all([
                api("/schedules"),
                api("/rooms"),
                api("/users"),
                api("/sections")
            ]);

            setSchedules(
                Array.isArray(schedulesResponse)
                    ? schedulesResponse
                    : schedulesResponse?.data ||
                    schedulesResponse?.schedules ||
                    []
            );

            setRooms(
                Array.isArray(roomsResponse)
                    ? roomsResponse
                    : roomsResponse?.data ||
                    roomsResponse?.rooms ||
                    []
            );

            setUsers(
                Array.isArray(usersResponse)
                    ? usersResponse
                    : usersResponse?.data ||
                    usersResponse?.users ||
                    []
            );

            setSections(
                Array.isArray(sectionsResponse)
                    ? sectionsResponse
                    : sectionsResponse?.data ||
                    sectionsResponse?.sections ||
                    []
            );

            // Check whether AI recommendations are enabled.
            try {
                const settingsResponse = await getSettings();
                const savedSettings = settingsResponse?.settings ?? settingsResponse;
                const isEnabled = savedSettings?.enableAI ?? true;

                setAiEnabled(isEnabled);
                setAiAnalysisError("");

                if (isEnabled) {
                    const analysisResponse = await api(
                        "/ai/dashboard-analysis"
                    );

                    setAiAnalysis(analysisResponse);
                } else {
                    setAiAnalysis(null);
                }
            } catch (analysisErr) {
                console.error(
                    "Failed to load AI settings or analysis:",
                    analysisErr
                );

                setAiEnabled(false);
                setAiAnalysis(null);
                setAiAnalysisError(
                    "Unable to load scheduling analysis."
                );
            }
        } catch (err) {
            console.error(
                "Failed to load dashboard:",
                err
            );

            setError(
                "Unable to load dashboard data."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadDashboard();
    }, []);

    /*
     * ------------------------------------------------------------
     * FACULTY
     * ------------------------------------------------------------
     */

    const faculty = useMemo(() => {
        return users.filter(
            (user) =>
                user.role === "FACULTY" ||
                user.role === "PROGRAM_HEAD"
        );
    }, [users]);


    const facultyUnitsById = useMemo(() => {
        const unitsByFaculty = new Map();
        const countedAssignments = new Set();

        schedules.forEach((schedule) => {
            if (!schedule.facultyId || !schedule.courseId || !schedule.sectionId) {
                return;
            }

            const facultyId = Number(schedule.facultyId);

            // Count the same course and section only once,
            // even if it has separate lecture and laboratory schedules.
            const assignmentKey = [
                facultyId,
                schedule.courseId,
                schedule.sectionId
            ].join("-");

            if (countedAssignments.has(assignmentKey)) {
                return;
            }

            countedAssignments.add(assignmentKey);

            const units = Number(schedule.course?.units) || 0;

            unitsByFaculty.set(
                facultyId,
                (unitsByFaculty.get(facultyId) || 0) + units
            );
        });

        return unitsByFaculty;
    }, [schedules]);

    /*
     * ------------------------------------------------------------
     * ACTIVE SECTIONS
     * ------------------------------------------------------------
     */

    const activeSections = useMemo(() => {
        return sections.filter(
            (section) =>
                !section.status ||
                section.status === "ACTIVE"
        );
    }, [sections]);

    /*
     * ------------------------------------------------------------
     * FACULTY WORKLOAD
     * ------------------------------------------------------------
     *
     * The donut represents the distribution of faculty
     * classifications:
     *
     *   Full-time
     *   Part-time
     *   Part-time Full Load
     *
     * The CENTER of the donut shows the average number
     * of assigned classes per faculty member.
     *
     * Example:
     *
     *   5 faculty
     *   20 total schedules
     *
     *   20 / 5 = 4.0 average classes
     *
     * This means the dashboard is showing workload
     * distribution AND average workload instead of
     * simply displaying the number of faculty.
     * ------------------------------------------------------------
     */

    const facultyWorkload = useMemo(() => {
        const totalFaculty = faculty.length;

        if (totalFaculty === 0) {
            return {
                totalFaculty: 0,
                fullTime: 0,
                partTime: 0,
                partTimeFullLoad: 0
            };
        }

        /*
         * --------------------------------------------------------
         * FACULTY CLASSIFICATION
         * --------------------------------------------------------
         */

        const fullTimeFaculty = faculty.filter(
            (member) =>
                member.classification ===
                "FULL_TIME"
        );

        const partTimeFaculty = faculty.filter(
            (member) =>
                member.classification ===
                "PART_TIME"
        );

        /*
 * Part-time faculty with 15 or more
 * teaching units are considered
 * Part-Time Full Load.
 */

        const partTimeFullLoadFaculty = partTimeFaculty.filter(
            (member) =>
                (facultyUnitsById.get(Number(member.id)) || 0) >= 15
        );

        const regularPartTimeFaculty = partTimeFaculty.filter(
            (member) =>
                (facultyUnitsById.get(Number(member.id)) || 0) < 15
        );

        return {
            totalFaculty,

            fullTime:
                fullTimeFaculty.length,

            partTime:
                regularPartTimeFaculty.length,

            partTimeFullLoad:
                partTimeFullLoadFaculty.length
        };
    }, [faculty, facultyUnitsById]);

    /*
     * ------------------------------------------------------------
     * ROOM LIST
     * ------------------------------------------------------------
     */

    const roomStatusItems = useMemo(() => {
        const statusOrder = {
            IN_USE: 1,
            READY: 2,
            RESERVED: 3,
            MAINTENANCE: 4
        };

        return [...rooms].sort((a, b) => {
            const statusA =
                statusOrder[a.status] || 99;

            const statusB =
                statusOrder[b.status] || 99;

            if (statusA !== statusB) {
                return statusA - statusB;
            }

            return (a.name || "").localeCompare(
                b.name || ""
            );
        });
    }, [rooms]);

    /*
     * ------------------------------------------------------------
     * ALERTS / CONFLICT DETECTION
     * ------------------------------------------------------------
     */

    const alerts = useMemo(() => {
        const result = [];
        const alertKeys = new Set();

        const addAlert = (
            type,
            title,
            description,
            detail,
            key
        ) => {
            if (alertKeys.has(key)) {
                return;
            }

            alertKeys.add(key);

            result.push({
                type,
                title,
                description,
                detail
            });
        };

        for (
            let i = 0;
            i < schedules.length;
            i++
        ) {
            for (
                let j = i + 1;
                j < schedules.length;
                j++
            ) {
                const first = schedules[i];
                const second = schedules[j];

                const overlapping =
                    first.day === second.day &&
                    first.startTime <
                    second.endTime &&
                    second.startTime <
                    first.endTime;

                if (!overlapping) {
                    continue;
                }

                const pairKey = [
                    first.id || i,
                    second.id || j
                ].join("-");

                if (
                    first.facultyId &&
                    first.facultyId ===
                    second.facultyId
                ) {
                    addAlert(
                        "urgent",
                        "Faculty schedule overlap",
                        "A faculty member has overlapping schedules.",
                        `${first.day} ${first.startTime}`,
                        `faculty-${pairKey}`
                    );
                }

                if (
                    first.roomId &&
                    first.roomId === second.roomId
                ) {
                    addAlert(
                        "urgent",
                        "Room schedule overlap",
                        "A room has overlapping schedules.",
                        `${first.day} ${first.startTime}`,
                        `room-${pairKey}`
                    );
                }

                if (
                    first.sectionId &&
                    first.sectionId ===
                    second.sectionId
                ) {
                    addAlert(
                        "urgent",
                        "Section schedule overlap",
                        "A section has overlapping schedules.",
                        `${first.day} ${first.startTime}`,
                        `section-${pairKey}`
                    );
                }
            }
        }

        /*
         * Room maintenance warnings.
         */

        rooms
            .filter(
                (room) =>
                    room.status ===
                    "MAINTENANCE"
            )
            .slice(0, 2)
            .forEach((room) => {
                addAlert(
                    "warning",
                    `Room maintenance: ${room.name}`,
                    "This room is currently unavailable.",
                    "Check room availability before scheduling.",
                    `maintenance-${room.id}`
                );
            });

        return result.slice(0, 3);
    }, [schedules, rooms]);

    /*
 * ------------------------------------------------------------
 * AI RECOMMENDATIONS
 * ------------------------------------------------------------
 *
 * These recommendations are generated from deterministic
 * backend analysis. No schedules are modified automatically.
 * ------------------------------------------------------------
 */

    const aiRecommendations = useMemo(() => {
        if (!aiAnalysis) {
            return [];
        }

        const recommendations = [];

        const conflictMessages = {
            FACULTY_OVERLAP: {
                title: "Faculty schedule overlap",
                description: (item) =>
                    `${item.faculty} has overlapping schedules.`,
                detail: (item) =>
                    `${item.day}, ${item.startTime}–${item.endTime}`
            },

            ROOM_OVERLAP: {
                title: "Room schedule overlap",
                description: (item) =>
                    `${item.room} is assigned to overlapping schedules.`,
                detail: (item) =>
                    `${item.day}, ${item.startTime}–${item.endTime}`
            },

            SECTION_OVERLAP: {
                title: "Section schedule overlap",
                description: (item) =>
                    `${item.section} has overlapping classes.`,
                detail: (item) =>
                    `${item.day}, ${item.startTime}–${item.endTime}`
            }
        };

        aiAnalysis.conflicts?.forEach((conflict) => {
            const message = conflictMessages[conflict.type];

            if (!message) {
                return;
            }

            recommendations.push({
                type: "urgent",
                title: message.title,
                description: message.description(conflict),
                detail: message.detail(conflict)
            });
        });

        aiAnalysis.roomWarnings?.forEach((warning) => {
            recommendations.push({
                type: "warning",
                title: "Room maintenance warning",
                description:
                    `${warning.room} is currently under maintenance.`,
                detail:
                    "Keep this room unavailable until its status is updated."
            });
        });

        /*
  * Flag part-time faculty with 15 or more teaching units.
  */

        faculty
            .filter((member) => {
                if (member.classification !== "PART_TIME") {
                    return false;
                }

                return (
                    (facultyUnitsById.get(Number(member.id)) || 0) >= 15
                );
            })
            .forEach((member) => {
                const totalUnits =
                    facultyUnitsById.get(Number(member.id)) || 0;

                recommendations.push({
                    type: "warning",
                    title: "Review faculty workload",
                    description:
                        `${member.name} has ${totalUnits} assigned teaching units.`,
                    detail:
                        "Review teaching hours and availability before making changes."
                });
            });

        if (recommendations.length === 0) {
            recommendations.push({
                type: "success",
                title: "No critical issues detected",
                description:
                    "The analysis found no schedule overlaps or room maintenance warnings.",
                detail:
                    `${aiAnalysis.summary?.totalSchedules ?? 0} schedules analyzed.`
            });
        }

        return recommendations.slice(0, 3);
    }, [aiAnalysis, faculty, facultyUnitsById]);

    const aiIssueCount =
        (aiAnalysis?.summary?.conflictCount ?? 0) +
        (aiAnalysis?.summary?.roomWarningCount ?? 0);

    /*
     * ------------------------------------------------------------
     * CALENDAR
     * ------------------------------------------------------------
     */

    const calendarDays = useMemo(() => {
        const year =
            currentDate.getFullYear();

        const month =
            currentDate.getMonth();

        const firstDay = new Date(
            year,
            month,
            1
        ).getDay();

        const daysInMonth = new Date(
            year,
            month + 1,
            0
        ).getDate();

        const daysInPreviousMonth =
            new Date(
                year,
                month,
                0
            ).getDate();

        const days = [];

        /*
         * Previous month's days.
         */

        for (
            let i = firstDay - 1;
            i >= 0;
            i--
        ) {
            days.push({
                day:
                    daysInPreviousMonth -
                    i,
                outside: true
            });
        }

        /*
         * Current month's days.
         */

        for (
            let day = 1;
            day <= daysInMonth;
            day++
        ) {
            days.push({
                day,
                outside: false
            });
        }

        /*
         * Next month's days.
         */

        let nextMonthDay = 1;

        while (days.length < 42) {
            days.push({
                day: nextMonthDay,
                outside: true
            });

            nextMonthDay++;
        }

        return days;
    }, [currentDate]);

    const monthName =
        currentDate.toLocaleString(
            "en-US",
            {
                month: "long"
            }
        );

    const year =
        currentDate.getFullYear();

    const today = new Date();

    const isToday = (day) => {
        return (
            day === today.getDate() &&
            currentDate.getMonth() ===
            today.getMonth() &&
            currentDate.getFullYear() ===
            today.getFullYear()
        );
    };

    const goToPreviousMonth = () => {
        setCurrentDate(
            new Date(
                currentDate.getFullYear(),
                currentDate.getMonth() - 1,
                1
            )
        );
    };

    const goToNextMonth = () => {
        setCurrentDate(
            new Date(
                currentDate.getFullYear(),
                currentDate.getMonth() + 1,
                1
            )
        );
    };

    /*
     * ------------------------------------------------------------
     * ROOM STATUS HELPERS
     * ------------------------------------------------------------
     */

    const getRoomStatusLabel = (status) => {
        switch (status) {
            case "IN_USE":
                return "Occupied";

            case "READY":
                return "Available";

            case "RESERVED":
                return "Reserved";

            case "MAINTENANCE":
                return "Maintenance";

            default:
                return status || "Unknown";
        }
    };

    const getRoomStatusClass = (status) => {
        switch (status) {
            case "IN_USE":
                return "occupied";

            case "READY":
                return "available";

            case "RESERVED":
                return "reserved";

            case "MAINTENANCE":
                return "maintenance";

            default:
                return "";
        }
    };

    return (
        <div className="dashboard-page">

            {/* =====================================================
                HEADER
            ====================================================== */}

            <section className="dashboard-header">
                <div>
                    <h1>
                        Welcome back, Admin!{" "}
                        <span>👋</span>
                    </h1>

                    <p>
                        Here’s what’s happening with
                        your scheduling system today.
                    </p>
                </div>

                <button
                    type="button"
                    className="dashboard-refresh"
                    onClick={loadDashboard}
                    disabled={loading}
                    aria-label="Refresh dashboard"
                    title="Refresh dashboard"
                >
                    <Bell size={17} />
                </button>
            </section>

            {error && (
                <div className="dashboard-error">
                    <span>{error}</span>

                    <button
                        type="button"
                        onClick={loadDashboard}
                    >
                        Retry
                    </button>
                </div>
            )}

            {/* =====================================================
                DASHBOARD GRID
            ====================================================== */}

            <div className="dashboard-grid">

                {/* =================================================
                    LEFT / MAIN COLUMN
                ================================================== */}

                <div className="dashboard-main">

                    {/* =============================================
                        ALERTS
                    ============================================== */}

                    <section className="dashboard-card alerts-card">

                        <div className="card-header">
                            <h2>
                                Alerts &amp; Conflicts
                            </h2>

                            <span className="urgent-badge">
                                {alerts.length} URGENT
                            </span>
                        </div>

                        {loading ? (
                            <div className="dashboard-empty">
                                Loading alerts...
                            </div>
                        ) : alerts.length === 0 ? (
                            <div className="dashboard-success">
                                <CheckCircle2
                                    size={19}
                                />

                                <span>
                                    No scheduling
                                    conflicts detected.
                                </span>
                            </div>
                        ) : (
                            <div className="alert-list">
                                {alerts.map(
                                    (
                                        alert,
                                        index
                                    ) => (
                                        <div
                                            className={`alert-item ${alert.type}`}
                                            key={`${alert.title}-${index}`}
                                        >
                                            <div className="alert-content">
                                                <strong>
                                                    {
                                                        alert.title
                                                    }
                                                </strong>

                                                <span>
                                                    {
                                                        alert.description
                                                    }
                                                </span>

                                                <small>
                                                    {
                                                        alert.detail
                                                    }
                                                </small>
                                            </div>
                                        </div>
                                    )
                                )}
                            </div>
                        )}
                    </section>

                    {/* =============================================
                        ROOM + FACULTY
                    ============================================== */}

                    <div className="dashboard-two-column">

                        {/* =========================================
                            ROOM STATUS
                        ========================================== */}

                        <section className="dashboard-card room-card">

                            <div className="card-header room-card-header">
                                <div>
                                    <h2>
                                        Room Status
                                    </h2>

                                    <span className="room-total">
                                        {rooms.length} campus{" "}
                                        {rooms.length ===
                                            1
                                            ? "room"
                                            : "rooms"}
                                    </span>
                                </div>
                            </div>

                            {loading ? (
                                <div className="dashboard-empty">
                                    Loading rooms...
                                </div>
                            ) : roomStatusItems.length === 0 ? (
                                <div className="dashboard-empty">
                                    No rooms available.
                                </div>
                            ) : (
                                <div className="room-list">
                                    {roomStatusItems.map(
                                        (room) => (
                                            <div
                                                className="room-item"
                                                key={
                                                    room.id
                                                }
                                            >
                                                <div className="room-icon">
                                                    <DoorOpen
                                                        size={
                                                            17
                                                        }
                                                    />
                                                </div>

                                                <div className="room-details">
                                                    <strong>
                                                        {room.name || "Unnamed Room"}
                                                    </strong>
                                                </div>

                                                <div
                                                    className={`room-status ${getRoomStatusClass(
                                                        room.status
                                                    )}`}
                                                >
                                                    <span></span>

                                                    {getRoomStatusLabel(
                                                        room.status
                                                    )}
                                                </div>
                                            </div>
                                        )
                                    )}
                                </div>
                            )}

                            <button
                                type="button"
                                className="card-link"
                                onClick={() =>
                                    navigate(
                                        "/admin/rooms"
                                    )
                                }
                            >
                                View All Campus Rooms

                                <ArrowRight
                                    size={15}
                                />
                            </button>
                        </section>

                        {/* =========================================
                            TOTAL FACULTY
                        ========================================== */}

                        <section className="dashboard-card workload-card">

                            <div className="card-header">
                                <h2>Total Faculty &amp; Program Heads</h2>
                            </div>

                            <div className="workload-chart">

                                <div
                                    className="workload-ring"
                                    style={{
                                        "--full-time":
                                            facultyWorkload.totalFaculty > 0
                                                ? (facultyWorkload.fullTime /
                                                    facultyWorkload.totalFaculty) * 100
                                                : 0,

                                        "--part-time":
                                            facultyWorkload.totalFaculty > 0
                                                ? (facultyWorkload.partTime /
                                                    facultyWorkload.totalFaculty) * 100
                                                : 0,

                                        "--part-time-full-load":
                                            facultyWorkload.totalFaculty > 0
                                                ? (facultyWorkload.partTimeFullLoad /
                                                    facultyWorkload.totalFaculty) * 100
                                                : 0
                                    }}
                                >
                                    <div className="workload-center">
                                        <strong>
                                            {facultyWorkload.totalFaculty}
                                        </strong>

                                        <span>Total Personnel</span>
                                    </div>
                                </div>

                            </div>

                            <div className="workload-legend">

                                <div>
                                    <span className="legend-dot full-time"></span>

                                    <span>
                                        Full-time
                                    </span>

                                    <strong>
                                        {facultyWorkload.fullTime}
                                    </strong>
                                </div>

                                <div>
                                    <span className="legend-dot part-time"></span>

                                    <span>
                                        Part-time
                                    </span>

                                    <strong>
                                        {facultyWorkload.partTime}
                                    </strong>
                                </div>

                                <div>
                                    <span className="legend-dot part-load"></span>

                                    <span>
                                        Part Time Full Load
                                    </span>

                                    <strong>
                                        {facultyWorkload.partTimeFullLoad}
                                    </strong>
                                </div>

                            </div>

                        </section>
                    </div>

                    {/* =============================================
                        SECTION MANAGEMENT
                    ============================================== */}

                    <section className="section-management-card">

                        <div className="section-management-content">

                            <span className="dashboard-accent-title">
                                Section Management
                            </span>

                            <p>
                                Efficient section
                                scheduling and
                                organization for
                                academic planning.
                            </p>

                            <div className="section-metrics">

                                <div>
                                    <span>
                                        ACTIVE SECTIONS
                                    </span>

                                    <strong>
                                        {
                                            activeSections.length
                                        }
                                    </strong>
                                </div>

                                <div>
                                    <span>
                                        MANAGED
                                    </span>

                                    <strong>
                                        {
                                            activeSections.length
                                        }
                                    </strong>
                                </div>

                            </div>
                        </div>

                        <div className="section-chart">
                            <div
                                style={{
                                    height: "25%"
                                }}
                            />

                            <div
                                style={{
                                    height: "40%"
                                }}
                            />

                            <div
                                style={{
                                    height: "55%"
                                }}
                            />

                            <div
                                style={{
                                    height: "75%"
                                }}
                            />

                            <div
                                style={{
                                    height: "92%"
                                }}
                            />
                        </div>
                    </section>

                    {/* =============================================
                        CAMPUS OPERATIONS
                    ============================================== */}

                    <section className="campus-operations-card">

                        <div className="campus-operations-overlay"></div>

                        <div className="campus-operations-content">
                            <h2>
                                Campus
                                <br />
                                Operations
                            </h2>

                            <p>
                                Monitoring academic logistics from
                                <strong>
                                    {" "}
                                    07:00 AM to 09:00 PM
                                </strong>
                                ,
                                Monday to Saturday. Fully optimized
                                for Lec/Lab scheduling efficiency.
                            </p>
                        </div>

                    </section>
                </div>

                {/* =================================================
                    RIGHT COLUMN
                ================================================== */}

                <aside className="dashboard-side">

                    {/* =============================================
                        CALENDAR
                    ============================================== */}

                    <section className="dashboard-card calendar-card">

                        <div className="calendar-header">

                            <div className="calendar-title">
                                <span>
                                    CALENDAR
                                </span>

                                <strong>
                                    {monthName} {year}
                                </strong>
                            </div>

                            <div className="calendar-navigation">

                                <button
                                    type="button"
                                    onClick={
                                        goToPreviousMonth
                                    }
                                    aria-label="Previous month"
                                >
                                    ‹
                                </button>

                                <button
                                    type="button"
                                    onClick={
                                        goToNextMonth
                                    }
                                    aria-label="Next month"
                                >
                                    ›
                                </button>

                            </div>
                        </div>

                        <div className="calendar-weekdays">
                            {[
                                "S",
                                "M",
                                "T",
                                "W",
                                "T",
                                "F",
                                "S"
                            ].map(
                                (
                                    day,
                                    index
                                ) => (
                                    <span
                                        key={
                                            index
                                        }
                                    >
                                        {day}
                                    </span>
                                )
                            )}
                        </div>

                        <div className="calendar-grid">
                            {calendarDays.map(
                                (
                                    item,
                                    index
                                ) => (
                                    <span
                                        key={
                                            index
                                        }
                                        className={[
                                            item.outside
                                                ? "outside"
                                                : "",
                                            isToday(
                                                item.day
                                            ) &&
                                                !item.outside
                                                ? "today"
                                                : ""
                                        ]
                                            .filter(
                                                Boolean
                                            )
                                            .join(
                                                " "
                                            )}
                                    >
                                        {
                                            item.day
                                        }
                                    </span>
                                )
                            )}
                        </div>
                    </section>

                    {/* =============================================
    AI INSIGHTS
============================================== */}

                    <section className="ai-card">

                        <div className="ai-header">
                            <div className="ai-icon">
                                <CircleAlert size={21} />
                            </div>

                            <div>
                                <h2>AI Insights</h2>
                                <span> SCHEDULING ANALYSIS </span>
                            </div>
                        </div>

                        <div className="ai-section-title">
                            CRITICAL INSIGHTS
                        </div>

                        <div className="ai-insight">
                            <CircleAlert size={19} />

                            <p>
                                <strong>
                                    {aiAnalysis === null
                                        ? loading
                                            ? "Analyzing schedules..."
                                            : "Analysis unavailable"
                                        : `${aiIssueCount} scheduling ${aiIssueCount === 1 ? "issue" : "issues"}`}
                                </strong>{" "}

                                {aiAnalysis === null
                                    ? aiAnalysisError || "Waiting for analysis results."
                                    : "detected in the active academic periods."}
                            </p>

                            <div className="ai-actions">
                                <button
                                    type="button"
                                    disabled
                                    title="Automatic schedule changes are not enabled."
                                >
                                    Apply All
                                </button>

                                <button
                                    type="button"
                                    onClick={() => navigate("/admin/schedule")}
                                >
                                    Review
                                </button>
                            </div>
                        </div>

                        <div className="ai-recommendation-list">
                            {aiAnalysis === null ? (
                                <p className="dashboard-empty">
                                    {aiAnalysisError || "Loading scheduling analysis..."}
                                </p>
                            ) : (
                                aiRecommendations.map((item, index) => (
                                    <div
                                        className={`ai-recommendation ${item.type}`}
                                        key={`${item.title}-${index}`}
                                    >
                                        <strong>{item.title}</strong>
                                        <span>{item.description}</span>
                                        <small>{item.detail}</small>
                                    </div>
                                ))
                            )}
                        </div>

                    </section>

                    {/* =============================================
                        AI RECOMMENDER
                    ============================================== */}

                </aside>
            </div>
        </div>
    );
}

export default Dashboard;