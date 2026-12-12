import { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";

// ============================================================
// LAYOUTS
// ============================================================

import AdminLayout from "./components/layout/AdminLayout";

import ProgramHeadLayout from "./components/layout/ProgramHeadLayout";

import FacultyLayout from "./components/layout/FacultyLayout";

import ProtectedRoute from "./components/auth/ProtectedRoute";

// ============================================================
// PUBLIC / LOGIN
// ============================================================

import Login from "./pages/public/Login";

import MaintenancePage from "./pages/public/MaintenancePage";

import ChangePassword from "./pages/public/ChangePassword";

// ============================================================
// ADMIN PAGES
// ============================================================

import Dashboard from "./pages/admin/Dashboard";

import Curriculum from "./pages/admin/Curriculum";

import Faculty from "./pages/admin/Faculty";

import RoomManagement from "./pages/admin/RoomManagement";

import ProgramManagement from "./pages/admin/ProgramManagement";

import CourseManagement from "./pages/admin/CourseManagement";

import ScheduleManagement from "./pages/admin/scheduleManagement";

import Reports from "./pages/admin/Reports";

import Archives from "./pages/admin/Archives";

import AuditLogs from "./pages/admin/AuditLogs";

import Settings from "./pages/admin/Settings";

// ============================================================
// PROGRAM HEAD PAGES
// ============================================================

import ProgramHeadDashboard from "./pages/programHead/Dashboard";

import ProgramHeadFacultyHub from "./pages/programHead/FacultyHub";

import ProgramHeadCurriculum from "./pages/programHead/Curriculum";

import ProgramHeadRoomManagement from "./pages/programHead/RoomManagement";

import ProgramHeadProgramManagement from "./pages/programHead/ProgramManagement";

import ProgramHeadCourseManagement from "./pages/programHead/CourseManagement";

import ProgramHeadSchedule from "./pages/programHead/ScheduleManagement";

import ProgramHeadReports from "./pages/programHead/Reports";


// ============================================================
// FACULTY PAGES
// ============================================================

import FacultyDashboard from "./pages/faculty/Dashboard";

import MySchedule from "./pages/faculty/MySchedule";

// ============================================================
// PLACEHOLDER
// ============================================================

function Placeholder({ title }) {
    return (
        <div className="page">
            <h1>{title}</h1>

            <p>This page is under development.</p>
        </div>
    );
}

const APP_TITLE = "ScheduLogic";

const ROUTE_TITLES = {
    "/login": "Login",
    "/maintenance": "Maintenance",
    "/change-password": "Change Password",
    "/admin/dashboard": "Dashboard",
    "/admin/curriculum": "Curriculum",
    "/admin/faculty": "Faculty Hub",
    "/admin/rooms": "Room Management",
    "/admin/programs": "Program Management",
    "/admin/subjects": "Course Management",
    "/admin/schedule": "Schedule Management",
    "/admin/reports": "Reports",
    "/admin/archives": "Archives",
    "/admin/settings": "Settings",
    "/admin/audit-logs": "Audit Logs",
    "/program-head/dashboard": "Dashboard",
    "/program-head/curriculum": "Curriculum",
    "/program-head/faculty": "Faculty Hub",
    "/program-head/rooms": "Room Management",
    "/program-head/programs": "Program Management",
    "/program-head/subjects": "Course Management",
    "/program-head/schedule": "Schedule Management",
    "/program-head/reports": "Reports",
    "/faculty/dashboard": "Faculty Dashboard",
    "/faculty/schedule": "My Schedule",
};

function RouteTitleUpdater() {
    const { pathname } = useLocation();

    useEffect(() => {
        const pageTitle = ROUTE_TITLES[pathname];
        document.title = pageTitle
            ? `${pageTitle} | ${APP_TITLE}`
            : APP_TITLE;
    }, [pathname]);

    return null;
}

// ============================================================
// APP
// ============================================================

function App() {
    return (
        <BrowserRouter>
            <RouteTitleUpdater />
            <Routes>

                {/* =================================================
    PUBLIC
================================================= */}

                <Route
                    path="/maintenance"
                    element={<MaintenancePage />}
                />

                <Route
                    path="/login"
                    element={<Login />}
                />

                <Route path="/login/program-head" element={<Navigate to="/login" replace />} />
                <Route path="/login/faculty" element={<Navigate to="/login" replace />} />

                <Route
                    path="/"
                    element={<Navigate to="/login" replace />}
                />

                <Route
                    path="/change-password"
                    element={<ChangePassword />}
                />


                {/* =================================================
                    ADMIN
                ================================================= */}

                <Route
                    element={<ProtectedRoute requiredRole="ADMIN" />}
                >
                    <Route path="/admin" element={<AdminLayout />}>
                        <Route index element={<Navigate to="dashboard" replace />} />

                        <Route path="dashboard" element={<Dashboard />} />

                        <Route path="curriculum" element={<Curriculum />} />

                        <Route path="faculty" element={<Faculty />} />

                        <Route path="rooms" element={<RoomManagement />} />

                        <Route path="programs" element={<ProgramManagement />} />

                        <Route path="subjects" element={<CourseManagement />} />

                        <Route path="schedule" element={<ScheduleManagement />} />

                        <Route path="reports" element={<Reports />} />

                        <Route path="archives" element={<Archives />} />

                        <Route path="settings" element={<Settings />} />

                        <Route path="audit-logs" element={<AuditLogs />} />
                    </Route>
                </Route>

                {/* =================================================
                    PROGRAM HEAD
                ================================================= */}

                <Route
                    element={
                        <ProtectedRoute requiredRole="PROGRAM_HEAD" />
                    }
                >
                    <Route path="/program-head" element={<ProgramHeadLayout />}>
                        <Route index element={<Navigate to="dashboard" replace />} />

                        <Route path="dashboard" element={<ProgramHeadDashboard />} />

                        <Route path="curriculum" element={<ProgramHeadCurriculum />} />

                        <Route path="faculty" element={<ProgramHeadFacultyHub />} />

                        <Route path="rooms" element={<ProgramHeadRoomManagement />} />

                        <Route path="programs" element={<ProgramHeadProgramManagement />} />

                        <Route path="subjects" element={<ProgramHeadCourseManagement />} />

                        <Route path="schedule" element={<ProgramHeadSchedule />} />

                        <Route path="reports" element={<ProgramHeadReports />} />
                    </Route>
                </Route>

                {/* =================================================
                    FACULTY
                ================================================= */}

                <Route
                    element={
                        <ProtectedRoute requiredRole="FACULTY" />
                    }
                >
                    <Route path="/faculty" element={<FacultyLayout />}>
                        <Route
                            index
                            element={<Navigate to="schedule" replace />}
                        />

                        <Route
                            path="dashboard"
                            element={<FacultyDashboard />}
                        />

                        <Route
                            path="schedule"
                            element={<MySchedule />}
                        />
                    </Route>
                </Route>

                {/* =================================================
                    UNKNOWN ROUTES
                ================================================= */}

                <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;
