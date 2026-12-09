const prisma = require("../config/prisma");
const { Prisma } = require("@prisma/client");


// ============================================================
// PROGRAM INCLUDE
// ============================================================

const curriculumProgramInclude = {
    select: {
        id: true,
        name: true,
        code: true,
        status: true
    }
};


// ============================================================
// ACADEMIC PERIOD INCLUDE
// ============================================================

const curriculumAcademicPeriodInclude = {
    select: {
        id: true,
        schoolYear: true,
        semester: true,
        remarks: true,
        status: true,
        archivedAt: true
    }
};


// ============================================================
// COURSE SELECT
// ============================================================

const curriculumCourseInclude = {
    course: {
        select: {
            id: true,
            code: true,
            name: true,
            category: true,
            lectureHours: true,
            laboratoryHours: true,
            units: true,
            status: true
        }
    }
};


// ============================================================
// COURSE STATS
// ============================================================

const calculateCourseStats = (curriculumCourses) => {
    const courses = curriculumCourses.map(
        (curriculumCourse) =>
            curriculumCourse.course
    );

    return courses.reduce(
        (totals, course) => {
            totals.lectureUnits +=
                course.lectureHours || 0;

            totals.laboratoryUnits +=
                course.laboratoryHours || 0;

            totals.creditUnits +=
                course.units || 0;

            return totals;
        },
        {
            courseCount: courses.length,
            lectureUnits: 0,
            laboratoryUnits: 0,
            creditUnits: 0
        }
    );
};


// ============================================================
// CURRICULUM INCLUDE
// ============================================================

const curriculumInclude = {
    program: curriculumProgramInclude,

    academicPeriod:
        curriculumAcademicPeriodInclude,

    curriculumCourses: {
        include: curriculumCourseInclude,

        orderBy: [
            {
                yearLevel: "asc"
            },
            {
                semester: "asc"
            },
            {
                track: "asc"
            },
            {
                course: {
                    code: "asc"
                }
            }
        ]
    },

    electiveRequirements: {
        include: {
            slotCourse: {
                select: {
                    id: true,
                    code: true,
                    name: true,
                    category: true,
                    units: true,
                    lectureHours: true,
                    laboratoryHours: true
                }
            },
            eligibleCourses: {
                include: {
                    course: {
                        select: {
                            id: true,
                            code: true,
                            name: true,
                            category: true,
                            units: true,
                            lectureHours: true,
                            laboratoryHours: true,
                            status: true
                        }
                    }
                },
                orderBy: [
                    { track: "asc" },
                    { course: { code: "asc" } }
                ]
            }
        },
        orderBy: [
            { yearLevel: "asc" },
            { semester: "asc" },
            { code: "asc" }
        ]
    },

    _count: {
        select: {
            curriculumCourses: true,
            electiveRequirements: true
        }
    }
};


// ============================================================
// GENERATE CURRICULUM DISPLAY ID
// ============================================================
//
// Example:
//
// CUR-0001
// CUR-0002
// CUR-0003
//
// The numeric database ID remains untouched.
// This ID is only for display purposes.
//
// ============================================================

const generateCurriculumDisplayId = async () => {
    const latestCurriculum =
        await prisma.curriculum.findFirst({
            where: {
                displayId: {
                    startsWith: "CUR-"
                }
            },

            orderBy: {
                id: "desc"
            },

            select: {
                displayId: true
            }
        });

    let nextNumber = 1;

    if (latestCurriculum?.displayId) {
        const match =
            latestCurriculum.displayId.match(
                /^CUR-(\d+)$/
            );

        if (match) {
            nextNumber =
                Number(match[1]) + 1;
        }
    }

    return `CUR-${String(nextNumber).padStart(4, "0")}`;
};


// ============================================================
// GET USER PROGRAM ID
// ============================================================

const getUserProgramId = async (req) => {
    const userId = req.user.userId;

    const user =
        await prisma.user.findUnique({
            where: {
                id: userId
            },
            select: {
                programId: true
            }
        });

    if (!user) {
        return {
            error: {
                status: 404,
                message: "User not found"
            }
        };
    }

    if (user.programId === null) {
        return {
            error: {
                status: 400,
                message:
                    "Program Head is not assigned to a program"
            }
        };
    }

    return {
        programId: user.programId
    };
};


// ============================================================
// GET ALL CURRICULUMS
// ============================================================

const getCurriculums = async (req, res) => {
    try {
        const { role } = req.user;

        const where = {
            academicPeriod: {
                status: "ACTIVE"
            }
        };

        // ====================================================
        // PROGRAM HEAD SCOPE
        // ====================================================

        if (role === "PROGRAM_HEAD") {
            const result =
                await getUserProgramId(req);

            if (result.error) {
                return res.status(
                    result.error.status
                ).json({
                    message:
                        result.error.message
                });
            }

            where.programId =
                result.programId;
        }

        // ====================================================
        // GET CURRICULUMS
        // ====================================================

        const curriculums =
            await prisma.curriculum.findMany({
                where,

                include:
                    curriculumInclude,

                orderBy: {
                    id: "asc"
                }
            });

        // ====================================================
        // CALCULATE STATS
        // ====================================================

        const result =
            curriculums.map(
                (curriculum) => ({
                    ...curriculum,

                    courseStats:
                        calculateCourseStats(
                            curriculum.curriculumCourses
                        )
                })
            );

        res.status(200).json(result);

    } catch (error) {
        console.error(
            "Get curriculums error:",
            error
        );

        res.status(500).json({
            message:
                "Failed to get curriculums"
        });
    }
};


// ============================================================
// GET CURRICULUM BY ID
// ============================================================

const getCurriculumById = async (req, res) => {
    try {
        const id =
            Number(req.params.id);

        if (Number.isNaN(id)) {
            return res.status(400).json({
                message:
                    "Invalid curriculum ID"
            });
        }

        const { role } = req.user;

        const where = {
            id,

            academicPeriod: {
                status: "ACTIVE"
            }
        };

        // ====================================================
        // PROGRAM HEAD SCOPE
        // ====================================================

        if (role === "PROGRAM_HEAD") {
            const result =
                await getUserProgramId(req);

            if (result.error) {
                return res.status(
                    result.error.status
                ).json({
                    message:
                        result.error.message
                });
            }

            where.programId =
                result.programId;
        }

        // ====================================================
        // GET CURRICULUM
        // ====================================================

        const curriculum =
            await prisma.curriculum.findFirst({
                where,

                include:
                    curriculumInclude
            });

        if (!curriculum) {
            return res.status(404).json({
                message:
                    "Curriculum not found"
            });
        }

        // ====================================================
        // CALCULATE STATS
        // ====================================================

        const result = {
            ...curriculum,

            courseStats:
                calculateCourseStats(
                    curriculum.curriculumCourses
                )
        };

        res.status(200).json(result);

    } catch (error) {
        console.error(
            "Get curriculum error:",
            error
        );

        res.status(500).json({
            message:
                "Failed to get curriculum"
        });
    }
};


// ============================================================
// CREATE CURRICULUM
// ============================================================

const createCurriculum = async (req, res) => {
    try {
        const {
            programId,
            academicPeriodId,
            versionName,
            schoolYear
        } = req.body;

        // ====================================================
        // CHECK PROGRAM
        // ====================================================

        const program =
            await prisma.program.findUnique({
                where: {
                    id: programId
                },

                select: {
                    id: true,
                    status: true
                }
            });

        if (!program) {
            return res.status(404).json({
                message:
                    "Program not found"
            });
        }

        if (program.status === "ARCHIVED") {
            return res.status(400).json({
                message:
                    "Archived program cannot be used for a curriculum"
            });
        }

        // ====================================================
        // CHECK ACADEMIC PERIOD
        // ====================================================

        const academicPeriod =
            await prisma.academicPeriod.findUnique({
                where: {
                    id: academicPeriodId
                }
            });

        if (!academicPeriod) {
            return res.status(404).json({
                message:
                    "Academic period not found"
            });
        }

        if (academicPeriod.status === "ARCHIVED") {
            return res.status(400).json({
                message:
                    "Archived academic period cannot be used for a curriculum"
            });
        }

        // ====================================================
        // VERIFY SCHOOL YEAR MATCH
        // ====================================================

        if (
            academicPeriod.schoolYear !==
            schoolYear.trim()
        ) {
            return res.status(400).json({
                message:
                    "School year does not match the selected academic period"
            });
        }

        // ====================================================
        // GENERATE DISPLAY ID
        // ====================================================

        const displayId =
            await generateCurriculumDisplayId();

        // ====================================================
        // CREATE CURRICULUM
        // ====================================================

        const curriculum =
            await prisma.curriculum.create({
                data: {
                    displayId,

                    versionName:
                        versionName.trim(),

                    schoolYear:
                        schoolYear.trim(),

                    programId,

                    academicPeriodId
                },

                include:
                    curriculumInclude
            });

        const result = {
            ...curriculum,

            courseStats:
                calculateCourseStats(
                    curriculum.curriculumCourses
                )
        };

        res.status(201).json(result);

    } catch (error) {
        console.error(
            "Create curriculum error:",
            error
        );

        if (
            error instanceof
            Prisma.PrismaClientKnownRequestError
        ) {
            return res.status(400).json({
                message:
                    "Failed to create curriculum"
            });
        }

        res.status(500).json({
            message:
                "Failed to create curriculum"
        });
    }
};


// ============================================================
// UPDATE CURRICULUM
// ============================================================

const updateCurriculum = async (req, res) => {
    try {
        const id =
            Number(req.params.id);

        if (Number.isNaN(id)) {
            return res.status(400).json({
                message:
                    "Invalid curriculum ID"
            });
        }

        // ====================================================
        // CHECK EXISTING
        // ====================================================

        const existing =
            await prisma.curriculum.findUnique({
                where: {
                    id
                },

                include: {
                    academicPeriod: true
                }
            });

        if (!existing) {
            return res.status(404).json({
                message:
                    "Curriculum not found"
            });
        }

        // ====================================================
        // BLOCK ARCHIVED CURRICULUM
        // ====================================================

        if (
            existing.academicPeriod &&
            existing.academicPeriod.status ===
            "ARCHIVED"
        ) {
            return res.status(400).json({
                message:
                    "Archived curriculum cannot be modified"
            });
        }

        const {
            programId,
            academicPeriodId,
            versionName,
            schoolYear
        } = req.body;

        const data = {};

        // ====================================================
        // PROGRAM
        // ====================================================

        if (programId !== undefined) {
            const program =
                await prisma.program.findUnique({
                    where: {
                        id: programId
                    },

                    select: {
                        id: true,
                        status: true
                    }
                });

            if (!program) {
                return res.status(404).json({
                    message:
                        "Program not found"
                });
            }

            if (program.status === "ARCHIVED") {
                return res.status(400).json({
                    message:
                        "Archived program cannot be used"
                });
            }

            data.programId =
                programId;
        }

        // ====================================================
        // CURRICULUM NAME
        // ====================================================

        if (versionName !== undefined) {
            data.versionName =
                versionName.trim();
        }

        // ====================================================
        // ACADEMIC PERIOD
        // ====================================================

        if (academicPeriodId !== undefined) {
            const academicPeriod =
                await prisma.academicPeriod.findUnique({
                    where: {
                        id: academicPeriodId
                    }
                });

            if (!academicPeriod) {
                return res.status(404).json({
                    message:
                        "Academic period not found"
                });
            }

            if (
                academicPeriod.status ===
                "ARCHIVED"
            ) {
                return res.status(400).json({
                    message:
                        "Archived academic period cannot be used"
                });
            }

            data.academicPeriodId =
                academicPeriodId;

            data.schoolYear =
                academicPeriod.schoolYear;

        } else if (schoolYear !== undefined) {

            const newSchoolYear =
                schoolYear.trim();

            if (
                newSchoolYear !==
                existing.schoolYear
            ) {
                return res.status(400).json({
                    message:
                        "Academic period must be selected when changing the school year"
                });
            }

            data.schoolYear =
                newSchoolYear;
        }

        // ====================================================
        // UPDATE
        // ====================================================

        const curriculum =
            await prisma.curriculum.update({
                where: {
                    id
                },

                data,

                include:
                    curriculumInclude
            });

        const result = {
            ...curriculum,

            courseStats:
                calculateCourseStats(
                    curriculum.curriculumCourses
                )
        };

        res.status(200).json(result);

    } catch (error) {
        console.error(
            "Update curriculum error:",
            error
        );

        res.status(500).json({
            message:
                "Failed to update curriculum"
        });
    }
};


// ============================================================
// ADD COURSE TO CURRICULUM
// ============================================================

const addCourseToCurriculum = async (req, res) => {
    try {
        const curriculumId =
            Number(req.params.id);

        const {
            courseId,
            yearLevel,
            semester,
            track,
            isTrackElective,
            isElectiveSlot
        } = req.body;

        if (Number.isNaN(curriculumId)) {
            return res.status(400).json({
                message:
                    "Invalid curriculum ID"
            });
        }

        const curriculum =
            await prisma.curriculum.findUnique({
                where: {
                    id: curriculumId
                },

                include: {
                    academicPeriod: true
                }
            });

        if (!curriculum) {
            return res.status(404).json({
                message:
                    "Curriculum not found"
            });
        }

        if (
            curriculum.academicPeriod &&
            curriculum.academicPeriod.status ===
            "ARCHIVED"
        ) {
            return res.status(400).json({
                message:
                    "Courses cannot be added to an archived curriculum"
            });
        }

        const course =
            await prisma.course.findUnique({
                where: {
                    id: courseId
                },

                select: {
                    id: true,
                    status: true
                }
            });

        if (!course) {
            return res.status(404).json({
                message:
                    "Course not found"
            });
        }

        if (course.status === "ARCHIVED") {
            return res.status(400).json({
                message:
                    "Archived courses cannot be added to a curriculum"
            });
        }

        const existing =
            await prisma.curriculumCourse.findUnique({
                where: {
                    curriculumId_courseId: {
                        curriculumId,
                        courseId
                    }
                }
            });

        if (existing) {
            return res.status(409).json({
                message:
                    "Course is already part of this curriculum"
            });
        }

        const normalizedTrack = track ? track.trim().toUpperCase() : null;

        const curriculumCourse =
            await prisma.curriculumCourse.create({
                data: {
                    curriculumId,
                    courseId,
                    yearLevel: yearLevel ?? null,
                    semester: semester ?? null,
                    track: normalizedTrack,
                    isTrackElective: Boolean(isTrackElective ?? normalizedTrack),
                    isElectiveSlot: Boolean(isElectiveSlot)
                },

                include:
                    curriculumCourseInclude
            });

        res.status(201).json(
            curriculumCourse
        );

    } catch (error) {
        console.error(
            "Add course to curriculum error:",
            error
        );

        if (
            error instanceof
            Prisma.PrismaClientKnownRequestError &&
            error.code === "P2002"
        ) {
            return res.status(409).json({
                message:
                    "Course is already part of this curriculum"
            });
        }

        res.status(500).json({
            message:
                "Failed to add course to curriculum"
        });
    }
};


// ============================================================
// UPDATE CURRICULUM COURSE
// ============================================================

const updateCurriculumCourse = async (req, res) => {
    try {
        const curriculumId =
            Number(req.params.id);

        const curriculumCourseId =
            Number(req.params.curriculumCourseId);

        if (
            Number.isNaN(curriculumId) ||
            Number.isNaN(curriculumCourseId)
        ) {
            return res.status(400).json({
                message:
                    "Invalid ID"
            });
        }

        const curriculum =
            await prisma.curriculum.findUnique({
                where: {
                    id: curriculumId
                },

                include: {
                    academicPeriod: true
                }
            });

        if (!curriculum) {
            return res.status(404).json({
                message:
                    "Curriculum not found"
            });
        }

        if (
            curriculum.academicPeriod &&
            curriculum.academicPeriod.status ===
            "ARCHIVED"
        ) {
            return res.status(400).json({
                message:
                    "Archived curriculum cannot be modified"
            });
        }

        const existing =
            await prisma.curriculumCourse.findFirst({
                where: {
                    id:
                        curriculumCourseId,

                    curriculumId
                }
            });

        if (!existing) {
            return res.status(404).json({
                message:
                    "Curriculum course not found"
            });
        }

        const {
            yearLevel,
            semester,
            track,
            isTrackElective,
            isElectiveSlot
        } = req.body;

        const data = {};

        if (yearLevel !== undefined) {
            data.yearLevel =
                yearLevel;
        }

        if (semester !== undefined) {
            data.semester =
                semester;
        }

        if (track !== undefined) {
            data.track = track ? track.trim().toUpperCase() : null;
        }

        if (isTrackElective !== undefined) {
            data.isTrackElective = Boolean(isTrackElective);
        }

        if (isElectiveSlot !== undefined) {
            data.isElectiveSlot = Boolean(isElectiveSlot);
        }

        const curriculumCourse =
            await prisma.curriculumCourse.update({
                where: {
                    id:
                        curriculumCourseId
                },

                data,

                include:
                    curriculumCourseInclude
            });

        res.status(200).json(
            curriculumCourse
        );

    } catch (error) {
        console.error(
            "Update curriculum course error:",
            error
        );

        res.status(500).json({
            message:
                "Failed to update curriculum course"
        });
    }
};


// ============================================================
// REMOVE COURSE FROM CURRICULUM
// ============================================================

const removeCourseFromCurriculum = async (
    req,
    res
) => {
    try {
        const curriculumId =
            Number(req.params.id);

        const curriculumCourseId =
            Number(req.params.curriculumCourseId);

        if (
            Number.isNaN(curriculumId) ||
            Number.isNaN(curriculumCourseId)
        ) {
            return res.status(400).json({
                message:
                    "Invalid ID"
            });
        }

        const curriculum =
            await prisma.curriculum.findUnique({
                where: {
                    id: curriculumId
                },

                include: {
                    academicPeriod: true
                }
            });

        if (!curriculum) {
            return res.status(404).json({
                message:
                    "Curriculum not found"
            });
        }

        if (
            curriculum.academicPeriod &&
            curriculum.academicPeriod.status ===
            "ARCHIVED"
        ) {
            return res.status(400).json({
                message:
                    "Courses cannot be removed from an archived curriculum"
            });
        }

        const existing =
            await prisma.curriculumCourse.findFirst({
                where: {
                    id:
                        curriculumCourseId,

                    curriculumId
                }
            });

        if (!existing) {
            return res.status(404).json({
                message:
                    "Curriculum course not found"
            });
        }

        await prisma.curriculumCourse.delete({
            where: {
                id:
                    curriculumCourseId
            }
        });

        res.status(200).json({
            message:
                "Course removed from curriculum"
        });

    } catch (error) {
        console.error(
            "Remove course from curriculum error:",
            error
        );

        res.status(500).json({
            message:
                "Failed to remove course from curriculum"
        });
    }
};


// ============================================================
// EXPORTS
// ============================================================

module.exports = {
    getCurriculums,
    getCurriculumById,
    createCurriculum,
    updateCurriculum,

    addCourseToCurriculum,
    updateCurriculumCourse,
    removeCourseFromCurriculum
};