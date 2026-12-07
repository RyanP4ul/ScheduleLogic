const jwt = require("jsonwebtoken");
const prisma = require("../config/prisma");

const authenticate = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                message: "Authentication required"
            });
        }

        const token = authHeader.split(" ")[1];

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        // Load the latest account status from the database.
        const authenticatedUser = await prisma.user.findUnique({
            where: {
                id: decoded.userId
            },
            select: {
                id: true,
                role: true,
                mustChangePassword: true,
                sessionVersion: true
            }
        });

        if (!authenticatedUser) {
            return res.status(401).json({
                message: "User account not found."
            });
        }

        // Check whether this is still the user's active session.
        if (
            authenticatedUser.sessionVersion !== decoded.sessionVersion
        ) {
            return res.status(401).json({
                sessionExpired: true,
                message: "Your session is no longer active. Your account was signed in on another device or browser."
            });
        }

        req.user = {
            ...decoded,
            role: authenticatedUser.role,
            mustChangePassword: authenticatedUser.mustChangePassword
        };

        // Restrict temporary-password accounts to password change.
        if (
            authenticatedUser.mustChangePassword &&
            !["/change-password", "/me"].includes(req.path)
        ) {
            return res.status(403).json({
                mustChangePassword: true,
                message: "You must change your temporary password before accessing ScheduLogic."
            });
        }

        // Check whether the system is in maintenance mode.
        const settings = await prisma.systemSettings.findUnique({
            where: {
                id: 1,
            },
            select: {
                maintenanceMode: true,
            },
        });

        if (
            settings?.maintenanceMode &&
            authenticatedUser.role !== "ADMIN"
        ) {
            return res.status(503).json({
                maintenanceMode: true,
                message: "ScheduLogic is currently under maintenance. Please try again later.",
            });
        }

        next();
    } catch (error) {
        if (
            error.name === "TokenExpiredError" ||
            error.name === "JsonWebTokenError" ||
            error.name === "NotBeforeError"
        ) {
            return res.status(401).json({
                message: "Invalid or expired token"
            });
        }

        console.error("Authentication error:", error);

        return res.status(500).json({
            message: "Authentication failed"
        });
    }
};

module.exports = authenticate;