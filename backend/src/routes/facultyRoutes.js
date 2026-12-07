const express = require("express");

const {
    getFaculty,
    getFacultyById,
    getFacultySchedules
} = require("../controllers/facultyController");

const authenticate = require("../middleware/authenticate");
const authorize = require("../middleware/authorize");

const router = express.Router();

router.use(authenticate);

router.use(
    authorize("ADMIN", "PROGRAM_HEAD", "FACULTY")
);

router.get("/", getFaculty);

router.get("/:id/schedules", getFacultySchedules);

router.get("/:id", getFacultyById);

module.exports = router;