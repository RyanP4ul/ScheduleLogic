const express = require("express");

const {
    getAcademicPeriods,
    getArchivedSemesters,
    getAcademicPeriodById,
    createAcademicPeriod,
    archiveAcademicPeriod,
    restoreAcademicPeriod
} = require("../controllers/academicPeriodController");

const authenticate =
    require("../middleware/authenticate");

const authorize =
    require("../middleware/authorize");

const validate =
    require("../middleware/validate");

const {
    createAcademicPeriodSchema
} = require("../validators/academicPeriodValidator");

const router = express.Router();


/* ============================================================
   AUTHENTICATION
   ============================================================ */

router.use(authenticate);


/* ============================================================
   VIEW ACADEMIC PERIODS
   ============================================================ */

router.get(
    "/",
    authorize(
        "ADMIN",
        "PROGRAM_HEAD"
    ),
    getAcademicPeriods
);


router.get(
    "/archived",
    authorize(
        "ADMIN",
        "PROGRAM_HEAD"
    ),
    getArchivedSemesters
);


router.get(
    "/:id",
    authorize(
        "ADMIN",
        "PROGRAM_HEAD"
    ),
    getAcademicPeriodById
);


/* ============================================================
   ADMIN-ONLY ACTIONS
   ============================================================ */

/*
 * Create a NEW ACTIVE academic period.
 */

router.post(
    "/",
    authorize("ADMIN"),
    validate(
        createAcademicPeriodSchema
    ),
    createAcademicPeriod
);


/*
 * Archive an EXISTING academic period.
 *
 * ACTIVE → ARCHIVED
 */

router.patch(
    "/:id/archive",
    authorize("ADMIN"),
    archiveAcademicPeriod
);


/*
 * Restore an archived academic period.
 *
 * ARCHIVED → ACTIVE
 */

router.patch(
    "/:id/restore",
    authorize("ADMIN"),
    restoreAcademicPeriod
);


module.exports = router;