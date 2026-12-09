const express = require("express");

const {

    getCourses,
    getCourseById,
    createCourse,
    validateBulkImportCourses,
    bulkImportCourses,
    updateCourse,
    archiveCourse,
    restoreCourse

} = require("../controllers/courseController");

const authenticate =
    require("../middleware/authenticate");

const authorize =
    require("../middleware/authorize");

const validate =
    require("../middleware/validate");

const {

    createCourseSchema,
    updateCourseSchema

} = require("../validators/courseValidator");


const router =
    express.Router();


// ============================================================
// AUTHENTICATION
// ============================================================

router.use(authenticate);


// ============================================================
// VIEW COURSES
// ADMIN + PROGRAM HEAD
// ============================================================

router.get(
    "/",
    authorize("ADMIN", "PROGRAM_HEAD"),
    getCourses
);


router.get(
    "/:id",
    authorize("ADMIN", "PROGRAM_HEAD"),
    getCourseById
);


// ============================================================
// COURSE MANAGEMENT
// ADMIN ONLY
// ============================================================

router.post(
    "/",
    authorize("ADMIN"),
    validate(createCourseSchema),
    createCourse
);

router.post(
    "/bulk-import/validate",
    authorize("ADMIN"),
    validateBulkImportCourses
);

router.post(
    "/bulk-import",
    authorize("ADMIN"),
    bulkImportCourses
);


router.patch(
    "/:id",
    authorize("ADMIN"),
    validate(updateCourseSchema),
    updateCourse
);


router.patch(
    "/:id/archive",
    authorize("ADMIN"),
    archiveCourse
);


router.patch(
    "/:id/restore",
    authorize("ADMIN"),
    restoreCourse
);


module.exports = router;