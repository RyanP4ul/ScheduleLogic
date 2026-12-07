const { z } = require("zod");

const departmentSchema = z.enum([
    "ICT and Engineering",
    "Business Management",
    "General Education",
    "Criminology",
    "TMHM"
]);

const createProgramSchema = z.object({

    name: z.string()
        .trim()
        .min(1, "Program name is required"),

    code: z.string()
        .trim()
        .min(1, "Program code is required")
        .max(20, "Program code is too long"),

    department: departmentSchema

});

const updateProgramSchema = z.object({

    name: z.string()
        .trim()
        .min(1, "Program name is required")
        .optional(),

    code: z.string()
        .trim()
        .min(1, "Program code is required")
        .max(20, "Program code is too long")
        .optional(),

    department: departmentSchema.optional()

});

module.exports = {
    createProgramSchema,
    updateProgramSchema
};