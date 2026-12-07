import { useEffect, useState } from "react";
import { ArrowRight, Eye, EyeOff, GraduationCap, LockKeyhole, Mail } from "lucide-react";
import { matchPath, useLocation, useNavigate } from "react-router-dom";

import campusBackground from "../../assets/campus_bg.png";
import { getCurrentUser, getToken, login, saveToken } from "../../services/authService";
import "../../styles/Login.css";

const dashboardPaths = {
    ADMIN: "/admin/dashboard",
    PROGRAM_HEAD: "/program-head/dashboard",
    FACULTY: "/faculty/dashboard"
};

function getDestination(user, from) {
    if (user.mustChangePassword) {
        return "/change-password";
    }

    const dashboard = dashboardPaths[user.role];
    const section = dashboard.slice(0, dashboard.lastIndexOf("/"));

    return typeof from === "string" && matchPath(section + "/*", from)
        ? from
        : dashboard;
}

function isMaintenanceError(error) {
    return error.status === 503 && error.data?.maintenanceMode === true;
}

function Login() {
    const navigate = useNavigate();
    const location = useLocation();
    const from = location.state?.from;
    const sessionExpired = new URLSearchParams(location.search).get("sessionExpired") === "true";

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [rememberMe, setRememberMe] = useState(false);
    const [loading, setLoading] = useState(false);
    const [checkingSession, setCheckingSession] = useState(() => Boolean(getToken()));
    const [error, setError] = useState(() => sessionExpired
        ? "Your session has expired because your account was signed in on another device or browser."
        : "");

    useEffect(() => {
        if (sessionExpired) {
            navigate(location.pathname, { replace: true, state: location.state });
        }
    }, [sessionExpired, location.pathname, location.state, navigate]);

    useEffect(() => {
        if (!getToken()) {
            return;
        }

        let cancelled = false;

        const verifyExistingSession = async () => {
            try {
                const user = await getCurrentUser();
                if (!cancelled) {
                    navigate(getDestination(user, from), { replace: true });
                }
            } catch (error) {
                if (cancelled) {
                    return;
                }

                if (isMaintenanceError(error)) {
                    navigate("/maintenance", { replace: true });
                    return;
                }

                console.error("Existing session verification failed:", error);
            } finally {
                if (!cancelled) {
                    setCheckingSession(false);
                }
            }
        };

        verifyExistingSession();

        return () => {
            cancelled = true;
        };
    }, [from, navigate]);

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (checkingSession || loading) {
            return;
        }

        setError("");

        if (!email.trim()) {
            setError("Please enter your work email.");
            return;
        }

        if (!password) {
            setError("Please enter your password.");
            return;
        }

        try {
            setLoading(true);

            const data = await login(email.trim(), password);
            if (!data?.token) {
                throw new Error("Login was successful, but no authentication token was returned.");
            }

            const destination = getDestination(data.user, from);
            saveToken(data.token, rememberMe);
            navigate(destination, { replace: true });
        } catch (error) {
            if (isMaintenanceError(error)) {
                navigate("/maintenance", { replace: true });
                return;
            }

            console.error("Login error:", error);
            setError(error.message || "Unable to sign in. Please check your credentials.");
        } finally {
            setLoading(false);
        }
    };

    const handleForgotPassword = () => {
        setError("Password recovery is not available yet. Please contact the system administrator.");
    };

    return (

        <div className="login-page">


            {/* =================================================
                LEFT SIDE
            ================================================= */}

            <section className="login-hero">

                <img
                    src={campusBackground}
                    alt="STI College campus"
                    className="login-hero-image"
                />

                <div className="login-hero-overlay"></div>


                <div className="login-hero-content">

                    <div className="login-campus-badge">

                        <GraduationCap
                            size={18}
                        />

                        <span>
                            STI College Balagtas
                        </span>

                    </div>


                    <h1>
                        ScheduLogic: An Intelligent
                        Scheduling System with AI
                        Assistant for STI College Balagtas
                    </h1>

                </div>

            </section>


            {/* =================================================
                RIGHT SIDE
            ================================================= */}

            <section className="login-panel">

                <div className="login-panel-content">


                    {/* BRAND */}

                    <div className="login-brand">

                        <h2>
                            ScheduLogic
                        </h2>

                        <p>
                            STI College Balagtas
                        </p>

                    </div>


                    {/* LOGIN CARD */}

                    <div className="login-card">

                        <div className="login-card-heading">

                            <h3>
                                Sign In
                            </h3>

                            <p>
                                Enter your credentials to
                                access the scheduling platform
                            </p>

                        </div>


                        <form
                            onSubmit={handleSubmit}
                            className="login-form"
                        >


                            {/* EMAIL */}

                            <div className="login-field">

                                <label htmlFor="email">
                                    Work Email
                                </label>


                                <div className="login-input-wrapper">

                                    <Mail
                                        size={20}
                                        className="login-input-icon"
                                    />


                                    <input
                                        id="email"
                                        type="email"
                                        value={email}
                                        onChange={(event) =>
                                            setEmail(
                                                event.target.value
                                            )
                                        }
                                        placeholder="name@sti.edu"
                                        autoComplete="email"
                                        disabled={loading || checkingSession}
                                    />

                                </div>

                            </div>


                            {/* PASSWORD */}

                            <div className="login-field">

                                <div className="login-label-row">

                                    <label htmlFor="password">
                                        Password
                                    </label>


                                    <button
                                        type="button"
                                        className="forgot-password"
                                        onClick={
                                            handleForgotPassword
                                        }
                                        disabled={loading || checkingSession}
                                    >
                                        Forgot?
                                    </button>

                                </div>


                                <div className="login-input-wrapper">

                                    <LockKeyhole
                                        size={20}
                                        className="login-input-icon"
                                    />


                                    <input
                                        id="password"
                                        type={
                                            showPassword
                                                ? "text"
                                                : "password"
                                        }
                                        value={password}
                                        onChange={(event) =>
                                            setPassword(
                                                event.target.value
                                            )
                                        }
                                        placeholder="••••••••"
                                        autoComplete="current-password"
                                        disabled={loading || checkingSession}
                                    />


                                    <button
                                        type="button"
                                        className="password-toggle"
                                        onClick={() =>
                                            setShowPassword(
                                                (previous) =>
                                                    !previous
                                            )
                                        }
                                        aria-label={
                                            showPassword
                                                ? "Hide password"
                                                : "Show password"
                                        }
                                        disabled={loading || checkingSession}
                                    >

                                        {showPassword ? (
                                            <EyeOff size={20} />
                                        ) : (
                                            <Eye size={20} />
                                        )}

                                    </button>

                                </div>

                            </div>


                            {/* ERROR */}

                            {error && (

                                <div className="login-error">
                                    {error}
                                </div>

                            )}


                            {/* REMEMBER ME */}

                            <label className="remember-me">

                                <input
                                    type="checkbox"
                                    checked={rememberMe}
                                    onChange={(event) =>
                                        setRememberMe(
                                            event.target.checked
                                        )
                                    }
                                    disabled={loading || checkingSession}
                                />

                                <span>
                                    Keep me signed in on this device
                                </span>

                            </label>


                            {/* SIGN IN */}

                            <button
                                type="submit"
                                className="login-submit"
                                disabled={loading || checkingSession}
                            >

                                <span>
                                    {loading
                                        ? "Signing In..."
                                        : "Sign In"}
                                </span>


                                {!loading && (
                                    <ArrowRight
                                        size={20}
                                    />
                                )}

                            </button>

                        </form>

                    </div>


                    {/* FOOTER */}

                    <div className="login-footer">

                        <div className="login-footer-links">

                            <button type="button">
                                Privacy Policy
                            </button>

                            <button type="button">
                                Help Center
                            </button>

                            <span>
                                v2.4.0
                            </span>

                        </div>


                        <p>
                            © 2026 STI Education Services Group, Inc.
                        </p>

                    </div>

                </div>

            </section>

        </div>

    );

}


export default Login;