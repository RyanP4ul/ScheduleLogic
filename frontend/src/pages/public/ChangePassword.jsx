
import { useEffect, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useNavigate } from "react-router-dom";

import {
    changePassword,
    getCurrentUser,
    getToken,
    logout
} from "../../services/authService";

import "../../styles/ChangePassword.css";


function ChangePassword() {
    const navigate = useNavigate();

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const getPasswordRequirements = (password) => ({
        minLength: password.length >= 8,
        uppercase: /[A-Z]/.test(password),
        lowercase: /[a-z]/.test(password),
        number: /[0-9]/.test(password),
        special: /[^A-Za-z0-9\s]/.test(password)
    });

    const passwordRequirements = getPasswordRequirements(newPassword);

    const isPasswordValid =
        Object.values(passwordRequirements).every(Boolean);

    // -----------------------------------------------
    // ROLE-BASED REDIRECT
    // -----------------------------------------------

    const getDashboardPath = (role) => {
        switch (role) {
            case "ADMIN":
                return "/admin/dashboard";

            case "PROGRAM_HEAD":
                return "/program-head/dashboard";

            case "FACULTY":
                return "/faculty/schedule";

            default:
                return "/login";
        }
    };

    // -----------------------------------------------
    // VERIFY AUTHENTICATION
    // -----------------------------------------------

    useEffect(() => {
        const verifyUser = async () => {
            if (!getToken()) {
                navigate("/login", { replace: true });
                return;
            }

            try {
                const user = await getCurrentUser();

                if (!user.mustChangePassword) {
                    navigate(getDashboardPath(user.role), {
                        replace: true
                    });
                    return;
                }

            } catch (err) {
                console.error(
                    "Password change verification failed:",
                    err
                );

                logout();
                navigate("/login", { replace: true });

            } finally {
                setLoading(false);
            }
        };

        verifyUser();
    }, [navigate]);

    // -----------------------------------------------
    // HANDLE PASSWORD CHANGE
    // -----------------------------------------------

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setSuccess("");

        if (!currentPassword || !newPassword || !confirmPassword) {
            setError("Please complete all password fields.");
            return;
        }

        if (!isPasswordValid) {
            setError(
                "Your new password does not meet all the password requirements."
            );
            return;
        }

        if (newPassword !== confirmPassword) {
            setError("Your new passwords do not match.");
            return;
        }

        if (currentPassword === newPassword) {
            setError("Your new password must be different from your temporary password.");
            return;
        }

        try {
            setSubmitting(true);

            await changePassword(
                currentPassword,
                newPassword
            );

            setSuccess("Password changed successfully.");

            const user = await getCurrentUser();

            if (user.mustChangePassword) {
                setError("Your password change could not be verified. Please try again.");
                setSuccess("");
                return;
            }

            setTimeout(() => {
                navigate(getDashboardPath(user.role), {
                    replace: true
                });
            }, 1000);

        } catch (err) {
            console.error("Password change failed:", err);

            setError(
                err.data?.message ||
                err.message ||
                "Failed to change your password. Please try again."
            );

        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="auth-loading">
                <div className="auth-loading-spinner"></div>
                <p>Verifying your account...</p>
            </div>
        );
    }

    return (
        <div className="change-password-page">

            <div className="change-password-card">

                <h2>Change Your Password</h2>

                <p>
                    Your account is using a temporary password.
                    Please create a new password to continue.
                </p>

                <form onSubmit={handleSubmit}>

                    <div className="change-password-field">
                        <label htmlFor="current-password">Temporary Password</label>

                        <div className="change-password-input-wrapper">
                            <input
                                id="current-password"
                                type={showCurrentPassword ? "text" : "password"}
                                value={currentPassword}
                                onChange={(e) =>
                                    setCurrentPassword(e.target.value)
                                }
                                autoComplete="current-password"
                                required
                            />

                            <button
                                type="button"
                                className="change-password-toggle"
                                onClick={() =>
                                    setShowCurrentPassword(!showCurrentPassword)
                                }
                                aria-label={showCurrentPassword ? "Hide password" : "Show password"}
                            >
                                {showCurrentPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                    </div>

                    <div className="password-requirements">
                        <p>Password must contain:</p>

                        <ul>
                            <li className={passwordRequirements.minLength ? "valid" : ""}>
                                At least 8 characters
                            </li>

                            <li className={passwordRequirements.uppercase ? "valid" : ""}>
                                At least one uppercase letter (A-Z)
                            </li>

                            <li className={passwordRequirements.lowercase ? "valid" : ""}>
                                At least one lowercase letter (a-z)
                            </li>

                            <li className={passwordRequirements.number ? "valid" : ""}>
                                At least one number (0-9)
                            </li>

                            <li className={passwordRequirements.special ? "valid" : ""}>
                                At least one special character
                            </li>
                        </ul>
                    </div>

                    <div className="change-password-field">
                        <label htmlFor="new-password">New Password</label>

                        <div className="change-password-input-wrapper">
                            <input
                                id="new-password"
                                type={showNewPassword ? "text" : "password"}
                                value={newPassword}
                                onChange={(e) =>
                                    setNewPassword(e.target.value)
                                }
                                autoComplete="new-password"
                                required
                            />

                            <button
                                type="button"
                                className="change-password-toggle"
                                onClick={() =>
                                    setShowNewPassword(!showNewPassword)
                                }
                                aria-label={showNewPassword ? "Hide password" : "Show password"}
                            >
                                {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                    </div>

                    <div className="change-password-field">
                        <label htmlFor="confirm-password">Confirm New Password</label>

                        <div className="change-password-input-wrapper">
                            <input
                                id="confirm-password"
                                type={showConfirmPassword ? "text" : "password"}
                                value={confirmPassword}
                                onChange={(e) =>
                                    setConfirmPassword(e.target.value)
                                }
                                autoComplete="new-password"
                                required
                            />

                            <button
                                type="button"
                                className="change-password-toggle"
                                onClick={() =>
                                    setShowConfirmPassword(!showConfirmPassword)
                                }
                                aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                            >
                                {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                    </div>

                    {error && (
                        <p className="change-password-error">
                            {error}
                        </p>
                    )}

                    {success && (
                        <p className="change-password-success">
                            {success}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={submitting}
                    >
                        {submitting
                            ? "Changing Password..."
                            : "Change Password"}
                    </button>

                </form>

            </div>

        </div>
    );
}

export default ChangePassword;
