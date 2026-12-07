const express = require("express");

const {
    getCurriculums,
    getCurriculumById,
    createCurriculum,
    updateCurriculum,

    addCourseToCurriculum,
    updateCurriculumCourse,
    removeCourseFromCurriculum

} = require("../controllers/curriculumController");

const authenticate =
    require("../middleware/authenticate");

const authorize =
    require("../middleware/authorize");

const validate =
    require("../middleware/validate");

const {
    createCurriculumSchema,
    updateCurriculumSchema,

    addCourseToCurriculumSchema,
    updateCurriculumCourseSchema

} = require("../validators/curriculumValidator");


const router =
    express.Router();


// ============================================================
// AUTHENTICATION
// ============================================================

router.use(authenticate);


// ============================================================
// VIEW CURRICULUM
// ADMIN + PROGRAM HEAD
// ============================================================

router.get(
    "/",
    authorize("ADMIN", "PROGRAM_HEAD"),
    getCurriculums
);


router.get(
    "/:id",
    authorize("ADMIN", "PROGRAM_HEAD"),
    getCurriculumById
);


// ============================================================
// ADMIN ONLY
// CREATE CURRICULUM
// ============================================================

router.post(
    "/",
    authorize("ADMIN"),
    validate(createCurriculumSchema),
    createCurriculum
);


// ============================================================
// ADMIN ONLY
// UPDATE CURRICULUM
// ============================================================

router.patch(
    "/:id",
    authorize("ADMIN"),
    validate(updateCurriculumSchema),
    updateCurriculum
);


// ============================================================
// ADMIN ONLY
// CURRICULUM COURSES
// ============================================================

router.post(
    "/:id/courses",
    authorize("ADMIN"),
    validate(addCourseToCurriculumSchema),
    addCourseToCurriculum
);


router.patch(
    "/:id/courses/:curriculumCourseId",
    authorize("ADMIN"),
    validate(updateCurriculumCourseSchema),
    updateCurriculumCourse
);


router.delete(
    "/:id/courses/:curriculumCourseId",
    authorize("ADMIN"),
    removeCourseFromCurriculum
);


module.exports = router;