const express = require("express");

const {
    getBuildings,
    getBuildingById,
    createBuilding,
    updateBuilding,
    deleteBuilding
} = require("../controllers/buildingController");

const authenticate =
    require("../middleware/authenticate");

const authorize =
    require("../middleware/authorize");

const validate =
    require("../middleware/validate");

const {
    createBuildingSchema,
    updateBuildingSchema
} = require("../validators/buildingValidator");

const router =
    express.Router();


// ============================================================
// AUTHENTICATION
// ============================================================

router.use(authenticate);


// ============================================================
// ADMIN ONLY
// ============================================================

router.use(
    authorize("ADMIN")
);


// ============================================================
// BUILDING ROUTES
// ============================================================

router.get(
    "/",
    getBuildings
);

router.get(
    "/:id",
    getBuildingById
);

router.post(
    "/",
    validate(createBuildingSchema),
    createBuilding
);

router.patch(
    "/:id",
    validate(updateBuildingSchema),
    updateBuilding
);

router.delete(
    "/:id",
    deleteBuilding
);


module.exports = router;