const { z } = require("zod");

// ============================================================
// CONSTANTS
// ============================================================

const DAYS = [
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY"
];

const ROLES = [
    "ADMIN",
    "FACULTY",
    "PROGRAM_HEAD"
];

const CLASSIFICATIONS = [
    "FULL_TIME",
    "PART_TIME"
];

// ============================================================
// TIME VALIDATION
// ============================================================

const timeRegex =
    /^([01]\d|2[0-3]):([0-5]\d)$/;

// ============================================================
// FACULTY AVAILABILITY
// ============================================================

const availabilityItemSchema = z
    .object({

        day: z.enum(DAYS),

        available: z.boolean(),

        startTime: z
            .string()
            .optional()
            .or(z.literal("")),

        endTime: z
            .string()
            .optional()
            .or(z.literal(""))

    })
    .superRefine((item, ctx) => {

        // ----------------------------------------------------
        // UNAVAILABLE DAY
        // ----------------------------------------------------

        if (!item.available) {
            return;
        }

        // ----------------------------------------------------
        // START TIME
        // ----------------------------------------------------

        if (!item.startTime) {

            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ["startTime"],
                message:
                    "Start time is required"
            });

        } else if (
            !timeRegex.test(item.startTime)
        ) {

            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ["startTime"],
                message:
                    "Time must use HH:mm format"
            });

        }

        // ----------------------------------------------------
        // END TIME
        // ----------------------------------------------------

        if (!item.endTime) {

            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ["endTime"],
                message:
                    "End time is required"
            });

        } else if (
            !timeRegex.test(item.endTime)
        ) {

            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ["endTime"],
                message:
                    "Time must use HH:mm format"
            });

        }

        // ----------------------------------------------------
        // TIME RANGE
        // ----------------------------------------------------

        if (
            item.startTime &&
            item.endTime &&
            timeRegex.test(item.startTime) &&
            timeRegex.test(item.endTime)
        ) {

            if (
                item.startTime >= item.endTime
            ) {

                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ["endTime"],
                    message:
                        "End time must be later than start time"
                });

            }

        }

    });

// ============================================================
// AVAILABILITY ARRAY
// ============================================================

const availabilitySchema = z
    .array(availabilityItemSchema)
    .optional()
    .superRefine((items, ctx) => {

        if (!items) {
            return;
        }

        // ----------------------------------------------------
        // ONLY CHECK AVAILABLE DAYS
        // ----------------------------------------------------

        const days = items
            .filter(
                (item) => item.available
            )
            .map(
                (item) => item.day
            );

        // ----------------------------------------------------
        // DUPLICATE DAYS
        // ----------------------------------------------------

        const uniqueDays =
            new Set(days);

        if (
            uniqueDays.size !==
            days.length
        ) {

            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message:
                    "Each available day can only be specified once",
                path: ["availability"]
            });

        }

    });

// ============================================================
// CREATE USER
// ============================================================

const createUserSchema = z.object({

    name: z
        .string()
        .trim()
        .min(
            1,
            "Name is required"
        )
        .max(
            100,
            "Name is too long"
        ),

    email: z
        .string()
        .trim()
        .email(
            "Invalid email address"
        )
        .max(
            150,
            "Email is too long"
        ),

    password: z
        .string()
        .min(
            8,
            "Password must be at least 8 characters long"
        ),

    role: z.enum(ROLES),

    department: z
        .string()
        .trim()
        .max(
            150,
            "Department is too long"
        )
        .optional()
        .nullable(),

    programId: z
        .number()
        .int()
        .positive(
            "Program ID must be a positive number"
        )
        .optional()
        .nullable(),

    classification: z
        .enum(CLASSIFICATIONS)
        .optional(),

    availability:
        availabilitySchema

});

// ============================================================
// UPDATE USER
// ============================================================

const updateUserSchema = z.object({

    name: z
        .string()
        .trim()
        .min(
            1,
            "Name is required"
        )
        .max(
            100,
            "Name is too long"
        )
        .optional(),

    email: z
        .string()
        .trim()
        .email(
            "Invalid email address"
        )
        .max(
            150,
            "Email is too long"
        )
        .optional(),

    password: z
        .string()
        .min(
            8,
            "Password must be at least 8 characters long"
        )
        .optional(),

    role: z
        .enum(ROLES)
        .optional(),

    department: z
        .string()
        .trim()
        .max(
            150,
            "Department is too long"
        )
        .optional()
        .nullable(),

    programId: z
        .number()
        .int()
        .positive(
            "Program ID must be a positive number"
        )
        .optional()
        .nullable(),

    classification: z
        .enum(CLASSIFICATIONS)
        .optional(),

    availability:
        availabilitySchema

});

// ============================================================
// EXPORTS
// ============================================================

module.exports = {
    createUserSchema,
    updateUserSchema
};