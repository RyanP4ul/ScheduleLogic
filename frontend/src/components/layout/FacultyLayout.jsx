import { useEffect, useState } from "react";
import {
    LayoutDashboard,
    CalendarDays,
    Bell,
    CircleHelp,
    LogOut,
    Sun,
    Moon
} from "lucide-react";
import {
    NavLink,
    Outlet,
    useNavigate
} from "react-router-dom";
import {
    getCurrentUser,
    logout
} from "../../services/authService";
import { getBrandingSettings } from "../../services/settingsService";
import "../../styles/faculty/layout.css";
import schedulogicLogo from "../../assets/schedulogic_logo.png";

function FacultyLayout() {

    const navigate = useNavigate();


    const [user, setUser] = useState(null);
    const [theme, setTheme] = useState(() => {
        return localStorage.getItem("schedulogic-theme") || "light";
    });
    const [showNotifications, setShowNotifications] = useState(false);
    const [showHelp, setShowHelp] = useState(false);
    const [institutionName, setInstitutionName] = useState(
        "STI College Balagtas"
    );
    const [systemLogo, setSystemLogo] = useState("");

    useEffect(() => {
        document.documentElement.setAttribute("data-theme", theme);
        localStorage.setItem("schedulogic-theme", theme);
    }, [theme]);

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


    // ========================================================
    // LOAD CURRENT USER
    // ========================================================

    useEffect(() => {

        const loadUser = async () => {

            try {

                const currentUser =
                    await getCurrentUser();

                setUser(currentUser);

            } catch (error) {

                console.error(
                    "Failed to load faculty user:",
                    error
                );

            }

        };


        loadUser();

    }, []);


    // ========================================================
    // LOGOUT
    // ========================================================

    const handleLogout = () => {

        logout();

        navigate(
            "/login",
            {
                replace: true
            }
        );

    };


    // ========================================================
    // USER INFORMATION
    // ========================================================

    const facultyName =
        user?.name ||
        "Faculty Member";


    const facultyInitial =
        facultyName
            .charAt(0)
            .toUpperCase();


    return (

        <div className="faculty-layout">


            {/* =================================================
                TOPBAR
            ================================================= */}

            <header className="faculty-topbar">


                <button
                    type="button"
                    className="faculty-brand"
                    onClick={() => navigate("/faculty/dashboard")}
                    aria-label="Go to Faculty Dashboard"
                >
                    ScheduLogic
                </button>


                <div className="faculty-topbar-right">

                    <button
                        type="button"
                        className="faculty-icon-button faculty-theme-button"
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
                            <Sun size={20} />
                        ) : (
                            <Moon size={20} />
                        )}
                    </button>

                    <div className="faculty-dropdown-wrapper" style={{ display: "none" }}>
                        <button
                            type="button"
                            className="faculty-icon-button"
                            title="Notifications"
                            aria-label="Notifications"
                            aria-expanded={showNotifications}
                            onClick={() => {
                                setShowNotifications((current) => !current);
                                setShowHelp(false);
                            }}
                        >
                            <Bell size={20} />
                        </button>

                        {showNotifications && (
                            <div className="faculty-dropdown faculty-notification-dropdown">
                                <div className="faculty-dropdown-header">
                                    <strong>Notifications</strong>
                                </div>

                                <div className="faculty-dropdown-empty">
                                    <Bell size={24} />
                                    <strong>No new notifications</strong>
                                    <span>
                                        Schedule updates and announcements will appear here.
                                    </span>
                                </div>
                            </div>
                        )}
                    </div>


                    <div className="faculty-dropdown-wrapper">
                        <button
                            type="button"
                            className="faculty-icon-button"
                            title="Help and Support"
                            aria-label="Help and Support"
                            aria-expanded={showHelp}
                            onClick={() => {
                                setShowHelp((current) => !current);
                                setShowNotifications(false);
                            }}
                        >
                            <CircleHelp size={20} />
                        </button>

                        {showHelp && (
                            <div className="faculty-dropdown faculty-help-dropdown">
                                <div className="faculty-dropdown-header">
                                    <strong>Help & Support</strong>
                                    <span>Quick guides for faculty</span>
                                </div>

                                <div className="faculty-help-content">
                                    <div className="faculty-help-item">
                                        <strong>Dashboard</strong>
                                        <p>
                                            Review your faculty dashboard for relevant
                                            scheduling information and updates.
                                        </p>
                                    </div>

                                    <div className="faculty-help-item">
                                        <strong>My Schedule</strong>
                                        <p>
                                            View your assigned classes, including
                                            subjects, sections, rooms, days, and times.
                                        </p>
                                    </div>

                                    <div className="faculty-help-item">
                                        <strong>Schedule Concerns</strong>
                                        <p>
                                            Contact your Program Head or administrator
                                            if your schedule appears incorrect.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>


                    <div className="faculty-profile">


                        <div className="faculty-avatar">

                            {facultyInitial}

                        </div>


                        <div className="faculty-profile-info">

                            <span className="faculty-profile-name">

                                {facultyName}

                            </span>


                            <span className="faculty-profile-role">

                                FACULTY MEMBER

                            </span>

                        </div>


                    </div>

                </div>

            </header>


            {/* =================================================
                BODY
            ================================================= */}

            <div className="faculty-body">


                {/* =================================================
                    SIDEBAR
                ================================================= */}

                <aside className="faculty-sidebar">


                    {/* SCHOOL */}

                    <button
                        type="button"
                        className="faculty-school"
                        onClick={() => navigate("/faculty/dashboard")}
                        aria-label="Go to Faculty Dashboard"
                    >


                        <div className="faculty-school-logo">
                            <img
                                src={schedulogicLogo}
                                alt="ScheduLogic logo"
                            />
                        </div>


                        <div className="faculty-school-info">

                            <div className="faculty-school-name">
                                {institutionName}
                            </div>


                            <div className="faculty-school-subtitle">

                                Academic Portal

                            </div>

                        </div>

                    </button>


                    {/* NAVIGATION */}

                    <nav className="faculty-navigation">


                        <NavLink
                            to="/faculty/dashboard"
                            className={({ isActive }) =>
                                `faculty-nav-item ${isActive
                                    ? "active"
                                    : ""
                                }`
                            }
                        >

                            <LayoutDashboard
                                size={20}
                            />

                            <span>
                                Dashboard
                            </span>

                        </NavLink>


                        <NavLink
                            to="/faculty/schedule"
                            className={({ isActive }) =>
                                `faculty-nav-item ${isActive
                                    ? "active"
                                    : ""
                                }`
                            }
                        >

                            <CalendarDays
                                size={20}
                            />

                            <span>
                                My Schedule
                            </span>

                        </NavLink>


                    </nav>


                    {/* LOGOUT */}

                    <div className="faculty-sidebar-bottom">


                        <button
                            type="button"
                            className="faculty-logout-button"
                            onClick={handleLogout}
                        >

                            <LogOut
                                size={20}
                            />

                            <span>
                                Logout
                            </span>

                        </button>

                    </div>


                </aside>


                {/* =================================================
                    CONTENT
                ================================================= */}

                <main className="faculty-main">

                    <Outlet />

                </main>


            </div >

        </div >

    );

}


export default FacultyLayout;