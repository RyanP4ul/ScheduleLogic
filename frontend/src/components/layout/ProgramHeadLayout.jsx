import {
    useEffect,
    useState
} from "react";
import {
    Outlet,
    NavLink,
    useNavigate
} from "react-router-dom";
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
    LogOut,
    Bell,
    CircleHelp,
    MessageCircle,
    Sun,
    Moon
} from "lucide-react";
import {
    getCurrentUser,
    logout
} from "../../services/authService";
import { getBrandingSettings } from "../../services/settingsService";
import AIChatModal from "../../components/layout/dashboard/AIChatModal";
import "../../styles/programHead/layout.css";
import schedulogicLogo from "../../assets/schedulogic_logo.png";

const menuItems = [
    {
        label: "Dashboard",
        path: "/program-head/dashboard",
        icon: LayoutDashboard
    },
    {
        label: "Curriculum",
        path: "/program-head/curriculum",
        icon: BookOpen
    },
    {
        label: "Faculty Hub",
        path: "/program-head/faculty",
        icon: GraduationCap
    },
    {
        label: "Room Management",
        path: "/program-head/rooms",
        icon: DoorOpen
    },
    {
        label: "Programs",
        path: "/program-head/programs",
        icon: FileText
    },
    {
        label: "Subjects",
        path: "/program-head/subjects",
        icon: BookMarked
    },
    {
        label: "Master Schedule",
        path: "/program-head/schedule",
        icon: CalendarDays
    },
    {
        label: "Reports",
        path: "/program-head/reports",
        icon: BarChart3
    },
];

function ProgramHeadLayout() {
    const navigate = useNavigate();
    const [theme, setTheme] = useState(() => {
        return localStorage.getItem("schedulogic-theme") || "light";
    });
    const [showNotifications, setShowNotifications] = useState(false);
    const [showHelp, setShowHelp] = useState(false);
    const [isAiModalOpen, setIsAiModalOpen] = useState(false);
    const [currentUser, setCurrentUser] = useState(null);
    const [institutionName, setInstitutionName] = useState(
        "STI College Balagtas"
    );
    const [systemLogo, setSystemLogo] = useState("");

    useEffect(() => {
        document.documentElement.setAttribute("data-theme", theme);
        localStorage.setItem("schedulogic-theme", theme);
    }, [theme]);

    useEffect(() => {
        const loadCurrentUser = async () => {
            try {
                const user = await getCurrentUser();
                setCurrentUser(user);
            } catch (error) {
                console.error("Failed to load current user:", error);
            }
        };

        loadCurrentUser();
    }, []);

    useEffect(() => {
        const loadBranding = async () => {
            try {
                const response = await getBrandingSettings();
                const savedSettings = response?.settings ?? response;

                if (savedSettings?.institutionName) {
                    setInstitutionName(savedSettings.institutionName);
                }

                setSystemLogo(savedSettings?.systemLogo || "");
            } catch (error) {
                console.error(
                    "Failed to load institution branding:",
                    error
                );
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

        loadBranding();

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

    const handleLogout = () => {
        logout();

        navigate("/login", {
            replace: true
        });
    };

    return (
        <div className="program-head-layout">

            {/* ========================= */}
            {/* TOPBAR */}
            {/* ========================= */}

            <header className="program-head-topbar">

                <div className="program-head-brand">
                    ScheduLogic
                </div>

                <div className="program-head-topbar-right">
                    <button
                        type="button"
                        className="program-head-icon-button program-head-theme-button"
                        title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
                        aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
                        aria-pressed={theme === "dark"}
                        onClick={() => {
                            setTheme((current) =>
                                current === "dark" ? "light" : "dark"
                            );
                        }}
                    >
                        {theme === "dark" ? (
                            <Sun size={18} />
                        ) : (
                            <Moon size={18} />
                        )}
                    </button>
                    <div className="program-head-notification-wrapper" style={{ display: "none" }}>

                        <button
                            type="button"
                            className="program-head-icon-button"
                            aria-label="Notifications"
                            aria-expanded={showNotifications}
                            onClick={() =>
                                setShowNotifications((current) => !current)
                            }
                        >
                            <Bell size={18} />
                        </button>

                        {showNotifications && (
                            <div className="program-head-notification-dropdown">

                                <div className="program-head-notification-header">
                                    <strong>Notifications</strong>
                                </div>

                                <div className="program-head-notification-empty">
                                    <span>No new notifications</span>
                                </div>

                            </div>
                        )}

                    </div>

                    <div className="program-head-help-wrapper">

                        <button
                            type="button"
                            className="program-head-icon-button"
                            aria-label="Help and support"
                            aria-expanded={showHelp}
                            onClick={() =>
                                setShowHelp((current) => !current)
                            }
                        >
                            <CircleHelp size={18} />
                        </button>

                        {showHelp && (
                            <div className="program-head-help-dropdown">

                                <div className="program-head-help-header">
                                    <strong>Help & Support</strong>

                                    <span>
                                        Quick guides for Program Heads
                                    </span>
                                </div>

                                <div className="program-head-help-content">

                                    <div className="program-head-help-item">
                                        <strong>Master Schedule</strong>

                                        <p>
                                            View and review schedules for your
                                            assigned program.
                                        </p>
                                    </div>

                                    <div className="program-head-help-item">
                                        <strong>Faculty Hub</strong>

                                        <p>
                                            View faculty assigned to your program
                                            and manage their available information.
                                        </p>
                                    </div>

                                    <div className="program-head-help-item">
                                        <strong>Curriculum</strong>

                                        <p>
                                            Review curriculum and subjects associated
                                            with your program.
                                        </p>
                                    </div>

                                    <div className="program-head-help-item">
                                        <strong>Room Management</strong>

                                        <p>
                                            Review room information and availability
                                            when planning schedules.
                                        </p>
                                    </div>

                                    <div className="program-head-help-item">
                                        <strong>Reports</strong>

                                        <p>
                                            Review available reports related to your
                                            program's academic schedules.
                                        </p>
                                    </div>

                                </div>

                            </div>
                        )}

                    </div>

                    <div className="program-head-user-profile">

                        <div className="program-head-avatar">
                            {currentUser?.name?.charAt(0)?.toUpperCase() || "U"}
                        </div>

                        <div className="program-head-user-info">

                            <strong>
                                {currentUser?.name || "USER"}
                            </strong>

                            <span>
                                PROGRAM HEAD
                            </span>

                        </div>

                    </div>

                </div>

            </header>


            {/* ========================= */}
            {/* BODY */}
            {/* ========================= */}

            <div className="program-head-body">

                {/* ========================= */}
                {/* SIDEBAR */}
                {/* ========================= */}

                <aside className="program-head-sidebar">

                    <button
                        type="button"
                        className="program-head-school"
                        onClick={() => navigate("/program-head/dashboard")}
                        aria-label="Go to Program Head Dashboard"
                    >
                        <div className="program-head-school-logo schedulogic-sidebar-logo">
                            <img
                                src={schedulogicLogo}
                                alt="ScheduLogic logo"
                            />
                        </div>

                        <div className="program-head-school-info">
                            <strong>{institutionName}</strong>
                            <span>Academic Portal</span>
                        </div>
                    </button>

                    <nav className="program-head-sidebar-nav">

                        {menuItems.map((item) => {
                            const Icon = item.icon;

                            return (
                                <NavLink
                                    key={item.path}
                                    to={item.path}
                                    className={({ isActive }) =>
                                        isActive
                                            ? "program-head-nav-item active"
                                            : "program-head-nav-item"
                                    }
                                    title={item.label}
                                >
                                    <Icon size={18} />

                                    <span>
                                        {item.label}
                                    </span>
                                </NavLink>
                            );
                        })}

                    </nav>

                    <div className="program-head-sidebar-bottom">

                        <button
                            type="button"
                            className="program-head-logout"
                            onClick={handleLogout}
                            title="Logout"
                        >
                            <LogOut size={18} />

                            <span>
                                Logout
                            </span>
                        </button>

                    </div>

                </aside>

                {/* ========================= */}
                {/* MAIN CONTENT */}
                {/* ========================= */}

                <main className="program-head-main-content">
                    <Outlet />
                </main>

            </div>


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

export default ProgramHeadLayout;