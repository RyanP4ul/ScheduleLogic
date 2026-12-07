const { z } = require("zod");

// ============================================================
// ENUMS
// ============================================================

const semesterEnum = z.enum([
    "FIRST",
    "SECOND",
    "SUMMER"
]);

const dayEnum = z.enum([
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY"
]);

const componentEnum = z.enum([
    "LECTURE",
    "LABORATORY",
    "LECTURE_AND_LAB"
]);

// ============================================================
// TIME VALIDATION
// ============================================================

const timeRegex = z
    .string()
    .regex(
        /^([01]\d|2[0-3]):[0-5]\d$/,
        "Time must be in HH:MM format"
    );

const timeToMinutes = (time) => {

    const [
        hours,
        minutes
    ] = time.split(":").map(Number);

    return (
        hours * 60 +
        minutes
    );
};

// ============================================================
// TIME RANGE VALIDATION
// ============================================================

const validateTimeRange = (
    data,
    ctx
) => {

    if (
        data.startTime === undefined ||
        data.endTime === undefined
    ) {
        return;
    }

    if (
        timeToMinutes(data.startTime) >=
        timeToMinutes(data.endTime)
    ) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["endTime"],
            message:
                "Start time must be before end time"
        });
    }
};

// ============================================================
// CREATE SCHEDULE
// ============================================================

const createScheduleSchema =
    z.object({

        courseId:
            z.number()
                .int()
                .positive(),

        facultyId:
            z.number()
                .int()
                .positive(),

        sectionId:
            z.number()
                .int()
                .positive(),

        sectionIds:
            z.array(
                z.number()
                    .int()
                    .positive()
            )
                .min(1)
                .optional(),

        roomId:
            z.number()
                .int()
                .positive(),

        semester:
            semesterEnum,

        component:
            componentEnum,

        day:
            dayEnum,

        startTime:
            timeRegex,

        endTime:
            timeRegex

    })
        .superRefine(
            validateTimeRange
        );

// ============================================================
// UPDATE SCHEDULE
// ============================================================

const updateScheduleSchema = z
    .object({
        courseId: z.number().int().positive().optional(),
        facultyId: z.number().int().positive().optional(),
        sectionId: z.number().int().positive().optional(),
        sectionIds: z.array(
            z.number().int().positive()
        ).min(1).optional(),
        roomId: z.number().int().positive().optional(),
        semester: semesterEnum.optional(),
        component: componentEnum.optional(),
        day: dayEnum.optional(),
        startTime: timeRegex.optional(),
        endTime: timeRegex.optional()
    })
    .refine(
        (data) => Object.keys(data).length > 0,
        {
            message: "At least one schedule field must be provided"
        }
    );

// ============================================================
// GENERATE SCHEDULE
// ============================================================

const generateScheduleSchema =
    z.object({

        programId:
            z.number()
                .int()
                .positive(),

        semester:
            semesterEnum

    });

// ============================================================
// CONFIRM SCHEDULE ITEM
// ============================================================

const confirmScheduleItemSchema =
    z.object({

        courseId:
            z.number()
                .int()
                .positive(),

        facultyId:
            z.number()
                .int()
                .positive(),

        sectionId:
            z.number()
                .int()
                .positive(),

        roomId:
            z.number()
                .int()
                .positive(),

        semester:
            semesterEnum,
            
        component:
            componentEnum,

        day:
            dayEnum,

        startTime:
            timeRegex,

        endTime:
            timeRegex

    })
        .superRefine(
            validateTimeRange
        );

// ============================================================
// CONFIRM SCHEDULES
// ============================================================

const confirmScheduleSchema =
    z.object({

        programId:
            z.number()
                .int()
                .positive(),

        semester:
            semesterEnum,

        schedules:
            z.array(
                confirmScheduleItemSchema
            )
                .min(
                    1,
                    "At least one schedule is required"
                )

    });

// ============================================================
// EXPORTS
// ============================================================

module.exports = {

    createScheduleSchema,

    updateScheduleSchema,

    generateScheduleSchema,

    confirmScheduleSchema,

    timeToMinutes

};