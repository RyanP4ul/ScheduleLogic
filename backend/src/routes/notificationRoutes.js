
const express = require("express");

const {
    getNotifications,
    acknowledgeNotification
} = require("../controllers/notificationController");

const authenticate = require("../middleware/authenticate");
const authorize = require("../middleware/authorize");

const router = express.Router();

router.use(authenticate);
router.use(authorize("ADMIN"));

router.get("/", getNotifications);

router.patch("/:id/acknowledge", acknowledgeNotification);

module.exports = router;
