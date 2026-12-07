
const express = require("express");

const {
    getSettings,
    updateSettings,
    getBrandingSettings,
} = require("../controllers/settingsController");

const authenticate = require("../middleware/authenticate");
const authorize = require("../middleware/authorize");

const router = express.Router();

router.use(authenticate);

router.get("/branding", getBrandingSettings);

router.use(authorize("ADMIN"));

router.get("/", getSettings);
router.put("/", updateSettings);

module.exports = router;
