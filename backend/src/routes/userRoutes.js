const express = require("express");

const {
    createUser,
    getUsers,
    getFacultyByDepartment,
    getUserById,
    updateUser,
    deleteUser
} = require("../controllers/userController");

const authenticate =
    require("../middleware/authenticate");

const authorize =
    require("../middleware/authorize");

const validate =
    require("../middleware/validate");

const {
    createUserSchema,
    updateUserSchema
} = require("../validators/userValidator");

const router = express.Router();

// ============================================================
// AUTHENTICATION
// ============================================================

router.use(authenticate);

// Faculty by department
router.get(
    "/faculty/department",
    authorize("ADMIN", "PROGRAM_HEAD"),
    getFacultyByDepartment
);

// Create user
router.post(
    "/",
    authorize("ADMIN", "PROGRAM_HEAD"),
    validate(createUserSchema),
    createUser
);

// Update user
// Admin and Program Head can reach the controller.
// The controller will enforce what each role is allowed to edit.

router.patch(
    "/:id",
    authorize("ADMIN", "PROGRAM_HEAD"),
    validate(updateUserSchema),
    updateUser
);

// List users — Admin and Program Head
router.get(
    "/",
    authorize("ADMIN", "PROGRAM_HEAD"),
    getUsers
);

// Everything below is ADMIN-only
router.use(authorize("ADMIN"));

router.get("/:id", getUserById);

router.delete(
    "/:id",
    deleteUser
);

module.exports = router;