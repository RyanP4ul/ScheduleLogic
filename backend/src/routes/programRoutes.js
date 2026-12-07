const express = require("express");

const {

    getPrograms,
    getProgramById,
    createProgram,
    updateProgram,
    archiveProgram,
    restoreProgram

} = require("../controllers/programController");

const authenticate =
    require("../middleware/authenticate");

const authorize =
    require("../middleware/authorize");

const validate =
    require("../middleware/validate");

const {

    createProgramSchema,
    updateProgramSchema

} = require("../validators/programValidator");

const router =
    express.Router();


// ============================================================
// AUTHENTICATION
// ============================================================

router.use(authenticate);


// ============================================================
// GET PROGRAMS
//
// ADMIN        -> all programs
// PROGRAM_HEAD -> only assigned program
// ============================================================

router.get(

    "/",

    authorize("ADMIN", "PROGRAM_HEAD"),

    getPrograms

);


// ============================================================
// GET PROGRAM BY ID
//
// ADMIN        -> any program
// PROGRAM_HEAD -> only assigned program
// ============================================================

router.get(

    "/:id",

    authorize("ADMIN", "PROGRAM_HEAD"),

    getProgramById

);


// ============================================================
// ADMIN ONLY
// ============================================================

router.post(

    "/",

    authorize("ADMIN"),

    validate(createProgramSchema),

    createProgram

);


router.patch(

    "/:id",

    authorize("ADMIN"),

    validate(updateProgramSchema),

    updateProgram

);


router.patch(

    "/:id/archive",

    authorize("ADMIN"),

    archiveProgram

);


router.patch(

    "/:id/restore",

    authorize("ADMIN"),

    restoreProgram

);


module.exports = router;