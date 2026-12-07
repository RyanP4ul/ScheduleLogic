const express = require("express");

const {
    getAllAuditLogs,
    getSingleAuditLog
} = require("../controllers/auditLogController");

const authenticate = require("../middleware/authenticate");
const authorize = require("../middleware/authorize");

const router = express.Router();

router.get(
    "/",
    authenticate,
    authorize("ADMIN"),
    getAllAuditLogs
);

router.get(
    "/:id",
    authenticate,
    authorize("ADMIN"),
    getSingleAuditLog
);

module.exports = router;