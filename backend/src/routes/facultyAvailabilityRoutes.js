const express = require("express");

const {
    getFacultyAvailability,
    createFacultyAvailability,
    updateFacultyAvailability,
    deleteFacultyAvailability
} = require("../controllers/facultyAvailabilityController");

const authenticate =
    require("../middleware/authenticate");

const authorize =
    require("../middleware/authorize");

const router =
    express.Router();


// ============================================================
// AUTHENTICATION
// ============================================================

router.use(
    authenticate
);


// ============================================================
// GET FACULTY AVAILABILITY
// ============================================================

router.get(
    "/faculty/:facultyId",
    authorize(
        "ADMIN",
        "PROGRAM_HEAD",
        "FACULTY"
    ),
    getFacultyAvailability
);


// ============================================================
// FACULTY AVAILABILITY MANAGEMENT
// ============================================================

router.use(
    authorize("FACULTY")
);

router.post(
    "/",
    createFacultyAvailability
);

router.patch(
    "/:id",
    updateFacultyAvailability
);

router.delete(
    "/:id",
    deleteFacultyAvailability
);


module.exports = router;