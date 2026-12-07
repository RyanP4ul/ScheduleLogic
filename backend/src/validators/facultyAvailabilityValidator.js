const { z } = require("zod");


// ============================================================
// TIME VALIDATION
// ============================================================

const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;


// ============================================================
// CREATE FACULTY AVAILABILITY
// ============================================================

const createFacultyAvailabilitySchema = z.object({

    day: z.enum([
        "MONDAY",
        "TUESDAY",
        "WEDNESDAY",
        "THURSDAY",
        "FRIDAY",
        "SATURDAY"
    ]),

    startTime: z.string()
        .regex(
            timeRegex,
            "Start time must be in HH:mm format"
        ),

    endTime: z.string()
        .regex(
            timeRegex,
            "End time must be in HH:mm format"
        )

}).refine(

    (data) => data.startTime < data.endTime,

    {
        message: "End time must be later than start time",
        path: ["endTime"]
    }

);


// ============================================================
// UPDATE FACULTY AVAILABILITY
// ============================================================

const updateFacultyAvailabilitySchema = z.object({

    day: z.enum([
        "MONDAY",
        "TUESDAY",
        "WEDNESDAY",
        "THURSDAY",
        "FRIDAY",
        "SATURDAY"
    ]).optional(),

    startTime: z.string()
        .regex(
            timeRegex,
            "Start time must be in HH:mm format"
        )
        .optional(),

    endTime: z.string()
        .regex(
            timeRegex,
            "End time must be in HH:mm format"
        )
        .optional()

}).refine(

    (data) => {

        if (
            data.startTime !== undefined &&
            data.endTime !== undefined
        ) {
            return data.startTime < data.endTime;
        }

        return true;
    },

    {
        message: "End time must be later than start time",
        path: ["endTime"]
    }

);


module.exports = {
    createFacultyAvailabilitySchema,
    updateFacultyAvailabilitySchema
};