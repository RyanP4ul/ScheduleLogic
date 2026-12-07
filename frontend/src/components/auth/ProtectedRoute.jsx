import { useEffect, useState } from "react";
import {
    Navigate,
    Outlet,
    useLocation
} from "react-router-dom";

import {
    getCurrentUser,
    getToken,
    logout
} from "../../services/authService";


function ProtectedRoute({
    requiredRole
}) {
    const location = useLocation();

    const [loading, setLoading] = useState(true);
    const [authorized, setAuthorized] = useState(false);
    const [maintenanceMode, setMaintenanceMode] = useState(false);
    const [mustChangePassword, setMustChangePassword] = useState(false);

    useEffect(() => {

        const verifyAuthentication = async () => {

            const token = getToken();

            if (!token) {
                setLoading(false);
                setAuthorized(false);
                return;
            }


            try {

                const user = await getCurrentUser();

                // ------------------------------------------------
                // ROLE CHECK
                // ------------------------------------------------

                if (
                    requiredRole &&
                    user.role !== requiredRole
                ) {
                    setAuthorized(false);
                    return;
                }

                // ------------------------------------------------
                // TEMPORARY PASSWORD CHECK
                // ------------------------------------------------

                if (user.mustChangePassword) {
                    setMustChangePassword(true);
                    return;
                }

                setAuthorized(true);

            } catch (error) {

                console.error(
                    "Authentication verification failed:",
                    error
                );

                // ------------------------------------------------
                // MAINTENANCE MODE
                // ------------------------------------------------

                if (
                    error.status === 503 &&
                    error.data?.maintenanceMode === true
                ) {
                    setMaintenanceMode(true);
                    setAuthorized(false);
                    return;
                }

                // ------------------------------------------------
                // OTHER AUTHENTICATION ERRORS
                // ------------------------------------------------

                logout();

                setAuthorized(false);

            } finally {

                setLoading(false);

            }

        };


        verifyAuthentication();

    }, [requiredRole]);


    // --------------------------------------------------------
    // LOADING
    // --------------------------------------------------------

    if (loading) {

        return (
            <div className="auth-loading">

                <div className="auth-loading-spinner"></div>

                <p>
                    Checking your session...
                </p>

            </div>
        );

    }

    // --------------------------------------------------------
    // MAINTENANCE MODE
    // --------------------------------------------------------

    if (maintenanceMode) {
        return (
            <Navigate
                to="/maintenance"
                replace
            />
        );
    }

    // --------------------------------------------------------
    // TEMPORARY PASSWORD
    // --------------------------------------------------------

    if (mustChangePassword) {
        return (
            <Navigate
                to="/change-password"
                replace
            />
        );
    }

    // --------------------------------------------------------
    // NOT AUTHORIZED
    // --------------------------------------------------------

    if (!authorized) {

        return (
            <Navigate
                to="/login"
                replace
                state={{
                    from: location.pathname
                }}
            />
        );

    }


    return <Outlet />;
}


export default ProtectedRoute;