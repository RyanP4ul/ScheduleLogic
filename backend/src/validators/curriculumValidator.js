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
        ),

    semester: z.enum([
        "FIRST",
        "SECOND",
        "SUMMER"
    ])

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
        .optional(),

    semester: z.enum([
        "FIRST",
        "SECOND",
        "SUMMER"
    ]).optional()

})
.refine(
    (data) =>
        data.yearLevel !== undefined ||
        data.semester !== undefined,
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