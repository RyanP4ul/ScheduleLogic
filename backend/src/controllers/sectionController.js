const prisma = require("../config/prisma");
const { Prisma } = require("@prisma/client");


// ============================================================
// COMMON SECTION INCLUDE
// ============================================================

const sectionInclude = {

    program: true,

    curriculum: {
        include: {
            academicPeriod: true
        }
    },

    academicPeriod: true,

    _count: {
        select: {
            schedules: true
        }
    }

};


// ============================================================
// GET ALL ACTIVE SECTIONS
// ============================================================

const getSections = async (req, res) => {

    try {

        const where = {};


        // ----------------------------------------------------
        // PROGRAM HEAD CAN ONLY SEE THEIR OWN PROGRAM
        // ----------------------------------------------------

        if (req.user?.role === "PROGRAM_HEAD") {

            if (!req.user.programId) {

                return res.status(403).json({
                    message:
                        "Program Head is not assigned to a program"
                });

            }

            where.programId =
                Number(req.user.programId);

        }


        const sections =
            await prisma.section.findMany({

                where,

                include: sectionInclude,

                orderBy: [
                    {
                        academicPeriod: {
                            schoolYear: "desc"
                        }
                    },
                    {
                        id: "asc"
                    }
                ]

            });


        res.status(200).json(sections);

    } catch (error) {

        console.error(
            "Get sections error:",
            error
        );

        res.status(500).json({
            message: "Failed to get sections"
        });

    }

};


// ============================================================
// GET SECTION BY ID
// ============================================================

const getSectionById = async (req, res) => {

    try {

        const id =
            Number(req.params.id);

        if (Number.isNaN(id)) {

            return res.status(400).json({
                message: "Invalid section ID"
            });

        }


        const section =
            await prisma.section.findUnique({

                where: {
                    id
                },

                include: {

                    program: true,

                    academicPeriod: true,

                    curriculum: {
                        include: {

                            academicPeriod: true,

                            curriculumCourses: {

                                include: {
                                    course: true
                                },

                                orderBy: [
                                    {
                                        yearLevel: "asc"
                                    },
                                    {
                                        semester: "asc"
                                    }
                                ]

                            }

                        }
                    },

                    schedules: {
                        include: {
                            course: true,
                            faculty: true,
                            room: true
                        }
                    },

                    _count: {
                        select: {
                            schedules: true
                        }
                    }

                }

            });


        if (!section) {

            return res.status(404).json({
                message: "Section not found"
            });

        }


        // ----------------------------------------------------
        // PROGRAM HEAD CAN ONLY VIEW THEIR OWN PROGRAM
        // ----------------------------------------------------

        if (
            req.user?.role === "PROGRAM_HEAD" &&
            Number(req.user.programId) !== section.programId
        ) {

            return res.status(403).json({
                message:
                    "You do not have access to this section"
            });

        }

        section.subjects = section.curriculum?.curriculumCourses?.map(
            (curriculumCourse) => curriculumCourse.course
        ) || [];


        res.status(200).json(section);

    } catch (error) {

        console.error(
            "Get section error:",
            error
        );

        res.status(500).json({
            message: "Failed to get section"
        });

    }

};


// ============================================================
// CREATE SECTION
// ============================================================

const createSection = async (req, res) => {

    try {

        const {
            name,
            yearLevel,
            programId,
            curriculumId,
            academicPeriodId,
            status
        } = req.body;

        const numericProgramId =
            Number(programId);

        const numericCurriculumId =
            Number(curriculumId);

        const numericAcademicPeriodId =
            Number(academicPeriodId);

        const numericYearLevel =
            Number(yearLevel);

        if (!name || !name.trim()) {

            return res.status(400).json({
                message: "Section name is required"
            });

        }


        // ----------------------------------------------------
        // CHECK PROGRAM
        // ----------------------------------------------------

        const program =
            await prisma.program.findUnique({

                where: {
                    id: numericProgramId
                }

            });


        if (!program) {

            return res.status(404).json({
                message: "Program not found"
            });

        }


        if (program.status === "ARCHIVED") {

            return res.status(400).json({
                message:
                    "Cannot create a section under an archived program"
            });

        }


        // ----------------------------------------------------
        // CHECK ACADEMIC PERIOD
        // ----------------------------------------------------

        const academicPeriod =
            await prisma.academicPeriod.findUnique({

                where: {
                    id: numericAcademicPeriodId
                }

            });


        if (!academicPeriod) {

            return res.status(404).json({
                message: "Academic period not found"
            });

        }


        if (
            academicPeriod.status !== "ACTIVE"
        ) {

            return res.status(400).json({
                message:
                    "Cannot create a section under an archived academic period"
            });

        }


        // ----------------------------------------------------
        // CHECK CURRICULUM
        // ----------------------------------------------------

        const curriculum =
            await prisma.curriculum.findUnique({

                where: {
                    id: numericCurriculumId
                },

                include: {
                    academicPeriod: true
                }

            });


        if (!curriculum) {

            return res.status(404).json({
                message: "Curriculum not found"
            });

        }


        // ----------------------------------------------------
        // CURRICULUM MUST BELONG TO PROGRAM
        // ----------------------------------------------------

        if (
            curriculum.programId !==
            numericProgramId
        ) {

            return res.status(400).json({
                message:
                    "Selected curriculum does not belong to the selected program"
            });

        }


        // ----------------------------------------------------
        // CURRICULUM MUST BELONG TO ACADEMIC PERIOD
        // ----------------------------------------------------

        if (
            curriculum.academicPeriodId !==
            numericAcademicPeriodId
        ) {

            return res.status(400).json({
                message:
                    "Selected curriculum does not belong to the selected academic period"
            });

        }


        // ----------------------------------------------------
        // CURRICULUM ACADEMIC PERIOD MUST BE ACTIVE
        // ----------------------------------------------------

        if (
            curriculum.academicPeriod &&
            curriculum.academicPeriod.status !== "ACTIVE"
        ) {

            return res.status(400).json({
                message:
                    "Cannot create a section under an archived academic period"
            });

        }


        // ----------------------------------------------------
        // YEAR LEVEL MUST EXIST IN CURRICULUM
        // ----------------------------------------------------

        const curriculumYearLevel =
            await prisma.curriculumCourse.findFirst({

                where: {

                    curriculumId:
                        numericCurriculumId,

                    yearLevel:
                        numericYearLevel

                }

            });


        if (!curriculumYearLevel) {

            return res.status(400).json({
                message:
                    "Selected year level is not available in the selected curriculum"
            });

        }


        // ----------------------------------------------------
        // CHECK DUPLICATE SECTION NAME
        // ----------------------------------------------------
        // Section names are unique WITHIN an academic period.
        // ----------------------------------------------------

        const normalizedName =
            name.trim();

        const existingSection =
            await prisma.section.findFirst({

                where: {

                    name:
                        normalizedName,

                    academicPeriodId:
                        numericAcademicPeriodId

                }

            });


        if (existingSection) {

            return res.status(409).json({
                message:
                    "Section name is already registered for this academic period"
            });

        }

        // ----------------------------------------------------
        // CREATE SECTION
        // ----------------------------------------------------

        const section =
            await prisma.section.create({

                data: {

                    name:
                        normalizedName,

                    yearLevel:
                        numericYearLevel,

                    programId:
                        numericProgramId,

                    curriculumId:
                        numericCurriculumId,

                    academicPeriodId:
                        numericAcademicPeriodId,

                    status:
                        status || "ACTIVE"

                },

                include: sectionInclude

            });


        res.status(201).json(section);

    } catch (error) {

        console.error(
            "Create section error:",
            error
        );


        if (
            error instanceof
            Prisma.PrismaClientKnownRequestError &&
            error.code === "P2002"
        ) {

            return res.status(409).json({
                message:
                    "Section name is already registered for this academic period"
            });
        }


        res.status(500).json({
            message: "Failed to create section"
        });

    }

};


// ============================================================
// UPDATE SECTION
// ============================================================

const updateSection = async (req, res) => {

    try {

        const id =
            Number(req.params.id);

        if (Number.isNaN(id)) {

            return res.status(400).json({
                message: "Invalid section ID"
            });

        }


        // ----------------------------------------------------
        // FIND EXISTING SECTION
        // ----------------------------------------------------

        const existing =
            await prisma.section.findUnique({

                where: {
                    id
                }

            });


        if (!existing) {

            return res.status(404).json({
                message: "Section not found"
            });

        }


        const {
            name,
            yearLevel,
            programId,
            curriculumId,
            academicPeriodId,
            status
        } = req.body;


        const data = {};


        // ----------------------------------------------------
        // BASIC FIELDS
        // ----------------------------------------------------

        if (name !== undefined) {

            data.name =
                name.trim();

        }


        if (yearLevel !== undefined) {

            data.yearLevel =
                Number(yearLevel);

        }


        // ----------------------------------------------------
        // DETERMINE FINAL VALUES
        // ----------------------------------------------------

        const finalProgramId =
            programId !== undefined
                ? Number(programId)
                : existing.programId;


        const finalCurriculumId =
            curriculumId !== undefined
                ? Number(curriculumId)
                : existing.curriculumId;


        const finalAcademicPeriodId =
            academicPeriodId !== undefined
                ? Number(academicPeriodId)
                : existing.academicPeriodId;


        const finalYearLevel =
            yearLevel !== undefined
                ? Number(yearLevel)
                : existing.yearLevel;


        // ----------------------------------------------------
        // CHECK PROGRAM
        // ----------------------------------------------------

        const program =
            await prisma.program.findUnique({

                where: {
                    id: finalProgramId
                }

            });


        if (!program) {

            return res.status(404).json({
                message: "Program not found"
            });

        }


        if (
            program.status === "ARCHIVED"
        ) {

            return res.status(400).json({
                message:
                    "Cannot assign a section to an archived program"
            });

        }


        // ----------------------------------------------------
        // CHECK ACADEMIC PERIOD
        // ----------------------------------------------------

        const academicPeriod =
            await prisma.academicPeriod.findUnique({

                where: {
                    id: finalAcademicPeriodId
                }

            });


        if (!academicPeriod) {

            return res.status(404).json({
                message: "Academic period not found"
            });

        }


        if (
            academicPeriod.status !== "ACTIVE"
        ) {

            return res.status(400).json({
                message:
                    "Cannot assign a section to an archived academic period"
            });

        }


        // ----------------------------------------------------
        // CHECK CURRICULUM
        // ----------------------------------------------------

        const curriculum =
            await prisma.curriculum.findUnique({

                where: {
                    id: finalCurriculumId
                },

                include: {
                    academicPeriod: true
                }

            });


        if (!curriculum) {

            return res.status(404).json({
                message: "Curriculum not found"
            });

        }


        // ----------------------------------------------------
        // CHECK PROGRAM / CURRICULUM MATCH
        // ----------------------------------------------------

        if (
            curriculum.programId !==
            finalProgramId
        ) {

            return res.status(400).json({
                message:
                    "Selected curriculum does not belong to the selected program"
            });

        }


        // ----------------------------------------------------
        // CHECK CURRICULUM / ACADEMIC PERIOD MATCH
        // ----------------------------------------------------

        if (
            curriculum.academicPeriodId !==
            finalAcademicPeriodId
        ) {

            return res.status(400).json({
                message:
                    "Selected curriculum does not belong to the selected academic period"
            });

        }


        // ----------------------------------------------------
        // CHECK CURRICULUM ACADEMIC PERIOD STATUS
        // ----------------------------------------------------

        if (
            curriculum.academicPeriod &&
            curriculum.academicPeriod.status !== "ACTIVE"
        ) {

            return res.status(400).json({
                message:
                    "Cannot assign a section to an archived academic period"
            });

        }


        // ----------------------------------------------------
        // CHECK YEAR LEVEL
        // ----------------------------------------------------

        const curriculumYearLevel =
            await prisma.curriculumCourse.findFirst({

                where: {

                    curriculumId:
                        finalCurriculumId,

                    yearLevel:
                        finalYearLevel

                }

            });


        if (!curriculumYearLevel) {

            return res.status(400).json({
                message:
                    "Selected year level is not available in the selected curriculum"
            });

        }

        // ----------------------------------------------------
        // CHECK DUPLICATE SECTION NAME
        // ----------------------------------------------------

        const finalName =
            name !== undefined
                ? name.trim()
                : existing.name;


        const duplicate =
            await prisma.section.findFirst({

                where: {

                    name:
                        finalName,

                    academicPeriodId:
                        finalAcademicPeriodId,

                    NOT: {
                        id
                    }

                }

            });


        if (duplicate) {

            return res.status(409).json({
                message:
                    "Section name is already registered for this academic period"
            });

        }

        // ----------------------------------------------------
        // APPLY RELATION CHANGES
        // ----------------------------------------------------

        if (
            programId !== undefined
        ) {

            data.programId =
                finalProgramId;

        }


        if (
            curriculumId !== undefined
        ) {

            data.curriculumId =
                finalCurriculumId;

        }


        if (
            academicPeriodId !== undefined
        ) {

            data.academicPeriodId =
                finalAcademicPeriodId;

        }


        if (
            status !== undefined
        ) {

            data.status =
                status;

        }


        // ----------------------------------------------------
        // UPDATE
        // ----------------------------------------------------

        const section =
            await prisma.section.update({

                where: {
                    id
                },

                data,

                include: sectionInclude

            });


        res.status(200).json(section);

    } catch (error) {

        console.error(
            "Update section error:",
            error
        );


        if (
            error instanceof
            Prisma.PrismaClientKnownRequestError &&
            error.code === "P2002"
        ) {

            return res.status(409).json({
                message:
                    "Section name is already registered for this academic period"
            });

        }


        res.status(500).json({
            message: "Failed to update section"
        });

    }

};


// ============================================================
// ARCHIVE SECTION
// ============================================================

const archiveSection = async (req, res) => {

    try {

        const id =
            Number(req.params.id);

        if (Number.isNaN(id)) {

            return res.status(400).json({
                message: "Invalid section ID"
            });

        }


        const section =
            await prisma.section.findUnique({

                where: {
                    id
                }

            });


        if (!section) {

            return res.status(404).json({
                message: "Section not found"
            });

        }


        if (
            section.status === "ARCHIVED"
        ) {

            return res.status(400).json({
                message:
                    "Section is already archived"
            });

        }


        const updatedSection =
            await prisma.section.update({

                where: {
                    id
                },

                data: {
                    status: "ARCHIVED"
                },

                include: sectionInclude

            });


        res.status(200).json(updatedSection);

    } catch (error) {

        console.error(
            "Archive section error:",
            error
        );

        res.status(500).json({
            message:
                "Failed to archive section"
        });

    }

};


// ============================================================
// RESTORE SECTION
// ============================================================

const restoreSection = async (req, res) => {

    try {

        const id =
            Number(req.params.id);

        if (Number.isNaN(id)) {

            return res.status(400).json({
                message: "Invalid section ID"
            });

        }


        const section =
            await prisma.section.findUnique({

                where: {
                    id
                },

                include: {

                    curriculum: {
                        include: {
                            academicPeriod: true
                        }
                    },

                    academicPeriod: true

                }

            });


        if (!section) {

            return res.status(404).json({
                message: "Section not found"
            });

        }


        if (
            section.status === "ACTIVE"
        ) {

            return res.status(400).json({
                message:
                    "Section is already active"
            });

        }


        // ----------------------------------------------------
        // CHECK ACADEMIC PERIOD
        // ----------------------------------------------------

        if (
            !section.academicPeriod
        ) {

            return res.status(400).json({
                message:
                    "Cannot restore section without an academic period"
            });

        }


        if (
            section.academicPeriod.status !==
            "ACTIVE"
        ) {

            return res.status(400).json({
                message:
                    "Cannot restore section under an archived academic period"
            });

        }


        // ----------------------------------------------------
        // CHECK CURRICULUM
        // ----------------------------------------------------

        if (!section.curriculum) {

            return res.status(400).json({
                message:
                    "Cannot restore section without a curriculum"
            });

        }


        if (
            section.curriculum.academicPeriodId !==
            section.academicPeriodId
        ) {

            return res.status(400).json({
                message:
                    "Section and curriculum belong to different academic periods"
            });

        }


        // ----------------------------------------------------
        // CHECK PROGRAM
        // ----------------------------------------------------

        const program =
            await prisma.program.findUnique({

                where: {
                    id: section.programId
                }

            });


        if (!program) {

            return res.status(404).json({
                message: "Program not found"
            });

        }


        if (
            program.status === "ARCHIVED"
        ) {

            return res.status(400).json({
                message:
                    "Cannot restore section under an archived program"
            });

        }


        // ----------------------------------------------------
        // CHECK DUPLICATE SECTION NAME
        // ----------------------------------------------------

        const duplicate =
            await prisma.section.findFirst({

                where: {

                    name:
                        section.name,

                    academicPeriodId:
                        section.academicPeriodId,

                    NOT: {
                        id
                    }

                }

            });


        if (duplicate) {

            return res.status(409).json({
                message:
                    "Another section with this name already exists for this academic period"
            });

        }

        // ----------------------------------------------------
        // RESTORE
        // ----------------------------------------------------

        const updatedSection =
            await prisma.section.update({

                where: {
                    id
                },

                data: {
                    status: "ACTIVE"
                },

                include: sectionInclude

            });


        res.status(200).json(updatedSection);

    } catch (error) {

        console.error(
            "Restore section error:",
            error
        );

        res.status(500).json({
            message:
                "Failed to restore section"
        });

    }

};


// ============================================================
// EXPORTS
// ============================================================

module.exports = {

    getSections,

    getSectionById,

    createSection,

    updateSection,

    archiveSection,

    restoreSection

};