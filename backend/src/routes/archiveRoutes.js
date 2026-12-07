const express = require("express");

const {
    getArchives,
    getArchiveById,
    downloadArchive,
    createArchive,
    restoreArchive,
    deleteArchive
} = require("../controllers/archiveController");

const authenticate =
    require("../middleware/authenticate");

const authorize =
    require("../middleware/authorize");


const router = express.Router();


// ============================================================
// ARCHIVES
// ============================================================

// GET /api/archives
router.get(
    "/",
    authenticate,
    authorize("ADMIN"),
    getArchives
);


// GET /api/archives/:id
router.get(
    "/:id",
    authenticate,
    authorize("ADMIN"),
    getArchiveById
);

// GET /api/archives/:id/download
router.get(
    "/:id/download",
    authenticate,
    authorize("ADMIN"),
    downloadArchive
);

// POST /api/archives
router.post(
    "/",
    authenticate,
    authorize("ADMIN"),
    createArchive
);


// PATCH /api/archives/:id/restore
router.patch(
    "/:id/restore",
    authenticate,
    authorize("ADMIN"),
    restoreArchive
);


// DELETE /api/archives/:id
router.delete(
    "/:id",
    authenticate,
    authorize("ADMIN"),
    deleteArchive
);


module.exports = router;