import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import {
    LayoutDashboard,
    BookOpen,
    GraduationCap,
    DoorOpen,
    FileText,
    BookMarked,
    CalendarDays,
    BarChart3,
    Archive,
    Settings,
    ClipboardList,
    LogOut,
    MessageCircle
} from "lucide-react";
import { logout } from "../../services/authService";
import { getSettings } from "../../services/settingsService";
import AIChatModal from "../../components/layout/dashboard/AIChatModal";
import "../../styles/admin/AdminLayout.css";
import schedulogicLogo from "../../assets/schedulogic_logo.png";
import {
    getNotifications,
    acknowledgeNotification
} from "../../services/notificationService";


const menuItems = [
    {
        label: "Dashboard",
        path: "/admin/dashboard",
        icon: LayoutDashboard
    },
    {
        label: "Curriculum",
        path: "/admin/curriculum",
        icon: BookOpen
    },
    {
        label: "Faculty Hub",
        path: "/admin/faculty",
        icon: GraduationCap
    },
    {
        label: "Room Management",
        path: "/admin/rooms",
        icon: DoorOpen
    },
    {
        label: "Subjects",
        path: "/admin/subjects",
        icon: BookMarked
    },
    {
        label: "Programs",
        path: "/admin/programs",
        icon: FileText
    },
    {
        label: "Master Schedule",
        path: "/admin/schedule",
        icon: CalendarDays
    },
    {
        label: "Reports",
        path: "/admin/reports",
        icon: BarChart3
    },
    {
        label: "Archives",
        path: "/admin/archives",
        icon: Archive
    },
    {
        label: "Settings",
        path: "/admin/settings",
        icon: Settings
    },
    {
        label: "Audit Logs",
        path: "/admin/audit-logs",
        icon: ClipboardList
    }
];


function AdminLayout() {
    const navigate = useNavigate();

    const [showNotifications, setShowNotifications] = useState(false);

    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [notificationLoading, setNotificationLoading] = useState(false);
    const [notificationError, setNotificationError] = useState("");
    const [acknowledgingId, setAcknowledgingId] = useState(null);

    const [showHelp, setShowHelp] = useState(false);

    const [isAiModalOpen, setIsAiModalOpen] = useState(false);

    const [institutionName, setInstitutionName] = useState(
        "STI College Balagtas"
    );
    const [systemLogo, setSystemLogo] = useState("");


    useEffect(() => {
        const loadSettings = async () => {
            try {
                const response = await getSettings();
                const savedSettings = response?.settings ?? response;

                if (savedSettings?.institutionName) {
                    setInstitutionName(savedSettings.institutionName);
                }

                setSystemLogo(savedSettings?.systemLogo || "");
            } catch (error) {
                console.error("Failed to load system settings:", error);
            }
        };

        const handleInstitutionNameUpdated = (event) => {
            const updatedName = event.detail?.institutionName;

            if (updatedName) {
                setInstitutionName(updatedName);
            }
        };

        const handleSystemLogoUpdated = (event) => {
            setSystemLogo(event.detail?.systemLogo || "");
        };

        loadSettings();

        window.addEventListener(
            "institutionNameUpdated",
            handleInstitutionNameUpdated
        );

        window.addEventListener(
            "systemLogoUpdated",
            handleSystemLogoUpdated
        );

        return () => {
            window.removeEventListener(
                "institutionNameUpdated",
                handleInstitutionNameUpdated
            );

            window.removeEventListener(
                "systemLogoUpdated",
                handleSystemLogoUpdated
            );
        };
    }, []);

    // ========================================================
    // AUTO-REFRESH ADMIN NOTIFICATIONS
    // ========================================================

    useEffect(() => {
        let isMounted = true;
        let isFetching = false;
        let hasLoadedOnce = false;

        const loadNotifications = async () => {
            if (isFetching) return;

            isFetching = true;

            try {
                if (!hasLoadedOnce) {
                    setNotificationLoading(true);
                }

                const response = await getNotifications();

                if (!isMounted) return;

                setNotifications(response.notifications || []);
                setUnreadCount(response.unreadCount || 0);
                setNotificationError("");

            } catch (error) {
                console.error("Failed to load notifications:", error);

                if (isMounted && !hasLoadedOnce) {
                    setNotificationError(
                        "Failed to load notifications."
                    );
                }

            } finally {
                isFetching = false;
                hasLoadedOnce = true;

                if (isMounted) {
                    setNotificationLoading(false);
                }
            }
        };

        // Load immediately when AdminLayout mounts.
        loadNotifications();

        // Refresh every 10 seconds.
        const intervalId = setInterval(
            loadNotifications,
            10000
        );

        return () => {
            isMounted = false;
            clearInterval(intervalId);
        };

    }, []);


    // ========================================================
    // ACKNOWLEDGE NOTIFICATION
    // ========================================================

    const handleAcknowledgeNotification = async (notificationId) => {
        try {
            setAcknowledgingId(notificationId);

            await acknowledgeNotification(notificationId);

            setNotifications((current) =>
                current.map((notification) =>
                    notification.id === notificationId
                        ? {
                            ...notification,
                            isAcknowledged: true,
                            acknowledgedAt: new Date().toISOString()
                        }
                        : notification
                )
            );

            setUnreadCount((current) =>
                Math.max(0, current - 1)
            );

        } catch (error) {
            console.error("Failed to acknowledge notification:", error);

            setNotificationError(
                error.message || "Failed to acknowledge notification."
            );

        } finally {
            setAcknowledgingId(null);
        }
    };


    // ========================================================
    // LOGOUT
    // ========================================================

    const handleLogout = () => {
        logout();

        navigate("/login", {
            replace: true
        });
    };


    return (
        <div className="admin-layout">

            {/* =================================================
                TOPBAR
            ================================================= */}

            <header className="topbar">

                <div className="brand">
                    ScheduLogic
                </div>


                <div className="topbar-right">


                    <div className="notification-wrapper">

                        <button
                            type="button"
                            className="icon-button notification-button"
                            aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ""}`}
                            aria-expanded={showNotifications}
                            onClick={() =>
                                setShowNotifications((current) => !current)
                            }
                        >
                            🔔

                            {unreadCount > 0 && (
                                <span className="notification-badge">
                                    {unreadCount > 99 ? "99+" : unreadCount}
                                </span>
                            )}
                        </button>

                        {showNotifications && (
                            <div className="notification-dropdown">

                                <div className="notification-header">
                                    <strong>Notifications</strong>

                                    <span>
                                        {unreadCount} unread
                                    </span>
                                </div>

                                {notificationLoading ? (

                                    <div className="notification-empty">
                                        Loading notifications...
                                    </div>

                                ) : notificationError ? (

                                    <div className="notification-empty notification-error">
                                        {notificationError}
                                    </div>

                                ) : notifications.length === 0 ? (

                                    <div className="notification-empty">
                                        <span>No notifications yet</span>
                                    </div>

                                ) : (

                                    <div className="notification-list">

                                        {notifications.map((notification) => (

                                            <div
                                                key={notification.id}
                                                className={`notification-item ${notification.isAcknowledged
                                                    ? "acknowledged"
                                                    : "unacknowledged"
                                                    }`}
                                            >

                                                <div className="notification-item-header">

                                                    <strong>
                                                        {notification.title}
                                                    </strong>

                                                    <span
                                                        className={`notification-status ${notification.isAcknowledged
                                                            ? "acknowledged"
                                                            : "pending"
                                                            }`}
                                                    >
                                                        {notification.isAcknowledged
                                                            ? "Acknowledged"
                                                            : "Pending"}
                                                    </span>

                                                </div>

                                                <p>
                                                    {notification.message}
                                                </p>

                                                <div className="notification-item-footer">

                                                    <span>
                                                        {new Date(
                                                            notification.createdAt
                                                        ).toLocaleString()}
                                                    </span>

                                                    {!notification.isAcknowledged && (

                                                        <button
                                                            type="button"
                                                            className="notification-acknowledge"
                                                            disabled={
                                                                acknowledgingId === notification.id
                                                            }
                                                            onClick={() =>
                                                                handleAcknowledgeNotification(
                                                                    notification.id
                                                                )
                                                            }
                                                        >
                                                            {acknowledgingId === notification.id
                                                                ? "Acknowledging..."
                                                                : "Acknowledge"}
                                                        </button>

                                                    )}

                                                </div>

                                            </div>

                                        ))}

                                    </div>

                                )}

                            </div>
                        )}

                    </div>


                    <div className="help-wrapper">

                        <button
                            type="button"
                            className="icon-button"
                            aria-label="Help and support"
                            aria-expanded={showHelp}
                            onClick={() =>
                                setShowHelp((current) => !current)
                            }
                        >
                            ?
                        </button>

                        {showHelp && (
                            <div className="help-dropdown">

                                <div className="help-header">
                                    <strong>Help & Support</strong>
                                    <span>Quick guides for ScheduLogic</span>
                                </div>

                                <div className="help-content">

                                    <div className="help-item">
                                        <strong>Master Schedule</strong>
                                        <p>
                                            View schedules, filter by program or section,
                                            add schedules, and print timetables.
                                        </p>
                                    </div>

                                    <div className="help-item">
                                        <strong>Generate Schedule</strong>
                                        <p>
                                            Use the schedule generator to create proposed
                                            schedules, then review them before confirming.
                                        </p>
                                    </div>

                                    <div className="help-item">
                                        <strong>Faculty Hub</strong>
                                        <p>
                                            Manage faculty records, classifications,
                                            and availability.
                                        </p>
                                    </div>

                                    <div className="help-item">
                                        <strong>Room Management</strong>
                                        <p>
                                            Review room information and availability.
                                            Rooms under maintenance cannot be scheduled.
                                        </p>
                                    </div>

                                    <div className="help-item">
                                        <strong>Reports</strong>
                                        <p>
                                            Review and export available scheduling reports.
                                        </p>
                                    </div>

                                </div>

                            </div>
                        )}

                    </div>


                    <button
                        type="button"
                        className="user-profile"
                        onClick={() => navigate("/admin/settings")}
                        aria-label="Open administrator settings"
                    >
                        <div className="avatar">
                            R
                        </div>

                        <div className="admin-profile-info">
                            <strong>
                                Regina Mape
                            </strong>

                            <span>
                                ADMINISTRATOR
                            </span>
                        </div>
                    </button>

                </div>

            </header>


            {/* =================================================
                SIDEBAR
            ================================================= */}

            <aside className="sidebar">

                <button
                    type="button"
                    className="school-info"
                    onClick={() => navigate("/admin/dashboard")}
                    aria-label="Go to Admin Dashboard"
                >
                    <div className="school-logo schedulogic-sidebar-logo">
                        <img
                            src={schedulogicLogo}
                            alt="ScheduLogic logo"
                        />
                    </div>

                    <div>
                        <strong>
                            {institutionName}
                        </strong>

                        <span>
                            Academic Portal
                        </span>
                    </div>
                </button>


                {/* =================================================
                    NAVIGATION
                ================================================= */}

                <nav className="sidebar-nav">

                    {menuItems.map((item) => {

                        const Icon = item.icon;

                        return (
                            <NavLink
                                key={item.path}
                                to={item.path}
                                className={({ isActive }) =>
                                    isActive
                                        ? "nav-item active"
                                        : "nav-item"
                                }
                            >
                                <Icon size={19} />

                                <span>
                                    {item.label}
                                </span>

                            </NavLink>
                        );

                    })}

                </nav>


                {/* =================================================
                    LOGOUT
                ================================================= */}

                <div className="sidebar-bottom">

                    <button
                        type="button"
                        className="logout-button"
                        onClick={handleLogout}
                    >
                        <LogOut size={19} />

                        <span>
                            Logout
                        </span>
                    </button>

                </div>

            </aside>


            {/* =================================================
                MAIN CONTENT
            ================================================= */}

            <main className="main-content">
                <Outlet />
            </main>

            {/* GLOBAL AI ASSISTANT */}

            <button
                type="button"
                className="global-ai-floating-button"
                onClick={() => setIsAiModalOpen(true)}
                aria-label="Open ScheduLogic AI"
                title="ScheduLogic AI"
            >
                <MessageCircle size={24} />
            </button>

            <AIChatModal
                isOpen={isAiModalOpen}
                onClose={() => setIsAiModalOpen(false)}
            />

        </div>
    );
}


export default AdminLayout;