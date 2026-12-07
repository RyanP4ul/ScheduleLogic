import {
    useEffect,
    useMemo,
    useState
} from "react";

import {
    ArrowRight,
    Bell,
    CheckCircle2,
    CircleAlert,
    DoorOpen,
    Lightbulb
} from "lucide-react";


import { useNavigate } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";


import api from "../../services/api";

import {
    getCurrentUser
} from "../../services/authService";

import "../../styles/programHead/dashboard.css";

function Dashboard() {
    const [loading, setLoading] = useState(true);

    const [currentUser, setCurrentUser] = useState(null);

    const [schedules, setSchedules] = useState([]);
    const [rooms, setRooms] = useState([]);
    const [users, setUsers] = useState([]);
    const [sections, setSections] = useState([]);


    const navigate = useNavigate();

    const [aiAnalysis, setAiAnalysis] = useState(null);
    const [aiAnalysisError, setAiAnalysisError] = useState("");

    const [aiQuestion, setAiQuestion] = useState("");
    const [aiChatLoading, setAiChatLoading] = useState(false);
    const [aiChatError, setAiChatError] = useState("");
    const [aiChatMessages, setAiChatMessages] = useState([]);

    const [showAiDetails, setShowAiDetails] = useState(false);


    const [currentDate, setCurrentDate] = useState(
        new Date()
    );

    useEffect(() => {
        const loadDashboard = async () => {
            try {
                setLoading(true);

                const user = await getCurrentUser();

                setCurrentUser(user);

                const [
                    schedulesResponse,
                    roomsResponse,
                    sectionsResponse
                ] = await Promise.all([
                    api("/schedules"),
                    api("/rooms"),
                    api("/sections")
                ]);

                const schedulesData =
                    Array.isArray(schedulesResponse)
                        ? schedulesResponse
                        : schedulesResponse.data ||
                        schedulesResponse.schedules ||
                        [];

                const roomsData =
                    Array.isArray(roomsResponse)
                        ? roomsResponse
                        : roomsResponse.data ||
                        roomsResponse.rooms ||
                        [];

                const sectionsData =
                    Array.isArray(sectionsResponse)
                        ? sectionsResponse
                        : sectionsResponse.data ||
                        sectionsResponse.sections ||
                        [];

                setSchedules(schedulesData);
                setRooms(roomsData);
                setSections(sectionsData);


                try {
                    setAiAnalysisError("");

                    const analysisResponse = await api(
                        "/ai/dashboard-analysis"
                    );

                    setAiAnalysis(analysisResponse);
                } catch (analysisErr) {
                    console.error(
                        "Failed to load Program Head AI analysis:",
                        analysisErr
                    );

                    setAiAnalysis(null);
                    setAiAnalysisError(
                        "Unable to load scheduling analysis."
                    );
                }


            } catch (error) {
                console.error(
                    "Failed to load Program Head dashboard:",
                    error
                );
            } finally {
                setLoading(false);
            }
        };

        loadDashboard();
    }, []);

    /*
     * =========================================
     * PROGRAM-SPECIFIC DATA
     * =========================================
     */

    const programSections = useMemo(() => {
        if (!currentUser?.programId) {
            return [];
        }

        return sections.filter(
            (section) =>
                Number(section.programId) === Number(currentUser.programId) &&
                (!section.status ||
                    section.status === "ACTIVE")
        );
    }, [
        sections,
        currentUser
    ]);

    const programSectionIds = useMemo(() => {
        return new Set(
            programSections.map(
                (section) => Number(section.id)
            )
        );
    }, [programSections]);

    const programSchedules = useMemo(() => {
        return schedules.filter((schedule) => {
            const primarySectionMatches = programSectionIds.has(
                Number(schedule.sectionId)
            );

            const mergedSectionMatches = schedule.mergedSections?.some(
                (merged) =>
                    programSectionIds.has(
                        Number(merged.sectionId ?? merged.section?.id)
                    )
            );

            return primarySectionMatches || mergedSectionMatches;
        });
    }, [schedules, programSectionIds]);



    /*
    * Faculty assigned to the Program Head's program
    * or teaching sections within that program.
    * Includes cross-department faculty.
    */
    const programFaculty = useMemo(() => {
        return users.filter(
            (user) =>
                user.role === "FACULTY"
        );
    }, [users]);

    const assignedProgramFaculty = useMemo(() => {
        return programFaculty.filter(
            (user) =>
                Number(user.programId) === Number(currentUser?.programId)
        );
    }, [programFaculty, currentUser?.programId]);

    /*
    * Load faculty assigned to the program or teaching
    * its sections, including cross-department faculty.
    */
    useEffect(() => {
        const loadFaculty = async () => {
            try {
                const response =
                    await api(
                        "/users/faculty/department"
                    );

                const data =
                    Array.isArray(response)
                        ? response
                        : response.data ||
                        response.users ||
                        [];

                setUsers(data);

            } catch (error) {
                console.warn(
                    "Faculty data could not be loaded:",
                    error
                );

                setUsers([]);
            }
        };

        loadFaculty();
    }, []);

    /*
     * =========================================
     * ROOM STATUS
     * =========================================
     */

    const roomStats = useMemo(() => {
        return {
            occupied: rooms.filter(
                (room) =>
                    room.status === "IN_USE"
            ).length,

            available: rooms.filter(
                (room) =>
                    room.status === "READY"
            ).length,

            reserved: rooms.filter(
                (room) =>
                    room.status === "RESERVED"
            ).length,

            maintenance: rooms.filter(
                (room) =>
                    room.status === "MAINTENANCE"
            ).length
        };
    }, [rooms]);

    /*
     * Show every room returned by the backend.
     *
     * Previously this used rooms.find(), which only
     * returned one room for each status.
     */
    const roomStatusItems = useMemo(() => {
        return rooms;
    }, [rooms]);

    /*
     * =========================================
     * FACULTY WORKLOAD
     * =========================================
     */

    const facultyWorkload = useMemo(() => {
        const totalFaculty = assignedProgramFaculty.length;

        const fullTimeFaculty = assignedProgramFaculty.filter(
            (member) => member.classification === "FULL_TIME"
        );

        const partTimeFaculty = assignedProgramFaculty.filter(
            (member) => member.classification === "PART_TIME"
        );

        const partTimeFullLoadFaculty = partTimeFaculty.filter(
            (member) => Number(member.assignedLoad || 0) >= 15
        );

        const regularPartTimeFaculty = partTimeFaculty.filter(
            (member) => Number(member.assignedLoad || 0) < 15
        );

        return {
            totalFaculty,
            fullTime: fullTimeFaculty.length,
            partTime: regularPartTimeFaculty.length,
            partTimeFullLoad: partTimeFullLoadFaculty.length
        };
    }, [assignedProgramFaculty]);

    /*
     * =========================================
     * ALERTS
     * =========================================
     */

    const alerts = useMemo(() => {
        const result = [];

        /*
         * Detect conflicts within the
         * Program Head's program.
         */

        const getScheduleSectionIds = (schedule) => {
            return new Set(
                [
                    Number(schedule.sectionId),
                    ...(schedule.mergedSections || []).map(
                        (merged) =>
                            Number(merged.sectionId ?? merged.section?.id)
                    )
                ].filter(Number.isFinite)
            );
        };

        for (
            let i = 0;
            i < programSchedules.length;
            i++
        ) {
            for (
                let j = i + 1;
                j < programSchedules.length;
                j++
            ) {
                const first =
                    programSchedules[i];

                const second =
                    programSchedules[j];

                const firstSectionIds = getScheduleSectionIds(first);
                const secondSectionIds = getScheduleSectionIds(second);

                const sharesSection = [...firstSectionIds].some(
                    (id) => secondSectionIds.has(id)
                );

                /*
                 * Faculty overlap
                 */
                if (
                    first.facultyId ===
                    second.facultyId &&
                    first.day ===
                    second.day &&
                    first.startTime <
                    second.endTime &&
                    second.startTime <
                    first.endTime
                ) {
                    result.push({
                        type: "urgent",
                        title:
                            "Faculty schedule overlap",
                        description:
                            "A faculty member has overlapping schedules.",
                        detail:
                            `${first.day} ${first.startTime}`
                    });
                }

                /*
                 * Section overlap
                 */
                if (
                    sharesSection &&
                    first.day ===
                    second.day &&
                    first.startTime <
                    second.endTime &&
                    second.startTime <
                    first.endTime
                ) {
                    result.push({
                        type: "urgent",
                        title:
                            "Section schedule overlap",
                        description:
                            "A section has overlapping schedules.",
                        detail:
                            `${first.day} ${first.startTime}`
                    });
                }

                /*
                 * Room overlap
                 */
                if (
                    first.roomId ===
                    second.roomId &&
                    first.day ===
                    second.day &&
                    first.startTime <
                    second.endTime &&
                    second.startTime <
                    first.endTime
                ) {
                    result.push({
                        type: "urgent",
                        title:
                            "Room schedule overlap",
                        description:
                            "A room has overlapping schedules.",
                        detail:
                            `${first.day} ${first.startTime}`
                    });
                }
            }
        }

        /*
         * Faculty workload warning.
         */
        programFaculty.forEach((facultyMember) => {
            if (facultyMember.classification !== "PART_TIME") {
                return;
            }

            const totalUnits =
                Number(facultyMember.assignedLoad) || 0;

            if (totalUnits >= 15) {
                result.push({
                    type: "warning",
                    title: `Faculty workload: ${facultyMember.name}`,
                    description:
                        "This part-time faculty member has reached the full-load teaching-unit threshold.",
                    detail: `${totalUnits} teaching units`
                });
            }
        });

        return result.slice(0, 3);
    }, [
        programSchedules,
        programFaculty
    ]);

    /*
     * =========================================
     * CALENDAR
     * =========================================
     */

    const calendarDays = useMemo(() => {
        const year =
            currentDate.getFullYear();

        const month =
            currentDate.getMonth();

        const firstDay =
            new Date(
                year,
                month,
                1
            ).getDay();

        const daysInMonth =
            new Date(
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

        while (
            days.length < 42
        ) {
            days.push({
                day:
                    days.length -
                    daysInMonth -
                    firstDay +
                    1,
                outside: true
            });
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
            day ===
            today.getDate() &&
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
     * =========================================
     * HELPERS
     * =========================================
     */

    const getRoomStatusLabel = (
        status
    ) => {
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
                return status;
        }
    };

    const getRoomStatusClass = (
        status
    ) => {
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
            },
            ROOM_OVERLAP: {
                title: "Room schedule overlap",
                description: (item) =>
                    `${item.room} is assigned to overlapping schedules.`,
            },
            SECTION_OVERLAP: {
                title: "Section schedule overlap",
                description: (item) =>
                    `${item.section} has overlapping classes.`,
            },
        };

        aiAnalysis.conflicts?.forEach((conflict) => {
            const item = conflictMessages[conflict.type];

            if (!item) return;

            recommendations.push({
                type: "urgent",
                title: item.title,
                description: item.description(conflict),
                detail:
                    `${conflict.day}, ${conflict.startTime}–${conflict.endTime}`,
            });
        });

        aiAnalysis.roomWarnings?.forEach((warning) => {
            recommendations.push({
                type: "warning",
                title: "Room maintenance warning",
                description:
                    `${warning.room} is currently under maintenance.`,
                detail:
                    "Check room availability before scheduling.",
            });
        });

        programFaculty
            .filter((member) => {
                if (member.classification !== "PART_TIME") {
                    return false;
                }

                return Number(member.assignedLoad || 0) >= 15;
            })
            .forEach((member) => {
                const totalUnits =
                    Number(member.assignedLoad) || 0;

                recommendations.push({
                    type: "warning",
                    title: "Review faculty workload",
                    description:
                        `${member.name} has ${totalUnits} assigned teaching units.`,
                    detail:
                        "Review teaching hours and availability."
                });
            });

        if (recommendations.length === 0) {
            recommendations.push({
                type: "success",
                title: "No critical issues detected",
                description:
                    "No schedule overlaps or room maintenance warnings were found in this analysis.",
                detail:
                    `${aiAnalysis.summary?.totalSchedules ?? 0} schedules analyzed.`,
            });
        }

        return recommendations.slice(0, 3);
    }, [aiAnalysis, programFaculty]);

    const aiIssueCount =
        (aiAnalysis?.summary?.conflictCount ?? 0) +
        (aiAnalysis?.summary?.roomWarningCount ?? 0);



    const handleAIChatSubmit = async (event) => {
        event.preventDefault();

        const message = aiQuestion.trim();

        if (!message || aiChatLoading) return;

        setAiChatError("");
        setAiChatMessages((previous) => [
            ...previous,
            { role: "user", content: message },
        ]);

        setAiQuestion("");
        setAiChatLoading(true);

        try {
            const response = await api("/ai/chat", {
                method: "POST",
                body: JSON.stringify({ message }),
            });

            if (!response?.answer) {
                throw new Error(
                    "The AI assistant returned an empty response."
                );
            }

            setAiChatMessages((previous) => [
                ...previous,
                {
                    role: "assistant",
                    content: response.answer,
                },
            ]);
        } catch (error) {
            console.error("Program Head AI chat error:", error);

            setAiChatError(
                error.message ||
                "Unable to contact the AI assistant. Please try again."
            );
        } finally {
            setAiChatLoading(false);
        }
    };

    return (
        <div className="program-head-dashboard">

            {/* ================================= */}
            {/* HEADER */}
            {/* ================================= */}

            <section className="program-head-dashboard-header">

                <div>

                    <h1>
                        Welcome back, Program Head!{" "}
                        <span>👋</span>
                    </h1>

                    <p>
                        Here’s what’s happening with
                        your program scheduling today.
                    </p>

                </div>

                <button
                    type="button"
                    className="program-head-dashboard-refresh"
                    onClick={() =>
                        window.location.reload()
                    }
                    aria-label="Refresh dashboard"
                >
                    <Bell size={17} />
                </button>

            </section>

            {/* ================================= */}
            {/* MAIN GRID */}
            {/* ================================= */}

            <div className="program-head-dashboard-grid">

                {/* MAIN */}
                <div className="program-head-dashboard-main">

                    {/* Alerts */}

                    <section className="program-head-dashboard-card program-head-alerts-card">

                        <div className="program-head-card-header">

                            <h2>
                                Alerts &amp; Conflicts
                            </h2>

                            <span className="program-head-urgent-badge">
                                {alerts.length} URGENT
                            </span>

                        </div>

                        {loading ? (
                            <div className="program-head-dashboard-empty">
                                Loading alerts...
                            </div>
                        ) : alerts.length === 0 ? (
                            <div className="program-head-dashboard-success">
                                <CheckCircle2 size={19} />

                                <span>
                                    No scheduling conflicts
                                    detected for your program.
                                </span>
                            </div>
                        ) : (
                            <div className="program-head-alert-list">

                                {alerts.map(
                                    (
                                        alert,
                                        index
                                    ) => (
                                        <div
                                            className={`program-head-alert-item ${alert.type}`}
                                            key={index}
                                        >
                                            <div className="program-head-alert-content">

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

                    {/* Room + Workload */}

                    <div className="program-head-dashboard-two-column">

                        {/* Room */}

                        <section className="program-head-dashboard-card program-head-room-card">

                            <div className="program-head-card-header">

                                <h2>
                                    Room Status
                                </h2>

                            </div>

                            {loading ? (
                                <div className="program-head-dashboard-empty">
                                    Loading rooms...
                                </div>
                            ) : roomStatusItems.length === 0 ? (
                                <div className="program-head-dashboard-empty">
                                    No rooms available.
                                </div>
                            ) : (
                                <div className="program-head-room-list">

                                    {roomStatusItems.map(
                                        (room) => (
                                            <div
                                                className="program-head-room-item"
                                                key={room.id}
                                            >

                                                <div className="program-head-room-icon">
                                                    <DoorOpen
                                                        size={17}
                                                    />
                                                </div>

                                                <strong>
                                                    {
                                                        room.name
                                                    }
                                                </strong>

                                                <div
                                                    className={`program-head-room-status ${getRoomStatusClass(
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

                            <div className="program-head-card-link">
                                View Campus Rooms
                                <ArrowRight size={15} />
                            </div>

                        </section>

                        {/* Total */}

                        <section className="program-head-dashboard-card program-head-workload-card">

                            <div className="program-head-card-header">

                                <h2>
                                    Total Faculty
                                </h2>

                            </div>

                            <div className="program-head-workload-chart">

                                <div
                                    className="program-head-workload-ring"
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

                                    <div className="program-head-workload-center">

                                        <strong>
                                            {
                                                facultyWorkload.totalFaculty
                                            }
                                        </strong>

                                        <span>
                                            Total Faculty
                                        </span>

                                    </div>

                                </div>

                            </div>

                            <div className="program-head-workload-legend">

                                <div>
                                    <span className="program-head-legend-dot full-time"></span>
                                    <span>
                                        Full-time
                                    </span>
                                    <strong>
                                        {
                                            facultyWorkload.fullTime
                                        }
                                    </strong>
                                </div>

                                <div>
                                    <span className="program-head-legend-dot part-time"></span>
                                    <span>
                                        Part-time
                                    </span>
                                    <strong>
                                        {
                                            facultyWorkload.partTime
                                        }
                                    </strong>
                                </div>

                                <div>
                                    <span className="program-head-legend-dot part-load"></span>
                                    <span>
                                        Part Time Full Load
                                    </span>
                                    <strong>
                                        {
                                            facultyWorkload.partTimeFullLoad
                                        }
                                    </strong>
                                </div>

                            </div>

                        </section>

                    </div>

                    {/* Section Management */}

                    <section className="program-head-section-management-card">

                        <div className="program-head-section-management-content">

                            <span className="program-head-dashboard-accent-title">
                                Section Management
                            </span>

                            <p>
                                Monitor and organize
                                sections under your
                                assigned academic program.
                            </p>

                            <div className="program-head-section-metrics">

                                <div>
                                    <span>
                                        ACTIVE SECTIONS
                                    </span>

                                    <strong>
                                        {
                                            programSections.length
                                        }
                                    </strong>
                                </div>

                                <div>
                                    <span>
                                        SCHEDULED
                                    </span>

                                    <strong>
                                        {
                                            new Set(
                                                programSchedules.map(
                                                    (
                                                        schedule
                                                    ) =>
                                                        schedule.sectionId
                                                )
                                            ).size
                                        }
                                    </strong>
                                </div>

                            </div>

                        </div>

                        <div className="program-head-section-chart">

                            <div style={{ height: "25%" }}></div>
                            <div style={{ height: "40%" }}></div>
                            <div style={{ height: "55%" }}></div>
                            <div style={{ height: "75%" }}></div>
                            <div style={{ height: "92%" }}></div>

                        </div>

                    </section>

                    {/* Campus Operations */}

                    <section className="program-head-campus-operations-card">

                        <div className="program-head-campus-operations-content">

                            <h2>
                                Campus
                                <br />
                                Operations
                            </h2>

                            <p>
                                Monitor academic logistics
                                from
                                <strong>
                                    {" "}
                                    07:00 AM to 09:00 PM
                                </strong>
                                , Monday to Saturday.
                                Fully optimized for
                                Lec/Lab scheduling
                                efficiency.
                            </p>

                        </div>

                        <div className="program-head-campus-operations-image">
                            <div className="program-head-campus-image-overlay"></div>
                        </div>

                    </section>

                </div>

                {/* ================================= */}
                {/* RIGHT SIDE */}
                {/* ================================= */}

                <aside className="program-head-dashboard-side">

                    {/* Calendar */}

                    <section className="program-head-dashboard-card program-head-calendar-card">

                        <div className="program-head-calendar-header">

                            <strong>
                                {monthName.toUpperCase()}{" "}
                                {year}
                            </strong>

                            <div>

                                <button
                                    type="button"
                                    onClick={
                                        goToPreviousMonth
                                    }
                                >
                                    ‹
                                </button>

                                <button
                                    type="button"
                                    onClick={
                                        goToNextMonth
                                    }
                                >
                                    ›
                                </button>

                            </div>

                        </div>

                        <div className="program-head-calendar-weekdays">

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

                        <div className="program-head-calendar-grid">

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
                                        ].join(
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

                    {/* AI */}



                    <section className="program-head-ai-card">
                        <div className="program-head-ai-header">
                            <div className="program-head-ai-icon">
                                <Lightbulb size={21} />
                            </div>

                            <div>
                                <h2>AI Recommender</h2>
                                <span>YOUR SCHEDULING COMPANION</span>
                            </div>
                        </div>

                        <div className="program-head-ai-section-title">
                            CRITICAL INSIGHTS
                        </div>

                        <div className="program-head-ai-insight">
                            <CircleAlert size={19} />

                            <p>
                                <strong>
                                    {aiAnalysis === null
                                        ? "Analysis unavailable"
                                        : `${aiIssueCount} scheduling ${aiIssueCount === 1 ? "issue" : "issues"
                                        }`}
                                </strong>{" "}

                                {aiAnalysis === null
                                    ? aiAnalysisError || "Loading analysis..."
                                    : "detected in your program."}
                            </p>

                            <div className="program-head-ai-actions">
                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowAiDetails((previous) => !previous)
                                    }
                                >
                                    {showAiDetails ? "Hide" : "Review"}
                                </button>
                            </div>
                        </div>

                        {showAiDetails && (
                            <div className="program-head-ai-recommendations">
                                {aiAnalysis === null ? (
                                    <p>
                                        {aiAnalysisError || "Loading analysis..."}
                                    </p>
                                ) : (
                                    aiRecommendations.map((item, index) => (
                                        <div
                                            className={`program-head-ai-recommendation ${item.type}`}
                                            key={`${item.title}-${index}`}
                                        >
                                            <strong>{item.title}</strong>
                                            <p>{item.description}</p>
                                            <small>{item.detail}</small>
                                        </div>
                                    ))
                                )}

                                {aiAnalysis && (
                                    <button
                                        type="button"
                                        onClick={() => navigate("/program-head/schedule")}
                                    >
                                        Open Schedule
                                        <ArrowRight size={15} />
                                    </button>
                                )}
                            </div>
                        )}

                        <div className="program-head-ai-chat">
                            {aiChatMessages.length > 0 && (
                                <div
                                    className="program-head-ai-chat-messages"
                                    aria-live="polite"
                                >
                                    {aiChatMessages.map((message, index) => (
                                        <div
                                            key={`${message.role}-${index}`}
                                            className={`program-head-ai-chat-message ${message.role}`}
                                        >
                                            <strong>
                                                {message.role === "user"
                                                    ? "You"
                                                    : "ScheduLogic AI"}
                                            </strong>

                                            <div className="program-head-ai-chat-markdown">
                                                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                                    {message.content}
                                                </ReactMarkdown>
                                            </div>
                                        </div>
                                    ))}

                                    {aiChatLoading && (
                                        <p>ScheduLogic AI is thinking...</p>
                                    )}
                                </div>
                            )}

                            {aiChatError && (
                                <p role="alert" className="program-head-ai-chat-error">
                                    {aiChatError}
                                </p>
                            )}

                            <form
                                className="program-head-ai-input"
                                onSubmit={handleAIChatSubmit}
                            >
                                <input
                                    type="text"
                                    value={aiQuestion}
                                    onChange={(event) =>
                                        setAiQuestion(event.target.value)
                                    }
                                    placeholder="Ask AI Recommender..."
                                    aria-label="Ask AI Recommender"
                                    maxLength={2000}
                                    disabled={aiChatLoading}
                                />

                                <button
                                    type="submit"
                                    aria-label="Send message"
                                    disabled={aiChatLoading || !aiQuestion.trim()}
                                >
                                    <ArrowRight size={18} />
                                </button>
                            </form>
                        </div>
                    </section>

                </aside>

            </div>

        </div>
    );
}

export default Dashboard;