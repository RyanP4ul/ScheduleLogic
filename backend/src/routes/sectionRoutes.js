const express = require("express");

const {

    getSections,

    getSectionById,

    createSection,

    updateSection,

    archiveSection,

    restoreSection

} = require("../controllers/sectionController");

const authenticate =
    require("../middleware/authenticate");

const authorize =
    require("../middleware/authorize");

const validate =
    require("../middleware/validate");

const {

    createSectionSchema,

    updateSectionSchema

} = require("../validators/sectionValidator");


const router =
    express.Router();


// ============================================================
// AUTHENTICATION
// ============================================================

router.use(authenticate);


// ============================================================
// SECTION VIEW ROUTES
// ============================================================

router.get(

    "/",

    authorize(
        "ADMIN",
        "PROGRAM_HEAD"
    ),

    getSections

);


router.get(

    "/:id",

    authorize(
        "ADMIN",
        "PROGRAM_HEAD"
    ),

    getSectionById

);


// ============================================================
// SECTION MANAGEMENT
// ADMIN ONLY
// ============================================================

router.post(

    "/",

    authorize("ADMIN"),

    validate(createSectionSchema),

    createSection

);


router.patch(

    "/:id",

    authorize("ADMIN"),

    validate(updateSectionSchema),

    updateSection

);


router.patch(

    "/:id/archive",

    authorize("ADMIN"),

    archiveSection

);


router.patch(

    "/:id/restore",

    authorize("ADMIN"),

    restoreSection

);


module.exports = router;