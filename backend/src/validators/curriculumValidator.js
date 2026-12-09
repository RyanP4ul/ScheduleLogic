const { z } = require("zod");


// ============================================================
// CREATE CURRICULUM
// ============================================================

const createCurriculumSchema = z.object({

    programId: z.number()
        .int()
        .positive(
            "Program is required"
        ),

    academicPeriodId: z.number()
        .int()
        .positive(
            "Academic period is required"
        ),

    versionName: z.string()
        .trim()
        .min(
            1,
            "Curriculum version name is required"
        )
        .max(
            100,
            "Curriculum version name is too long"
        ),

    schoolYear: z.string()
        .trim()
        .min(
            1,
            "School year is required"
        )
        .max(
            20,
            "School year is too long"
        )

});


// ============================================================
// UPDATE CURRICULUM
// ============================================================

const updateCurriculumSchema = z.object({

    programId: z.number()
        .int()
        .positive()
        .optional(),

    academicPeriodId: z.number()
        .int()
        .positive()
        .optional(),

    versionName: z.string()
        .trim()
        .min(
            1,
            "Curriculum version name is required"
        )
        .max(
            100,
            "Curriculum version name is too long"
        )
        .optional(),

    schoolYear: z.string()
        .trim()
        .min(
            1,
            "School year is required"
        )
        .max(
            20,
            "School year is too long"
        )
        .optional()

});


// ============================================================
// ADD COURSE TO CURRICULUM
// ============================================================

const addCourseToCurriculumSchema = z.object({

    courseId: z.number()
        .int()
        .positive(
            "Course is required"
        ),

    yearLevel: z.number()
        .int()
        .min(
            1,
            "Year level must be at least 1"
        )
        .max(
            6,
            "Year level is too high"
        )
        .nullable()
        .optional(),

    semester: z.enum([
        "FIRST",
        "SECOND",
        "SUMMER"
    ])
        .nullable()
        .optional(),

    track: z.string()
        .trim()
        .max(100, "Track name is too long")
        .nullable()
        .optional(),

    isTrackElective: z.boolean()
        .optional(),

    isElectiveSlot: z.boolean()
        .optional()

}).superRefine((data, ctx) => {
    const hasYear = data.yearLevel !== null && data.yearLevel !== undefined;
    const hasSemester = data.semester !== null && data.semester !== undefined;
    const hasTrack = Boolean(data.track && data.track.trim());

    if (hasYear !== hasSemester) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Year level and semester must both be provided or both omitted"
        });
    }

    if (!hasYear && !hasSemester && !hasTrack) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Either year level & semester or an elective track is required"
        });
    }
});


// ============================================================
// UPDATE CURRICULUM COURSE
// ============================================================

const updateCurriculumCourseSchema = z.object({

    yearLevel: z.number()
        .int()
        .min(
            1,
            "Year level must be at least 1"
        )
        .max(
            6,
            "Year level is too high"
        )
        .nullable()
        .optional(),

    semester: z.enum([
        "FIRST",
        "SECOND",
        "SUMMER"
    ])
        .nullable()
        .optional(),

    track: z.string()
        .trim()
        .max(100, "Track name is too long")
        .nullable()
        .optional(),

    isTrackElective: z.boolean()
        .optional(),

    isElectiveSlot: z.boolean()
        .optional()

})
.refine(
    (data) =>
        data.yearLevel !== undefined ||
        data.semester !== undefined ||
        data.track !== undefined ||
        data.isTrackElective !== undefined ||
        data.isElectiveSlot !== undefined,
    {
        message:
            "At least one field must be provided"
    }
);


module.exports = {
    createCurriculumSchema,
    updateCurriculumSchema,
    addCourseToCurriculumSchema,
    updateCurriculumCourseSchema
};