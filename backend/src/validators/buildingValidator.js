const { z } = require("zod");


// ============================================================
// CREATE BUILDING
// ============================================================

const createBuildingSchema = z.object({

    name: z.string()
        .trim()
        .min(1, "Building name is required")
        .max(100, "Building name is too long"),

    otherName: z.string()
        .trim()
        .max(100, "Other building name is too long")
        .optional()
        .nullable(),

    floors: z.number()
        .int()
        .positive("Floors must be greater than zero")
        .max(100, "Number of floors is invalid"),

    lanReady: z.boolean()
        .optional()
        .default(false)

});


// ============================================================
// UPDATE BUILDING
// ============================================================

const updateBuildingSchema =
    createBuildingSchema.partial();


module.exports = {
    createBuildingSchema,
    updateBuildingSchema
};