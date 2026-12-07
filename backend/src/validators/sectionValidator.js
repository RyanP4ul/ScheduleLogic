const { z } = require("zod");

const sectionStatuses = [
    "ACTIVE",
    "ARCHIVED"
];


// ============================================================
// CREATE SECTION
// ============================================================

const createSectionSchema = z.object({

    name: z.string()
        .trim()
        .min(1, "Section name is required")
        .max(50, "Section name is too long"),

    yearLevel: z.number()
        .int()
        .min(1, "Year level must be at least 1")
        .max(6, "Year level is invalid"),

    programId: z.number()
        .int()
        .positive("Program is required"),

    curriculumId: z.number()
        .int()
        .positive("Curriculum is required"),

    academicPeriodId: z.number()
        .int()
        .positive("Academic period is required"),

    status: z.enum(sectionStatuses)
        .optional()

});


// ============================================================
// UPDATE SECTION
// ============================================================

const updateSectionSchema = z.object({

    name: z.string()
        .trim()
        .min(1, "Section name is required")
        .max(50, "Section name is too long")
        .optional(),

    yearLevel: z.number()
        .int()
        .min(1, "Year level is invalid")
        .max(6, "Year level is invalid")
        .optional(),

    programId: z.number()
        .int()
        .positive("Program is required")
        .optional(),

    curriculumId: z.number()
        .int()
        .positive("Curriculum is required")
        .optional(),

    academicPeriodId: z.number()
        .int()
        .positive("Academic period is required")
        .optional(),

    status: z.enum(sectionStatuses)
        .optional()

});


module.exports = {

    createSectionSchema,

    updateSectionSchema

};