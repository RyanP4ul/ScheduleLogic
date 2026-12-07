const express = require("express");
const prisma = require("../config/prisma");

const {
    login,
    changePassword
} = require("../controllers/authController");

const validate = require("../middleware/validate");
const authenticate = require("../middleware/authenticate");
const authorize = require("../middleware/authorize");

const {
    loginSchema
} = require("../validators/authValidator");


const router = express.Router();

router.post(
    "/login",
    validate(loginSchema),
    login
);

// ============================================================
// CHANGE TEMPORARY PASSWORD
// ============================================================

router.patch(
    "/change-password",
    authenticate,
    changePassword
);

// ============================================================
// MAINTENANCE STATUS
// ============================================================

router.get("/maintenance-status", async (req, res) => {
    try {
        const settings = await prisma.systemSettings.findUnique({
            where: {
                id: 1
            },
            select: {
                maintenanceMode: true
            }
        });

        return res.status(200).json({
            maintenanceMode: settings?.maintenanceMode ?? false
        });

    } catch (error) {
        console.error("Maintenance status error:", error);

        return res.status(500).json({
            message: "Failed to check maintenance status"
        });
    }
});

router.get("/me", authenticate, async (req, res) => {

    try {

        const user =
            await prisma.user.findUnique({

                where: {
                    id: req.user.userId
                },

                select: {
                    id: true,
                    name: true,
                    email: true,
                    mustChangePassword: true,
                    role: true,
                    department: true,
                    programId: true
                }

            });

        if (!user) {

            return res.status(404).json({
                message: "User not found"
            });

        }

        return res.status(200).json({
            message: "You are authenticated",
            user
        });

    } catch (error) {

        console.error(
            "Get current user error:",
            error
        );

        return res.status(500).json({
            message: "Failed to get current user"
        });

    }

});

router.get(
    "/admin-test",
    authenticate,
    authorize("ADMIN"),
    (req, res) => {
        res.status(200).json({
            message: "You are an administrator"
        });
    }
);

module.exports = router;