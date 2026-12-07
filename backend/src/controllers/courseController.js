const prisma = require("../config/prisma");
const { Prisma } = require("@prisma/client");


// ============================================================
// VALID DEPARTMENTS
// ============================================================

const VALID_DEPARTMENTS = [
    "ICT AND ENGINEERING",
    "BUSINESS MANAGEMENT",
    "GENERAL EDUCATION",
    "CRIMINOLOGY",
    "TMHM"
];


// ============================================================
// COURSE INCLUDE
// ============================================================

const courseInclude = {

    curriculumCourses: {

        include: {

            curriculum: {

                select: {

                    id: true,
                    displayId: true,
                    versionName: true,
                    schoolYear: true,

                    program: {

                        select: {

                            id: true,
                            name: true,
                            code: true,
                            status: true

                        }

                    }

                }

            }

        }

    },

    prerequisites: {

        select: {

            id: true,
            code: true,
            name: true

        }

    },

    prerequisiteFor: {

        select: {

            id: true,
            code: true,
            name: true

        }

    }

};


// ============================================================
// GET ALL COURSES
// ============================================================

const getCourses = async (req, res) => {

    try {

        const where =
            req.user?.role === "PROGRAM_HEAD"
                ? {
                    curriculumCourses: {
                        some: {
                            curriculum: {
                                programId:
                                    req.user.programId
                            }
                        }
                    }
                }
                : {};


        const courses =
            await prisma.course.findMany({

                where,

                include:
                    courseInclude,

                orderBy: {

                    code: "asc"

                }

            });


        res.status(200).json(courses);

    } catch (error) {

        console.error(
            "Get courses error:",
            error
        );

        res.status(500).json({

            message:
                "Failed to get courses"

        });

    }

};


// ============================================================
// GET COURSE BY ID
// ============================================================

const getCourseById = async (req, res) => {

    try {

        const id =
            Number(req.params.id);


        if (Number.isNaN(id)) {

            return res.status(400).json({

                message:
                    "Invalid course ID"

            });

        }


        const where =
            req.user?.role === "PROGRAM_HEAD"
                ? {
                    id,

                    curriculumCourses: {
                        some: {
                            curriculum: {
                                programId:
                                    req.user.programId
                            }
                        }
                    }
                }
                : {
                    id
                };


        const course =
            await prisma.course.findFirst({

                where,

                include: {

                    ...courseInclude,

                    schedules: true

                }

            });


        if (!course) {

            return res.status(404).json({

                message:
                    "Course not found"

            });

        }


        res.status(200).json(course);

    } catch (error) {

        console.error(
            "Get course error:",
            error
        );

        res.status(500).json({

            message:
                "Failed to get course"

        });

    }

};


// ============================================================
// CREATE COURSE
// ADMIN ONLY
// ============================================================

const createCourse = async (req, res) => {

    try {

        const {

            code,
            name,
            department,
            curriculumAssignments,
            category,
            lectureHours,
            laboratoryHours,
            units,
            prerequisiteIds = []

        } = req.body;


        // ====================================================
        // REQUIRED DEPARTMENT
        // ====================================================

        if (!department) {

            return res.status(400).json({

                message:
                    "Department is required"

            });

        }


        // ====================================================
        // VALID DEPARTMENT
        // ====================================================

        if (
            !VALID_DEPARTMENTS.includes(
                department
            )
        ) {

            return res.status(400).json({

                message:
                    "Invalid department"

            });

        }


        // ====================================================
        // COURSE CODE
        // ====================================================

        const normalizedCode =
            code.trim().toUpperCase();


        // ====================================================
        // CHECK DUPLICATE COURSE CODE
        // ====================================================

        const existingCourse =
            await prisma.course.findUnique({

                where: {

                    code:
                        normalizedCode

                }

            });


        if (existingCourse) {

            return res.status(409).json({

                message:
                    "Course code is already registered"

            });

        }


        // ====================================================
        // CHECK CURRICULUM ASSIGNMENTS
        // ====================================================

        const curriculumIds =
            curriculumAssignments.map(
                assignment => assignment.curriculumId
            );


        const existingCurriculums =
            await prisma.curriculum.findMany({

                where: {

                    id: {
                        in: curriculumIds
                    }

                },

                select: {

                    id: true

                }

            });


        if (
            existingCurriculums.length !==
            curriculumIds.length
        ) {

            return res.status(404).json({

                message:
                    "One or more curriculums were not found"

            });

        }


        // ====================================================
        // CHECK PREREQUISITES
        // ====================================================

        if (

            new Set(prerequisiteIds).size !==
            prerequisiteIds.length

        ) {

            return res.status(400).json({

                message:
                    "Duplicate prerequisites are not allowed"

            });

        }


        const prerequisites =
            prerequisiteIds.length > 0

                ? await prisma.course.findMany({

                    where: {

                        id: {

                            in:
                                prerequisiteIds

                        }

                    },

                    select: {

                        id: true

                    }

                })

                : [];


        if (

            prerequisites.length !==
            prerequisiteIds.length

        ) {

            return res.status(400).json({

                message:
                    "One or more prerequisites were not found"

            });

        }


        // ====================================================
        // CREATE COURSE
        // ====================================================

        const course =
            await prisma.$transaction(
                async (tx) => {

                    const createdCourse =
                        await tx.course.create({

                            data: {

                                code:
                                    normalizedCode,

                                name:
                                    name.trim(),

                                department,

                                category:
                                    category ||
                                    "MAJOR",

                                lectureHours:
                                    lectureHours ??
                                    0,

                                laboratoryHours:
                                    laboratoryHours ??
                                    0,

                                units,

                                prerequisites:
                                    prerequisiteIds.length > 0
                                        ? {

                                            connect:
                                                prerequisiteIds.map(
                                                    (prerequisiteId) => ({

                                                        id:
                                                            prerequisiteId

                                                    })
                                                )

                                        }
                                        : undefined,

                                curriculumCourses: {

                                    create: curriculumAssignments.map(
                                        assignment => ({

                                            curriculumId:
                                                assignment.curriculumId,

                                            yearLevel:
                                                assignment.yearLevel,

                                            semester:
                                                assignment.semester

                                        })
                                    )

                                }

                            }

                        });


                    return createdCourse;

                }

            );


        // ====================================================
        // GET COMPLETE CREATED COURSE
        // ====================================================

        const completeCourse =
            await prisma.course.findUnique({

                where: {

                    id:
                        course.id

                },

                include:
                    courseInclude

            });


        res.status(201).json(
            completeCourse
        );

    } catch (error) {

        console.error(error);


        if (

            error instanceof
            Prisma.PrismaClientKnownRequestError &&

            error.code === "P2002"

        ) {

            return res.status(409).json({

                message:
                    "Course code is already registered"

            });

        }


        res.status(500).json({

            message:
                "Failed to create course"

        });

    }

};


// ============================================================
// BULK IMPORT COURSES
// ADMIN ONLY
// ============================================================

const bulkImportCourses = async (req, res) => {

    try {

        const { courses } = req.body;

        if (!Array.isArray(courses) || courses.length === 0) {
            return res.status(400).json({
                message: "Please provide at least one course to import."
            });
        }

        const errors = [];

        const validCategories = [
            "MAJOR",
            "GE",
            "OTHER"
        ];

        const validSemesters = [
            "FIRST",
            "SECOND",
            "SUMMER"
        ];

        const normalizedCourses = courses.map((course, index) => {

            const row = index + 2;
            const issues = [];

            const code = String(course.code || "").trim().toUpperCase();
            const name = String(course.name || "").trim();
            const department = String(course.department || "").trim().toUpperCase();
            const category = String(course.category || "MAJOR").trim().toUpperCase();

            const parseInteger = (value) => {
                if (value === undefined || value === null || String(value).trim() === "") {
                    return NaN;
                }

                const parsed = Number(value);

                return Number.isInteger(parsed) ? parsed : NaN;
            };

            const units = parseInteger(course.units);
            const lectureHours = parseInteger(course.lectureHours);
            const laboratoryHours = parseInteger(course.laboratoryHours);

            if (!code) issues.push("Course code is required.");
            if (!name) issues.push("Course name is required.");

            if (!VALID_DEPARTMENTS.includes(department)) {
                issues.push("Invalid department.");
            }

            if (!validCategories.includes(category)) {
                issues.push("Invalid category.");
            }

            if (!Number.isInteger(units) || units <= 0) {
                issues.push("Units must be a positive integer.");
            }

            if (!Number.isInteger(lectureHours) || lectureHours < 0) {
                issues.push("Lecture hours must be a non-negative integer.");
            }

            if (!Number.isInteger(laboratoryHours) || laboratoryHours < 0) {
                issues.push("Laboratory hours must be a non-negative integer.");
            }

            // ------------------------------------------------
            // CURRICULUM ASSIGNMENTS
            // Format: CUR-0001:1:FIRST;CUR-0002:2:SECOND
            // ------------------------------------------------

            const rawAssignments = String(
                course.curriculumAssignments || ""
            ).trim();

            const assignments = rawAssignments
                ? rawAssignments.split(";").map(value => value.trim())
                : [];

            const parsedAssignments = [];
            const assignedCurriculumIds = new Set();

            if (assignments.length === 0 || assignments.some(value => !value)) {
                issues.push("At least one valid curriculum assignment is required.");
            }

            assignments.forEach((assignment) => {

                const parts = assignment.split(":").map(value => value.trim());

                if (parts.length !== 3) {
                    issues.push(`Invalid curriculum assignment format: ${assignment}`);
                    return;
                }

                const [displayId, yearLevelValue, semesterValue] = parts;

                const yearLevel = Number(yearLevelValue);
                const semester = semesterValue.toUpperCase();

                if (!displayId) {
                    issues.push(`Missing curriculum ID in assignment: ${assignment}`);
                    return;
                }

                if (
                    !Number.isInteger(yearLevel) ||
                    yearLevel < 1 ||
                    yearLevel > 4
                ) {
                    issues.push(`Invalid year level in assignment: ${assignment}`);
                    return;
                }

                if (!validSemesters.includes(semester)) {
                    issues.push(`Invalid semester in assignment: ${assignment}`);
                    return;
                }

                parsedAssignments.push({
                    displayId: displayId.toUpperCase(),
                    yearLevel,
                    semester
                });

            });

            // A course can only have one assignment per curriculum.
            parsedAssignments.forEach((assignment) => {

                if (assignedCurriculumIds.has(assignment.displayId)) {
                    issues.push(
                        `Duplicate curriculum assignment: ${assignment.displayId}`
                    );
                }

                assignedCurriculumIds.add(assignment.displayId);

            });

            // ------------------------------------------------
            // PREREQUISITE COURSE CODES
            // ------------------------------------------------

            const prerequisiteCodes = String(
                course.prerequisiteCodes || ""
            )
                .split(";")
                .map(value => value.trim().toUpperCase())
                .filter(Boolean);

            if (new Set(prerequisiteCodes).size !== prerequisiteCodes.length) {
                issues.push("Duplicate prerequisite codes are not allowed.");
            }

            if (prerequisiteCodes.includes(code)) {
                issues.push("A course cannot be its own prerequisite.");
            }

            if (issues.length > 0) {
                errors.push({
                    row,
                    code: code || null,
                    issues
                });
            }

            return {
                row,
                code,
                name,
                department,
                category,
                units,
                lectureHours,
                laboratoryHours,
                assignments: parsedAssignments,
                prerequisiteCodes
            };

        });

        // ----------------------------------------------------
        // DUPLICATE COURSE CODES WITHIN THE CSV
        // ----------------------------------------------------

        const csvCodeCounts = new Map();

        normalizedCourses.forEach((course) => {

            if (!course.code) return;

            csvCodeCounts.set(
                course.code,
                (csvCodeCounts.get(course.code) || 0) + 1
            );

        });

        normalizedCourses.forEach((course) => {

            if (
                course.code &&
                csvCodeCounts.get(course.code) > 1
            ) {
                errors.push({
                    row: course.row,
                    code: course.code,
                    issues: ["Duplicate course code in the uploaded file."]
                });
            }

        });

        // ----------------------------------------------------
        // LOAD EXISTING COURSES AND CURRICULA
        // ----------------------------------------------------

        const [existingCourses, existingCurriculums] = await Promise.all([

            prisma.course.findMany({
                select: {
                    id: true,
                    code: true
                }
            }),

            prisma.curriculum.findMany({
                select: {
                    id: true,
                    displayId: true
                }
            })

        ]);

        const existingCourseMap = new Map(
            existingCourses.map(course => [
                course.code.trim().toUpperCase(),
                course.id
            ])
        );

        const curriculumMap = new Map(
            existingCurriculums.map(curriculum => [
                curriculum.displayId.trim().toUpperCase(),
                curriculum.id
            ])
        );

        // ----------------------------------------------------
        // CHECK EXISTING COURSE CODES
        // ----------------------------------------------------

        normalizedCourses.forEach((course) => {

            if (existingCourseMap.has(course.code)) {
                errors.push({
                    row: course.row,
                    code: course.code,
                    issues: ["Course code is already registered."]
                });
            }

        });

        // ----------------------------------------------------
        // CHECK CURRICULUM REFERENCES
        // ----------------------------------------------------

        normalizedCourses.forEach((course) => {

            course.assignments.forEach((assignment) => {

                if (!curriculumMap.has(assignment.displayId)) {
                    errors.push({
                        row: course.row,
                        code: course.code,
                        issues: [
                            `Curriculum ${assignment.displayId} was not found.`
                        ]
                    });
                }

            });

        });

        // ----------------------------------------------------
        // CHECK PREREQUISITE REFERENCES
        // ----------------------------------------------------

        const csvCourseCodeSet = new Set(
            normalizedCourses.map(course => course.code)
        );

        normalizedCourses.forEach((course) => {

            course.prerequisiteCodes.forEach((prerequisiteCode) => {

                const existsInDatabase =
                    existingCourseMap.has(prerequisiteCode);

                const existsInCSV =
                    csvCourseCodeSet.has(prerequisiteCode);

                if (!existsInDatabase && !existsInCSV) {
                    errors.push({
                        row: course.row,
                        code: course.code,
                        issues: [
                            `Prerequisite course ${prerequisiteCode} was not found.`
                        ]
                    });
                }

            });

        });

        // ----------------------------------------------------
        // STOP IF VALIDATION FAILED
        // ----------------------------------------------------

        if (errors.length > 0) {
            return res.status(400).json({
                message: "Course import validation failed.",
                errors
            });
        }

        // ----------------------------------------------------
        // CREATE COURSES IN A SINGLE TRANSACTION
        // ----------------------------------------------------

        const createdCourseIds = await prisma.$transaction(async (tx) => {

            const createdCourseMap = new Map();

            // First, create every course and its curriculum assignments.
            for (const course of normalizedCourses) {

                const createdCourse = await tx.course.create({

                    data: {

                        code: course.code,
                        name: course.name,
                        department: course.department,
                        category: course.category,
                        units: course.units,
                        lectureHours: course.lectureHours,
                        laboratoryHours: course.laboratoryHours,

                        curriculumCourses: {
                            create: course.assignments.map(assignment => ({
                                curriculumId: curriculumMap.get(assignment.displayId),
                                yearLevel: assignment.yearLevel,
                                semester: assignment.semester
                            }))
                        }

                    },

                    select: {
                        id: true,
                        code: true
                    }

                });

                createdCourseMap.set(
                    createdCourse.code,
                    createdCourse.id
                );

            }

            // Then connect prerequisites after all CSV courses exist.
            for (const course of normalizedCourses) {

                if (course.prerequisiteCodes.length === 0) {
                    continue;
                }

                const prerequisiteIds = course.prerequisiteCodes.map(code => {

                    return (
                        createdCourseMap.get(code) ||
                        existingCourseMap.get(code)
                    );

                });

                await tx.course.update({

                    where: {
                        id: createdCourseMap.get(course.code)
                    },

                    data: {

                        prerequisites: {
                            connect: prerequisiteIds.map(id => ({ id }))
                        }

                    }

                });

            }

            return Array.from(createdCourseMap.values());

        });

        // ----------------------------------------------------
        // RETURN COMPLETE CREATED COURSES
        // ----------------------------------------------------

        const importedCourses = await prisma.course.findMany({

            where: {
                id: {
                    in: createdCourseIds
                }
            },

            include: courseInclude,

            orderBy: {
                code: "asc"
            }

        });

        return res.status(201).json({

            message: `${importedCourses.length} courses imported successfully.`,
            importedCount: importedCourses.length,
            courses: importedCourses

        });

    } catch (error) {

        console.error("Bulk import courses error:", error);

        if (
            error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === "P2002"
        ) {
            return res.status(409).json({
                message: "A duplicate course code or curriculum assignment was detected. No courses were imported."
            });
        }

        return res.status(500).json({
            message: "Failed to import courses. No courses were imported."
        });

    }

};


// ============================================================
// UPDATE COURSE
// ADMIN ONLY
// ============================================================

const updateCourse = async (req, res) => {

    try {

        const id =
            Number(req.params.id);


        if (Number.isNaN(id)) {

            return res.status(400).json({

                message:
                    "Invalid course ID"

            });

        }


        const existing =
            await prisma.course.findUnique({
                where: {
                    id
                },
                include: {
                    curriculumCourses: true
                }
            });


        if (!existing) {

            return res.status(404).json({

                message:
                    "Course not found"

            });

        }


        const {
            code,
            name,
            department,
            curriculumAssignments,
            category,
            lectureHours,
            laboratoryHours,
            units,
            prerequisiteIds
        } = req.body;


        const data = {};


        // ====================================================
        // COURSE CODE
        // ====================================================

        if (code !== undefined) {

            data.code =
                code.trim().toUpperCase();

        }


        // ====================================================
        // COURSE NAME
        // ====================================================

        if (name !== undefined) {

            data.name =
                name.trim();

        }


        // ====================================================
        // DEPARTMENT
        // ====================================================

        if (department !== undefined) {

            if (
                !VALID_DEPARTMENTS.includes(
                    department
                )
            ) {

                return res.status(400).json({

                    message:
                        "Invalid department"

                });

            }


            data.department =
                department;

        }


        // ====================================================
        // CATEGORY
        // ====================================================

        if (category !== undefined) {

            data.category =
                category;

        }


        // ====================================================
        // LECTURE HOURS
        // ====================================================

        if (lectureHours !== undefined) {

            data.lectureHours =
                lectureHours;

        }


        // ====================================================
        // LABORATORY HOURS
        // ====================================================

        if (laboratoryHours !== undefined) {

            data.laboratoryHours =
                laboratoryHours;

        }


        // ====================================================
        // UNITS
        // ====================================================

        if (units !== undefined) {

            data.units =
                units;

        }


        // ====================================================
        // PREREQUISITES
        // ====================================================

        if (
            prerequisiteIds !== undefined
        ) {

            if (

                new Set(prerequisiteIds).size !==
                prerequisiteIds.length

            ) {

                return res.status(400).json({

                    message:
                        "Duplicate prerequisites are not allowed"

                });

            }


            if (
                prerequisiteIds.includes(id)
            ) {

                return res.status(400).json({

                    message:
                        "A course cannot be its own prerequisite"

                });

            }


            const prerequisites =
                await prisma.course.findMany({

                    where: {

                        id: {

                            in:
                                prerequisiteIds

                        }

                    },

                    select: {

                        id: true

                    }

                });


            if (

                prerequisites.length !==
                prerequisiteIds.length

            ) {

                return res.status(400).json({

                    message:
                        "One or more prerequisites were not found"

                });

            }


            data.prerequisites = {

                set:

                    prerequisiteIds.map(
                        (prerequisiteId) => ({

                            id:
                                prerequisiteId

                        })
                    )

            };

        }


        // ====================================================
        // VALIDATE CURRICULUM ASSIGNMENTS
        // ====================================================

        if (curriculumAssignments !== undefined) {

            const curriculumIds = curriculumAssignments.map(
                assignment => assignment.curriculumId
            );

            const existingCurriculums =
                await prisma.curriculum.findMany({

                    where: {
                        id: {
                            in: curriculumIds
                        }
                    },

                    select: {
                        id: true
                    }

                });

            if (existingCurriculums.length !== curriculumIds.length) {

                return res.status(404).json({

                    message:
                        "One or more curriculums were not found"

                });

            }

        }



        // ====================================================
        // UPDATE COURSE
        // ====================================================

        const course = await prisma.$transaction(async (tx) => {

            await tx.course.update({
                where: {
                    id
                },
                data
            });

            if (curriculumAssignments !== undefined) {

                await tx.curriculumCourse.deleteMany({
                    where: {
                        courseId: id
                    }
                });

                await tx.curriculumCourse.createMany({

                    data: curriculumAssignments.map(assignment => ({

                        courseId: id,
                        curriculumId: assignment.curriculumId,
                        yearLevel: assignment.yearLevel,
                        semester: assignment.semester

                    }))

                });

            }

            return tx.course.findUnique({
                where: {
                    id
                },
                include: courseInclude
            });

        });



        res.status(200).json(course);

    } catch (error) {

        console.error(error);


        if (
            error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === "P2002"
        ) {
            const target = error.meta?.target;

            if (
                (Array.isArray(target) && target.includes("code")) ||
                (typeof target === "string" && target.includes("code"))
            ) {
                return res.status(409).json({
                    message: "Course code is already registered"
                });
            }

            return res.status(409).json({
                message: "A duplicate course or curriculum assignment was detected."
            });
        }


        res.status(500).json({

            message:
                "Failed to update course"

        });

    }

};


// ============================================================
// ARCHIVE COURSE
// ADMIN ONLY
// ============================================================

const archiveCourse = async (req, res) => {

    try {

        const id =
            Number(req.params.id);


        if (!Number.isInteger(id) || id <= 0) {

            return res.status(400).json({

                message:
                    "Invalid course ID"

            });

        }


        const course =
            await prisma.course.findUnique({

                where: {

                    id

                }

            });


        if (!course) {

            return res.status(404).json({

                message:
                    "Course not found"

            });

        }


        if (
            course.status ===
            "ARCHIVED"
        ) {

            return res.status(400).json({

                message:
                    "Course is already archived"

            });

        }


        const updatedCourse =
            await prisma.course.update({

                where: {

                    id

                },

                data: {

                    status:
                        "ARCHIVED"

                },

                include:
                    courseInclude

            });


        res.status(200).json(
            updatedCourse
        );

    } catch (error) {

        console.error(error);

        res.status(500).json({

            message:
                "Failed to archive course"

        });

    }

};


// ============================================================
// RESTORE COURSE
// ADMIN ONLY
// ============================================================

const restoreCourse = async (req, res) => {

    try {

        const id =
            Number(req.params.id);


        if (Number.isNaN(id)) {

            return res.status(400).json({

                message:
                    "Invalid course ID"

            });

        }


        const course =
            await prisma.course.findUnique({

                where: {

                    id

                }

            });


        if (!course) {

            return res.status(404).json({

                message:
                    "Course not found"

            });

        }


        if (
            course.status ===
            "ACTIVE"
        ) {

            return res.status(400).json({

                message:
                    "Course is already active"

            });

        }


        const updatedCourse =
            await prisma.course.update({

                where: {

                    id

                },

                data: {

                    status:
                        "ACTIVE"

                },

                include:
                    courseInclude

            });


        res.status(200).json(
            updatedCourse
        );

    } catch (error) {

        console.error(error);

        res.status(500).json({

            message:
                "Failed to restore course"

        });

    }

};


// ============================================================
// EXPORTS
// ============================================================

module.exports = {

    getCourses,
    getCourseById,
    createCourse,
    bulkImportCourses,
    updateCourse,
    archiveCourse,
    restoreCourse

};