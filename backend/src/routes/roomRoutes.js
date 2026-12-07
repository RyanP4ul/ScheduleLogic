const express = require("express");

const {
    getRooms,
    getRoomById,
    createRoom,
    updateRoom,
    deleteRoom
} = require("../controllers/roomController");

const authenticate =
    require("../middleware/authenticate");

const authorize =
    require("../middleware/authorize");

const validate =
    require("../middleware/validate");

const {
    createRoomSchema,
    updateRoomSchema
} = require("../validators/roomValidator");

const router =
    express.Router();


// ============================================================
// AUTHENTICATION
// ============================================================

router.use(authenticate);


// ============================================================
// VIEW ACCESS
// ============================================================

router.get(
    "/",
    authorize("ADMIN", "PROGRAM_HEAD"),
    getRooms
);

router.get(
    "/:id",
    authorize("ADMIN", "PROGRAM_HEAD"),
    getRoomById
);


// ============================================================
// ADMIN MANAGEMENT
// ============================================================

router.post(
    "/",
    authorize("ADMIN"),
    validate(createRoomSchema),
    createRoom
);

router.patch(
    "/:id",
    authorize("ADMIN"),
    validate(updateRoomSchema),
    updateRoom
);

router.delete(
    "/:id",
    authorize("ADMIN"),
    deleteRoom
);


module.exports = router;