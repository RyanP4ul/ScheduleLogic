const express =
    require("express");

const {
    getSchedules,
    getScheduleById,
    createSchedule,
    updateSchedule,
    deleteSchedule,
    generateSchedules,
    confirmSchedules
} = require("../controllers/scheduleController");

const authenticate =
    require("../middleware/authenticate");

const authorize =
    require("../middleware/authorize");

const validate =
    require("../middleware/validate");

const {
    createScheduleSchema,
    updateScheduleSchema,
    generateScheduleSchema,
    confirmScheduleSchema
} = require("../validators/scheduleValidator");

const router =
    express.Router();

router.use(
    authenticate
);

router.use(
    authorize(
        "ADMIN",
        "PROGRAM_HEAD"
    )
);

router.get(
    "/",
    getSchedules
);

router.post(
    "/generate",
    validate(generateScheduleSchema),
    generateSchedules
);

router.post(
    "/confirm",
    validate(confirmScheduleSchema),
    confirmSchedules
);

router.get(
    "/:id",
    getScheduleById
);

router.post(
    "/",
    validate(createScheduleSchema),
    createSchedule
);

router.patch(
    "/:id",
    validate(updateScheduleSchema),
    updateSchedule
);

router.delete(
    "/:id",
    deleteSchedule
);

module.exports = router;