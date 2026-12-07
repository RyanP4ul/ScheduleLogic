const { z } = require("zod");


// ============================================================
// VALID DEPARTMENTS
// ============================================================

const departmentSchema = z.enum([
    "ICT AND ENGINEERING",
    "BUSINESS MANAGEMENT",
    "GENERAL EDUCATION",
    "CRIMINOLOGY",
    "TMHM"
]);

// ============================================================
// CURRICULUM ASSIGNMENT
// ============================================================

const curriculumAssignmentSchema = z.object({

    curriculumId: z.number()
        .int()
        .positive("Curriculum is required"),

    yearLevel: z.number()
        .int()
        .min(1, "Year level must be at least 1")
        .max(6, "Year level cannot exceed 6"),

    semester: z.enum([
        "FIRST",
        "SECOND",
        "SUMMER"
    ])

});

// ============================================================
// CREATE COURSE
// ============================================================

const createCourseSchema = z.object({

    code: z.string()
        .trim()
        .min(1, "Course code is required")
        .max(30, "Course code is too long"),

    name: z.string()
        .trim()
        .min(1, "Course name is required")
        .max(100, "Course name is too long"),

    department: departmentSchema,

    curriculumAssignments: z.array(
        curriculumAssignmentSchema
    )
        .min(1, "At least one curriculum is required")
        .superRefine((assignments, ctx) => {

            const curriculumIds = assignments.map(
                assignment => assignment.curriculumId
            );

            if (new Set(curriculumIds).size !== curriculumIds.length) {

                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: "A curriculum cannot be assigned more than once"
                });

            }

        }),

    category: z.enum([

        "MAJOR",
        "GE",
        "OTHER"

    ]).default("MAJOR"),

    lectureHours: z.number()
        .int()
        .min(
            0,
            "Lecture hours cannot be negative"
        ),

    laboratoryHours: z.number()
        .int()
        .min(
            0,
            "Laboratory hours cannot be negative"
        ),

    units: z.number()
        .int()
        .positive(
            "Total units must be greater than 0"
        ),

    prerequisiteIds: z.array(

        z.number()
            .int()
            .positive()

    ).default([])

});



// ============================================================
// UPDATE COURSE
// ============================================================

const updateCourseSchema = z.object({

    code: z.string()
        .trim()
        .min(1, "Course code is required")
        .max(30, "Course code is too long")
        .optional(),

    name: z.string()
        .trim()
        .min(1, "Course name is required")
        .max(100, "Course name is too long")
        .optional(),

    department: departmentSchema.optional(),

    curriculumAssignments: z.array(
        curriculumAssignmentSchema
    )
        .min(1, "At least one curriculum is required")
        .superRefine((assignments, ctx) => {

            const curriculumIds = assignments.map(
                assignment => assignment.curriculumId
            );

            if (new Set(curriculumIds).size !== curriculumIds.length) {

                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: "A curriculum cannot be assigned more than once"
                });

            }

        })
        .optional(),

    category: z.enum([

        "MAJOR",
        "GE",
        "OTHER"

    ]).optional(),

    lectureHours: z.number()
        .int()
        .min(
            0,
            "Lecture hours cannot be negative"
        )
        .optional(),

    laboratoryHours: z.number()
        .int()
        .min(
            0,
            "Laboratory hours cannot be negative"
        )
        .optional(),

    units: z.number()
        .int()
        .positive(
            "Total units must be greater than 0"
        )
        .optional(),

    prerequisiteIds: z.array(

        z.number()
            .int()
            .positive()

    ).optional()

});



module.exports = {

    createCourseSchema,
    updateCourseSchema

};