const { z } = require("zod");

/* ============================================================
   CREATE ACADEMIC PERIOD VALIDATION
   ============================================================ */

const createAcademicPeriodSchema = z.object({

    schoolYear: z
        .string()
        .trim()
        .min(
            1,
            "School year is required"
        )
        .max(
            20,
            "School year is too long"
        ),

    semester: z.enum(
        [
            "FIRST",
            "SECOND",
            "SUMMER"
        ],
        {
            message:
                "Invalid semester"
        }
    ),

    remarks: z
        .string()
        .trim()
        .max(
            255,
            "Remarks are too long"
        )
        .optional()

});


module.exports = {
    createAcademicPeriodSchema
};