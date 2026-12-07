const { z } = require("zod");


// ============================================================
// ROOM CLASSIFICATIONS
// ============================================================

const roomClassifications = [
    "LECTURE_ROOM",
    "COMPUTER_LAB",
    "PHYSICS_ROOM",
    "KITCHEN"
];


// ============================================================
// ROOM STATUSES
// ============================================================

const roomStatuses = [

    "READY",
    "IN_USE",
    "MAINTENANCE",
    "RESERVED"

];


// ============================================================
// CREATE ROOM
// ============================================================

const createRoomSchema = z.object({

    name: z.string()
        .trim()
        .min(1, "Room name is required")
        .max(100, "Room name is too long"),

    classification:
        z.enum(roomClassifications),

    floor: z.number()
        .int()
        .positive("Floor must be greater than zero"),

    buildingId: z.number()
        .int()
        .positive(
            "Building ID must be greater than zero"
        ),

    capacity: z.number()
        .int()
        .positive(
            "Capacity must be greater than zero"
        ),

    status:
        z.enum(roomStatuses)
            .optional()
            .default("READY"),

    hasTelevision: z.boolean().optional().default(false),

    hasProjector: z.boolean().optional().default(false),

    hasProjectorRemote: z.boolean().optional().default(false)

});


// ============================================================
// UPDATE ROOM
// ============================================================

const updateRoomSchema =
    createRoomSchema.partial();


module.exports = {

    createRoomSchema,
    updateRoomSchema

};