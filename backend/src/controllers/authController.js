const prisma = require("../config/prisma");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const {
    createAuditLog
} = require("../services/auditLogService");

// ============================================================
// PASSWORD VALIDATION
// ============================================================

const validatePassword = (password) => {
    return (
        typeof password === "string" &&
        password.length >= 8 &&
        /[A-Z]/.test(password) &&
        /[a-z]/.test(password) &&
        /[0-9]/.test(password) &&
        /[^A-Za-z0-9\s]/.test(password)
    );
};

// ============================================================
// LOGIN
// ============================================================

const login = async (req, res) => {

    try {

        const {
            email,
            password
        } = req.body;


        // ----------------------------------------------------
        // FIND USER
        // ----------------------------------------------------

        const user =
            await prisma.user.findUnique({

                where: {
                    email
                }

            });


        // ----------------------------------------------------
        // INVALID ACCOUNT
        //
        // Do not create an audit log here because the
        // identity of the account has not been established.
        // ----------------------------------------------------

        if (!user) {

            return res.status(401).json({
                message:
                    "Invalid email or password"
            });

        }


        // ----------------------------------------------------
        // VERIFY PASSWORD
        // ----------------------------------------------------

        const passwordMatches =
            await bcrypt.compare(
                password,
                user.password
            );


        if (!passwordMatches) {

            return res.status(401).json({
                message:
                    "Invalid email or password"
            });

        }


        // ----------------------------------------------------
        // LOAD SESSION TIMEOUT SETTING
        // ----------------------------------------------------

        const systemSettings =
            await prisma.systemSettings.findUnique({
                where: {
                    id: 1
                },
                select: {
                    sessionTimeout: true,
                    maintenanceMode: true
                }
            });

        // ----------------------------------------------------
        // MAINTENANCE MODE
        // ----------------------------------------------------

        if (
            systemSettings?.maintenanceMode &&
            user.role !== "ADMIN"
        ) {
            return res.status(503).json({
                maintenanceMode: true,
                message: "ScheduLogic is currently under maintenance. Please try again later."
            });
        }

        // Session timeout is stored in minutes.
        // Default to 6 hours (360 minutes) if unavailable.
        const sessionTimeoutMinutes =
            systemSettings?.sessionTimeout ?? 360;


        // ----------------------------------------------------
        // CREATE NEW SESSION
        // ----------------------------------------------------

        const updatedUser = await prisma.user.update({
            where: {
                id: user.id
            },
            data: {
                sessionVersion: {
                    increment: 1
                }
            }
        });

        // ----------------------------------------------------
        // CREATE JWT
        // ----------------------------------------------------

        const token = jwt.sign(
            {
                userId: updatedUser.id,
                role: updatedUser.role,
                programId: updatedUser.programId,
                mustChangePassword: updatedUser.mustChangePassword,
                sessionVersion: updatedUser.sessionVersion
            },

            process.env.JWT_SECRET,

            {
                expiresIn: `${sessionTimeoutMinutes}m`
            }
        );



        // ----------------------------------------------------
        // RECORD SUCCESSFUL LOGIN
        //
        // The credentials were verified and the session was created.
        // ----------------------------------------------------

        await createAuditLog({

            userId: user.id,

            action: "LOGIN",

            module: "SYSTEM",

            description:
                "Successful login",

            ipAddress: req.ip

        });


        // ----------------------------------------------------
        // RESPONSE
        // ----------------------------------------------------

        res.status(200).json({

            message:
                "Login successfully",

            token,

            user: {

                id: updatedUser.id,
                name: updatedUser.name,
                email: updatedUser.email,
                role: updatedUser.role,
                mustChangePassword: updatedUser.mustChangePassword

            }

        });

    } catch (error) {

        console.error(
            "Login error:",
            error
        );

        res.status(500).json({

            message:
                "Failed to login"

        });

    }

};


// ============================================================
// CHANGE PASSWORD
// ============================================================

const changePassword = async (req, res) => {
    try {
        const {
            currentPassword,
            newPassword
        } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                message: "Current password and new password are required."
            });
        }

        if (!validatePassword(newPassword)) {
            return res.status(400).json({
                message:
                    "Password must contain at least 8 characters, one uppercase letter, one lowercase letter, one number, and one special character."
            });
        }

        const user = await prisma.user.findUnique({
            where: {
                id: req.user.userId
            }
        });

        if (!user) {
            return res.status(404).json({
                message: "User not found."
            });
        }

        const passwordMatches = await bcrypt.compare(
            currentPassword,
            user.password
        );

        if (!passwordMatches) {
            return res.status(400).json({
                message: "Current password is incorrect."
            });
        }

        if (currentPassword === newPassword) {
            return res.status(400).json({
                message: "New password must be different from your current password."
            });
        }

        const hashedPassword = await bcrypt.hash(
            newPassword,
            12
        );

        await prisma.user.update({
            where: {
                id: user.id
            },
            data: {
                password: hashedPassword,
                mustChangePassword: false
            }
        });

        return res.status(200).json({
            message: "Password changed successfully. You can now access your dashboard."
        });

    } catch (error) {
        console.error("Change password error:", error);

        return res.status(500).json({
            message: "Failed to change password."
        });
    }
};


// ============================================================
// EXPORTS
// ============================================================

module.exports = {
    login,
    changePassword
};