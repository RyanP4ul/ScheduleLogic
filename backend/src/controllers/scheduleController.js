const prisma = require("../config/prisma");

const {
    generateSchedules: generateSchedulesService,
} = require("../services/scheduleGeneratorService");

// ============================================================
// TIME HELPERS
// ============================================================

const timeToMinutes = (time) => {
    const [hours, minutes] = time.split(":").map(Number);

    return hours * 60 + minutes;
};

const timesOverlap = (startA, endA, startB, endB) => {
    return (
        timeToMinutes(startA) < timeToMinutes(endB) &&
        timeToMinutes(endA) > timeToMinutes(startB)
    );
};

const isWednesdayEventBlocked = async ({
    day,
    startTime,
    endTime,
}) => {
    if (day !== "WEDNESDAY") {
        return false;
    }

    const settings = await prisma.systemSettings.findUnique({
        where: { id: 1 },
        select: {
            blockWednesdayEvent: true,
        },
    });

    // Default to enabled if settings have not been created yet.
    const isEnabled = settings?.blockWednesdayEvent ?? true;

    if (!isEnabled) {
        return false;
    }

    return timesOverlap(
        startTime,
        endTime,
        "13:00",
        "15:00"
    );
};

// ============================================================
// ACTIVE ACADEMIC PERIOD
// ============================================================

const getActiveAcademicPeriod = async (semester) => {
    const academicPeriod = await prisma.academicPeriod.findFirst({
        where: {
            semester,
            status: "ACTIVE",
        },

        orderBy: [
            {
                schoolYear: "desc",
            },
            {
                id: "desc",
            },
        ],
    });

    if (!academicPeriod) {
        throw new Error(
            `No active academic period found for ${semester}. Create or activate an academic period first.`,
        );
    }

    return academicPeriod;
};

// ============================================================
// FACULTY AVAILABILITY
// ============================================================

const checkFacultyAvailability = async ({
    facultyId,
    day,
    startTime,
    endTime,
}) => {
    const availability = await prisma.facultyAvailability.findUnique({
        where: {
            facultyId_day: {
                facultyId,
                day,
            },
        },
    });

    if (!availability) {
        return false;
    }

    return (
        timeToMinutes(startTime) >= timeToMinutes(availability.startTime) &&
        timeToMinutes(endTime) <= timeToMinutes(availability.endTime)
    );
};

// ============================================================
// SCHEDULE INCLUDE
// ============================================================

const scheduleInclude = {
    course: true,

    faculty: {
        select: {
            id: true,
            name: true,
            email: true,
            role: true,
            classification: true,
            programId: true,
        },
    },

    section: {
        include: {
            program: true,
            curriculum: true,
        },
    },

    mergedSections: {
        include: {
            section: {
                include: {
                    program: true,
                    curriculum: true,
                },
            },
        },
    },

    room: {
        include: {
            building: true,
        },
    },

    academicPeriod: {
        select: {
            id: true,
            schoolYear: true,
            semester: true,
            remarks: true,
            status: true,
        },
    },
};

// ============================================================
// COURSE / SECTION COMPATIBILITY
// ============================================================

const checkCourseSectionCompatibility = (section, courseId, semester) => {
    if (!section.curriculum) {
        return false;
    }

    if (!section.curriculum.academicPeriod) {
        return false;
    }

    if (section.curriculum.academicPeriod.status !== "ACTIVE") {
        return false;
    }

    if (section.curriculum.academicPeriod.semester !== semester) {
        return false;
    }

    return section.curriculum.curriculumCourses.some(
        (item) =>
            item.courseId === courseId &&
            item.semester === semester &&
            item.yearLevel === section.yearLevel,
    );
};

// ============================================================
// PROGRAM HEAD ACCESS
// ============================================================

const getAuthenticatedUser = async (req) => {
    if (!req.user?.userId) {
        return null;
    }

    return prisma.user.findUnique({
        where: {
            id: req.user.userId,
        },
        select: {
            id: true,
            role: true,
            programId: true,
            department: true,
        },
    });
};

// ============================================================
// GET ALL SCHEDULES
// ============================================================

const getSchedules = async (req, res) => {
    try {
        const { semester, day, facultyId, sectionId, roomId, courseId } = req.query;

        const authenticatedUser = await getAuthenticatedUser(req);

        if (!authenticatedUser) {
            return res.status(401).json({
                message: "Authentication required.",
            });
        }

        const where = {
            academicPeriod: {
                status: "ACTIVE",
            },
        };

        // ----------------------------------------------------
        // PROGRAM HEAD RESTRICTION
        // ----------------------------------------------------

        if (authenticatedUser.role === "PROGRAM_HEAD") {
            if (!authenticatedUser.programId) {
                return res.status(403).json({
                    message: "Program Head does not have a program assigned.",
                });
            }

            where.AND = [
                {
                    OR: [
                        {
                            section: {
                                programId: authenticatedUser.programId,
                            },
                        },
                        {
                            mergedSections: {
                                some: {
                                    section: {
                                        programId: authenticatedUser.programId,
                                    },
                                },
                            },
                        },
                    ],
                },
            ];
        }

        // ----------------------------------------------------
        // FILTERS
        // ----------------------------------------------------

        if (semester) {
            where.semester = semester;
        }

        if (day) {
            where.day = day;
        }

        if (facultyId) {
            where.facultyId = Number(facultyId);
        }

        if (sectionId) {
            where.AND = [
                ...(where.AND || []),
                {
                    OR: [
                        {
                            sectionId: Number(sectionId),
                        },
                        {
                            mergedSections: {
                                some: {
                                    sectionId: Number(sectionId),
                                },
                            },
                        },
                    ],
                },
            ];
        }

        if (roomId) {
            where.roomId = Number(roomId);
        }

        if (courseId) {
            where.courseId = Number(courseId);
        }

        const schedules = await prisma.schedule.findMany({
            where,

            include: scheduleInclude,

            orderBy: [
                {
                    day: "asc",
                },
                {
                    startTime: "asc",
                },
            ],
        });

        return res.status(200).json(schedules);
    } catch (error) {
        console.error("Get schedules error:", error);

        return res.status(500).json({
            message: "Failed to retrieve schedules.",
        });
    }
};

// ============================================================
// GET SCHEDULE BY ID
// ============================================================

const getScheduleById = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "Invalid schedule ID.",
            });
        }

        const authenticatedUser = await getAuthenticatedUser(req);

        if (!authenticatedUser) {
            return res.status(401).json({
                message: "Authentication required.",
            });
        }

        const where = {
            id,

            academicPeriod: {
                status: "ACTIVE",
            },
        };

        // ----------------------------------------------------
        // PROGRAM HEAD RESTRICTION
        // ----------------------------------------------------

        if (authenticatedUser.role === "PROGRAM_HEAD") {
            if (!authenticatedUser.programId) {
                return res.status(403).json({
                    message: "Program Head does not have a program assigned.",
                });
            }

            where.AND = [
                {
                    OR: [
                        {
                            section: {
                                programId: authenticatedUser.programId,
                            },
                        },
                        {
                            mergedSections: {
                                some: {
                                    section: {
                                        programId: authenticatedUser.programId,
                                    },
                                },
                            },
                        },
                    ],
                },
            ];
        }

        const schedule = await prisma.schedule.findFirst({
            where,

            include: scheduleInclude,
        });

        if (!schedule) {
            return res.status(404).json({
                message: "Schedule not found.",
            });
        }

        return res.status(200).json(schedule);
    } catch (error) {
        console.error("Get schedule by ID error:", error);

        return res.status(500).json({
            message: "Failed to retrieve schedule.",
        });
    }
};
// ============================================================
// LOAD AND VALIDATE SCHEDULE DATA
// ============================================================

const validateScheduleData = async ({
    courseId,
    facultyId,
    sectionId,
    roomId,
    semester,
    component,
    allowCrossProgramMajor = false,
}) => {
    const course = await prisma.course.findUnique({
        where: {
            id: courseId,
        },
    });

    if (!course) {
        return {
            valid: false,
            status: 404,
            message: "Course not found.",
        };
    }

    if (course.status !== "ACTIVE") {
        return {
            valid: false,
            status: 400,
            message: "The selected course is archived.",
        };
    }


    const validComponents = [
        "LECTURE",
        "LABORATORY",
        "LECTURE_AND_LAB",
    ];

    if (!validComponents.includes(component)) {
        return {
            valid: false,
            status: 400,
            message: "Invalid schedule component.",
        };
    }

    if (
        component === "LECTURE" &&
        Number(course.lectureHours) <= 0
    ) {
        return {
            valid: false,
            status: 400,
            message: "The selected course does not have a lecture component.",
        };
    }

    if (
        component === "LABORATORY" &&
        Number(course.laboratoryHours) <= 0
    ) {
        return {
            valid: false,
            status: 400,
            message: "The selected course does not have a laboratory component.",
        };
    }

    if (
        component === "LECTURE_AND_LAB" &&
        (
            Number(course.lectureHours) <= 0 ||
            Number(course.laboratoryHours) <= 0
        )
    ) {
        return {
            valid: false,
            status: 400,
            message:
                "Lecture & Lab can only be selected for courses with both lecture and laboratory hours.",
        };
    }


    const faculty = await prisma.user.findUnique({
        where: {
            id: facultyId,
        },
    });

    if (!faculty || faculty.role !== "FACULTY") {
        return {
            valid: false,
            status: 400,
            message: "The selected user is not a valid faculty member.",
        };
    }

    const section = await prisma.section.findUnique({
        where: {
            id: sectionId,
        },

        include: {
            program: true,

            curriculum: {
                include: {
                    academicPeriod: true,

                    curriculumCourses: {
                        where: {
                            semester,
                        },
                    },
                },
            },
        },
    });

    if (!section) {
        return {
            valid: false,
            status: 404,
            message: "Section not found.",
        };
    }

    if (section.status !== "ACTIVE") {
        return {
            valid: false,
            status: 400,
            message: "The selected section is archived.",
        };
    }

    if (!section.program || section.program.status !== "ACTIVE") {
        return {
            valid: false,
            status: 400,
            message: "The section belongs to an archived program.",
        };
    }

    if (!section.curriculum || !section.curriculum.academicPeriod) {
        return {
            valid: false,
            status: 400,
            message: "The section is not linked to an academic period.",
        };
    }

    const academicPeriod = section.curriculum.academicPeriod;

    if (academicPeriod.status !== "ACTIVE") {
        return {
            valid: false,
            status: 400,
            message: "The section's academic period is archived.",
        };
    }

    if (academicPeriod.semester !== semester) {
        return {
            valid: false,
            status: 400,
            message:
                "The selected semester does not match the section's academic period.",
        };
    }

    if (!checkCourseSectionCompatibility(section, courseId, semester)) {
        return {
            valid: false,
            status: 400,
            message:
                "The selected course is not part of this section's curriculum for the selected semester and year level.",
        };
    }

    if (
        course.category === "MAJOR" &&
        !allowCrossProgramMajor &&
        Number(faculty.programId) !== Number(section.programId)
    ) {
        return {
            valid: false,
            status: 400,
            message:
                "Major subjects can only be assigned to faculty under the same program.",
        };
    }

    const room = await prisma.room.findUnique({
        where: {
            id: roomId,
        },
    });

    if (!room) {
        return {
            valid: false,
            status: 404,
            message: "Room not found.",
        };
    }

    if (room.status !== "READY") {
        return {
            valid: false,
            status: 400,
            message: "The selected room is not ready for scheduling.",
        };
    }


    const requiresLaboratory =
        component === "LABORATORY" ||
        component === "LECTURE_AND_LAB";

    const expectedRoomClassification =
        requiresLaboratory
            ? "COMPUTER_LAB"
            : "LECTURE_ROOM";

    if (room.classification !== expectedRoomClassification) {
        return {
            valid: false,
            status: 400,
            message: requiresLaboratory
                ? "Laboratory and Lecture & Lab schedules must use a computer laboratory."
                : "Lecture schedules must use a lecture room.",
        };
    }

    return {
        valid: true,
        course,
        faculty,
        section,
        room,
        academicPeriod,
    };
};

const normalizeDepartment = (department) => {
    const normalized = department?.trim().toUpperCase() || "";

    const aliases = {
        "GEN ED": "GENERAL EDUCATION",
        "ICT": "ICT AND ENGINEERING",
    };

    return aliases[normalized] || normalized;
};

const validateMergedSections = async ({
    courseId,
    facultyId,
    sectionId,
    sectionIds,
    roomId,
    semester,
    component,
}) => {
    const ids = Array.isArray(sectionIds) && sectionIds.length > 0
        ? sectionIds.map(Number)
        : [Number(sectionId)];

    if (
        ids.some((id) => !Number.isInteger(id) || id <= 0) ||
        new Set(ids).size !== ids.length
    ) {
        return {
            valid: false,
            status: 400,
            message: "Invalid or duplicate section IDs.",
        };
    }

    if (!ids.includes(Number(sectionId))) {
        return {
            valid: false,
            status: 400,
            message: "The primary section must be included in the selected sections.",
        };
    }

    const validations = [];

    for (const id of ids) {
        const validation = await validateScheduleData({
            courseId,
            facultyId,
            sectionId: id,
            roomId,
            semester,
            component,
            allowCrossProgramMajor: true,
        });

        if (!validation.valid) {
            return validation;
        }

        validations.push(validation);
    }

    const academicPeriodIds = new Set(
        validations.map((item) => item.academicPeriod.id)
    );

    if (academicPeriodIds.size !== 1) {
        return {
            valid: false,
            status: 400,
            message: "All merged sections must belong to the same academic period.",
        };
    }

    const firstValidation = validations[0];

    if (firstValidation.course.category === "MAJOR") {
        const programIds = new Set(
            validations.map((item) => Number(item.section.programId))
        );

        if (!programIds.has(Number(firstValidation.faculty.programId))) {
            const courseDepartment = normalizeDepartment(
                firstValidation.course.department
            );
            const facultyDepartment = normalizeDepartment(
                firstValidation.faculty.department
            );

            let allowDepartmentFallback = false;

            if (courseDepartment && facultyDepartment === courseDepartment) {
                const programFaculty = await prisma.user.findMany({
                    where: {
                        role: "FACULTY",
                        programId: { in: [...programIds] },
                    },
                    select: {
                        id: true,
                        department: true,
                    },
                });

                const hasDedicatedProgramFaculty = programFaculty.some(
                    (item) =>
                        normalizeDepartment(item.department) === courseDepartment
                );

                allowDepartmentFallback = !hasDedicatedProgramFaculty;
            }

            if (!allowDepartmentFallback) {
                return {
                    valid: false,
                    status: 400,
                    message:
                        "The faculty member must belong to at least one program represented in the merged sections.",
                };
            }
        }
    }

    return {
        valid: true,
        ids,
        sections: validations.map((item) => item.section),
        course: firstValidation.course,
        faculty: firstValidation.faculty,
        room: firstValidation.room,
        academicPeriod: firstValidation.academicPeriod,
    };
};

// ============================================================
// VALIDATE WEEKLY COURSE COMPONENT DUPLICATES
// ============================================================

const validateWeeklyCourseComponent = async ({
    courseId,
    academicPeriodId,
    sectionIds,
    component,
    excludeScheduleId,
}) => {

    const existingSchedules = await prisma.schedule.findMany({
        where: {
            courseId: Number(courseId),
            academicPeriodId: Number(academicPeriodId),
            ...(excludeScheduleId && {
                id: {
                    not: Number(excludeScheduleId),
                },
            }),
        },
        include: {
            mergedSections: {
                select: {
                    sectionId: true,
                },
            },
        },
    });

    const requestedSectionIds = new Set(
        sectionIds.map(Number)
    );

    const requestedComponents =
        component === "LECTURE_AND_LAB"
            ? ["LECTURE", "LABORATORY"]
            : [component];

    for (const schedule of existingSchedules) {

        // ----------------------------------------------------
        // SECTION COVERAGE
        // ----------------------------------------------------

        const existingSectionIds = new Set([
            Number(schedule.sectionId),
            ...schedule.mergedSections.map(
                (item) => Number(item.sectionId)
            ),
        ]);

        const sharesSection = [...requestedSectionIds].some(
            (sectionId) => existingSectionIds.has(sectionId)
        );

        if (!sharesSection) {
            continue;
        }

        // ----------------------------------------------------
        // COMPONENT COVERAGE
        // ----------------------------------------------------

        const existingComponents =
            schedule.component === "LECTURE_AND_LAB"
                ? ["LECTURE", "LABORATORY"]
                : [schedule.component];

        const sharesComponent = requestedComponents.some(
            (requestedComponent) =>
                existingComponents.includes(requestedComponent)
        );

        if (sharesComponent) {
            return {
                valid: false,
                message:
                    "A schedule for this subject component already exists for one or more selected sections in this academic period.",
            };
        }
    }

    return {
        valid: true,
    };

};

// ============================================================
// CREATE SCHEDULE
// ============================================================

const createSchedule = async (req, res) => {
    try {
        const {
            courseId,
            facultyId,
            sectionId,
            sectionIds,
            roomId,
            day,
            startTime,
            endTime,
            semester,
            component,
        } = req.body;

        const result = await validateMergedSections({
            courseId,
            facultyId,
            sectionId,
            sectionIds,
            roomId,
            semester,
            component,
        });

        if (!result.valid) {
            return res.status(result.status).json({
                message: result.message,
            });
        }

        const authenticatedUser = await getAuthenticatedUser(req);

        if (!authenticatedUser) {
            return res.status(401).json({
                message: "Authentication required.",
            });
        }

        if (authenticatedUser.role === "PROGRAM_HEAD") {
            if (!authenticatedUser.programId) {
                return res.status(403).json({
                    message: "Program Head does not have a program assigned.",
                });
            }

            const hasUnauthorizedSection = result.sections.some(
                (section) =>
                    Number(section.programId) !== Number(authenticatedUser.programId)
            );

            if (hasUnauthorizedSection) {
                return res.status(403).json({
                    message:
                        "You can only create schedules for sections under your assigned program.",
                });
            }
        }

        const { course, room, academicPeriod, ids } = result;

        // ----------------------------------------------------
        // WEEKLY COURSE COMPONENT DUPLICATE CHECK
        // ----------------------------------------------------

        const weeklyComponentCheck = await validateWeeklyCourseComponent({
            courseId,
            academicPeriodId: academicPeriod.id,
            sectionIds: ids,
            component,
        });

        if (!weeklyComponentCheck.valid) {
            return res.status(409).json({
                message: weeklyComponentCheck.message,
            });
        }

        // ----------------------------------------------------
        // WEDNESDAY INSTITUTION EVENT RESTRICTION
        // ----------------------------------------------------

        const eventBlocked = await isWednesdayEventBlocked({
            day,
            startTime,
            endTime,
        });

        if (eventBlocked) {
            return res.status(400).json({
                message:
                    "Schedules are not allowed on Wednesdays from 1:00 PM to 3:00 PM due to the institution-wide event.",
            });
        }

        // ----------------------------------------------------
        // FACULTY AVAILABILITY
        // ----------------------------------------------------

        const isAvailable = await checkFacultyAvailability({
            facultyId,
            day,
            startTime,
            endTime,
        });

        if (!isAvailable) {
            return res.status(400).json({
                message:
                    "The faculty member is not available during the selected time.",
            });
        }

        // ----------------------------------------------------
        // CONFLICT
        // ----------------------------------------------------

        const conflict = await prisma.schedule.findFirst({
            where: {
                academicPeriodId: academicPeriod.id,

                semester,

                day,

                OR: [
                    {
                        facultyId: Number(facultyId),
                    },
                    {
                        sectionId: {
                            in: ids,
                        },
                    },
                    {
                        mergedSections: {
                            some: {
                                sectionId: {
                                    in: ids,
                                },
                            },
                        },
                    },
                    {
                        roomId: Number(roomId),
                    },
                ],

                AND: [
                    {
                        startTime: {
                            lt: endTime,
                        },
                    },

                    {
                        endTime: {
                            gt: startTime,
                        },
                    },
                ],
            },
        });

        if (conflict) {
            return res.status(409).json({
                message:
                    "The selected faculty, section, or room has a schedule conflict.",
            });
        }

        // ----------------------------------------------------
        // CREATE SCHEDULE AND MERGED SECTION LINKS
        // ----------------------------------------------------

        const schedule = await prisma.$transaction(async (tx) => {
            const createdSchedule = await tx.schedule.create({
                data: {
                    courseId: Number(courseId),

                    facultyId: Number(facultyId),

                    sectionId: Number(sectionId),

                    roomId: Number(roomId),

                    academicPeriodId: academicPeriod.id,

                    semester,

                    component,

                    day,

                    startTime,

                    endTime,

                    mergedSections: {
                        create: ids.map((id) => ({
                            section: {
                                connect: {
                                    id,
                                },
                            },
                        })),
                    },
                },

                include: scheduleInclude,
            });

            await tx.auditLog.create({
                data: {
                    userId: req.user?.userId || null,

                    action: "CREATE",

                    module: "SCHEDULE",

                    description: `Created schedule for ${course.code} - ${result.sections.map((item) => item.name).join(", ")}.`,

                    academicYear: academicPeriod.schoolYear,
                },
            });

            return createdSchedule;
        });

        return res.status(201).json({
            message: "Schedule created successfully.",

            schedule,
        });
    } catch (error) {
        console.error("Create schedule error:", error);

        return res.status(500).json({
            message: "Failed to create schedule.",
        });
    }
};

// ============================================================
// UPDATE SCHEDULE
// ============================================================

const updateSchedule = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "Invalid schedule ID.",
            });
        }

        // ----------------------------------------------------
        // EXISTING SCHEDULE
        // ----------------------------------------------------

        const existingSchedule = await prisma.schedule.findFirst({
            where: {
                id,
                academicPeriod: {
                    status: "ACTIVE",
                },
            },
            include: {
                academicPeriod: true,
                section: true,
                mergedSections: {
                    include: {
                        section: true,
                    },
                },
            },
        });

        if (!existingSchedule) {
            return res.status(404).json({
                message: "Schedule not found.",
            });
        }

        const authenticatedUser = await getAuthenticatedUser(req);

        if (!authenticatedUser) {
            return res.status(401).json({
                message: "Authentication required.",
            });
        }

        if (authenticatedUser.role === "PROGRAM_HEAD") {
            if (!authenticatedUser.programId) {
                return res.status(403).json({
                    message: "Program Head does not have a program assigned.",
                });
            }

            const hasUnauthorizedSection = existingSchedule.mergedSections.some(
                (item) =>
                    Number(item.section.programId) !==
                    Number(authenticatedUser.programId)
            ) || Number(existingSchedule.section.programId) !==
                Number(authenticatedUser.programId);

            if (hasUnauthorizedSection) {
                return res.status(403).json({
                    message:
                        "You can only update schedules for sections under your assigned program.",
                });
            }
        }

        // ----------------------------------------------------
        // FINAL VALUES
        // ----------------------------------------------------

        const courseId = req.body.courseId ?? existingSchedule.courseId;

        const facultyId = req.body.facultyId ?? existingSchedule.facultyId;

        const sectionId = Number(
            req.body.sectionId ?? existingSchedule.sectionId
        );

        const existingSectionIds = existingSchedule.mergedSections.length > 0
            ? existingSchedule.mergedSections.map((item) => Number(item.sectionId))
            : [Number(existingSchedule.sectionId)];

        const sectionIds = Array.isArray(req.body.sectionIds)
            ? req.body.sectionIds.map(Number)
            : [
                ...new Set(
                    existingSectionIds.map((existingId) =>
                        existingId === Number(existingSchedule.sectionId)
                            ? sectionId
                            : existingId
                    )
                ),
            ];

        const roomId = req.body.roomId ?? existingSchedule.roomId;

        const semester = req.body.semester ?? existingSchedule.semester;

        const component = req.body.component ?? existingSchedule.component;

        const day = req.body.day ?? existingSchedule.day;

        const startTime = req.body.startTime ?? existingSchedule.startTime;

        const endTime = req.body.endTime ?? existingSchedule.endTime;

        // ----------------------------------------------------
        // TIME RANGE VALIDATION
        // ----------------------------------------------------

        if (timeToMinutes(startTime) >= timeToMinutes(endTime)) {
            return res.status(400).json({
                message: "Start time must be before end time.",
            });
        }

        const eventBlocked = await isWednesdayEventBlocked({
            day,
            startTime,
            endTime,
        });

        if (eventBlocked) {
            return res.status(400).json({
                message:
                    "Schedules are not allowed on Wednesdays from 1:00 PM to 3:00 PM due to the institution-wide event.",
            });
        }

        // ----------------------------------------------------
        // ACADEMIC PERIOD
        // ----------------------------------------------------

        const academicPeriod = existingSchedule.academicPeriod;

        if (academicPeriod.semester !== semester) {
            return res.status(400).json({
                message:
                    "The selected semester must match the schedule's academic period.",
            });
        }

        // ----------------------------------------------------
        // VALIDATE FINAL DATA
        // ----------------------------------------------------

        const result = await validateMergedSections({
            courseId: Number(courseId),
            facultyId: Number(facultyId),
            sectionId: Number(sectionId),
            sectionIds,
            roomId: Number(roomId),
            semester,
            component,
        });

        if (!result.valid) {
            return res.status(result.status).json({
                message: result.message,
            });
        }

        if (Number(result.academicPeriod.id) !== Number(academicPeriod.id)) {
            return res.status(400).json({
                message:
                    "All selected sections must belong to the schedule's academic period.",
            });
        }

        const { course, sections } = result;

        if (authenticatedUser.role === "PROGRAM_HEAD") {
            const hasUnauthorizedSection = sections.some(
                (section) =>
                    Number(section.programId) !==
                    Number(authenticatedUser.programId)
            );

            if (hasUnauthorizedSection) {
                return res.status(403).json({
                    message:
                        "You can only move schedules to sections in your assigned program.",
                });
            }
        }

        // ----------------------------------------------------
        // WEEKLY COURSE COMPONENT DUPLICATE CHECK
        // ----------------------------------------------------

        const weeklyComponentCheck = await validateWeeklyCourseComponent({
            courseId,
            academicPeriodId: academicPeriod.id,
            sectionIds: result.ids,
            component,
            excludeScheduleId: id,
        });

        if (!weeklyComponentCheck.valid) {
            return res.status(409).json({
                message: weeklyComponentCheck.message,
            });
        }

        // ----------------------------------------------------
        // FACULTY AVAILABILITY
        // ----------------------------------------------------

        const isAvailable = await checkFacultyAvailability({
            facultyId,
            day,
            startTime,
            endTime,
        });

        if (!isAvailable) {
            return res.status(400).json({
                message:
                    "The faculty member is not available during the selected time.",
            });
        }

        // ----------------------------------------------------
        // CONFLICT
        // ----------------------------------------------------

        const conflict = await prisma.schedule.findFirst({
            where: {
                academicPeriodId: academicPeriod.id,

                semester,

                day,

                id: {
                    not: id,
                },

                OR: [
                    {
                        facultyId: Number(facultyId),
                    },
                    {
                        sectionId: {
                            in: result.ids,
                        },
                    },
                    {
                        mergedSections: {
                            some: {
                                sectionId: {
                                    in: result.ids,
                                },
                            },
                        },
                    },
                    {
                        roomId: Number(roomId),
                    },
                ],

                AND: [
                    {
                        startTime: {
                            lt: endTime,
                        },
                    },
                    {
                        endTime: {
                            gt: startTime,
                        },
                    },
                ],
            },
        });

        if (conflict) {
            return res.status(409).json({
                message:
                    "The selected faculty, section, or room has a schedule conflict.",
            });
        }

        // ----------------------------------------------------
        // UPDATE
        // ----------------------------------------------------

        const updatedSchedule = await prisma.$transaction(async (tx) => {
            await tx.schedule.update({
                where: {
                    id,
                },

                data: {
                    courseId: Number(courseId),

                    facultyId: Number(facultyId),

                    sectionId: Number(sectionId),

                    roomId: Number(roomId),

                    semester,

                    component,

                    day,

                    startTime,

                    endTime,
                },
            });

            // Replace the schedule's section memberships.
            await tx.scheduleSection.deleteMany({
                where: {
                    scheduleId: id,
                },
            });

            await tx.scheduleSection.createMany({
                data: result.ids.map((mergedSectionId) => ({
                    scheduleId: id,
                    sectionId: mergedSectionId,
                })),
            });

            const updated = await tx.schedule.findUnique({
                where: {
                    id,
                },

                include: scheduleInclude,
            });

            await tx.auditLog.create({
                data: {
                    userId: req.user?.userId || null,

                    action: "UPDATE",

                    module: "SCHEDULE",

                    description: `Updated schedule for ${course.code} - ${sections.map((section) => section.name).join(", ")}.`,

                    academicYear: academicPeriod.schoolYear,
                },
            });

            return updated;
        });

        return res.status(200).json({
            message: "Schedule updated successfully.",

            schedule: updatedSchedule,
        });
    } catch (error) {
        console.error("Update schedule error:", error);

        return res.status(500).json({
            message: "Failed to update schedule.",
        });
    }
};

// ============================================================
// DELETE SCHEDULE
// ============================================================

const deleteSchedule = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "Invalid schedule ID.",
            });
        }

        const schedule = await prisma.schedule.findFirst({
            where: {
                id,

                academicPeriod: {
                    status: "ACTIVE",
                },
            },

            include: {
                course: true,

                section: true,

                mergedSections: {
                    include: {
                        section: true,
                    },
                },

                academicPeriod: true,
            },
        });

        if (!schedule) {
            return res.status(404).json({
                message: "Schedule not found.",
            });
        }

        const authenticatedUser = await getAuthenticatedUser(req);

        if (!authenticatedUser) {
            return res.status(401).json({
                message: "Authentication required.",
            });
        }

        if (authenticatedUser.role === "PROGRAM_HEAD") {
            if (!authenticatedUser.programId) {
                return res.status(403).json({
                    message: "Program Head does not have a program assigned.",
                });
            }

            const hasUnauthorizedSection =
                Number(schedule.section.programId) !==
                Number(authenticatedUser.programId) ||
                schedule.mergedSections.some(
                    (item) =>
                        Number(item.section.programId) !==
                        Number(authenticatedUser.programId)
                );

            if (hasUnauthorizedSection) {
                return res.status(403).json({
                    message:
                        "You can only delete schedules for sections under your assigned program.",
                });
            }
        }

        await prisma.schedule.delete({
            where: {
                id,
            },
        });

        await prisma.auditLog.create({
            data: {
                userId: req.user?.userId || null,

                action: "DELETE",

                module: "SCHEDULE",

                description: `Deleted schedule for ${schedule.course.code} - ${[
                    ...new Set([
                        schedule.section.name,
                        ...schedule.mergedSections.map((item) => item.section.name),
                    ]),
                ].join(", ")}.`,

                academicYear: schedule.academicPeriod.schoolYear,
            },
        });

        return res.status(200).json({
            message: "Schedule deleted successfully.",
        });
    } catch (error) {
        console.error("Delete schedule error:", error);

        return res.status(500).json({
            message: "Failed to delete schedule.",
        });
    }
};

// ============================================================
// GENERATE SCHEDULES
// ============================================================

const generateSchedules = async (req, res) => {
    try {
        const { programId, semester } = req.body;

        const authenticatedUser = await getAuthenticatedUser(req);

        if (!authenticatedUser) {
            return res.status(401).json({
                message: "Authentication required.",
            });
        }

        if (authenticatedUser.role === "PROGRAM_HEAD") {
            if (!authenticatedUser.programId) {
                return res.status(403).json({
                    message: "Program Head does not have a program assigned.",
                });
            }

            if (Number(programId) !== Number(authenticatedUser.programId)) {
                return res.status(403).json({
                    message:
                        "Program Head can only generate schedules for their assigned program.",
                });
            }
        }

        const result = await generateSchedulesService(programId, semester);

        if (result.generated.length === 0) {
            const details = result.failed
                .slice(0, 5)
                .map((failure) => {
                    const course = failure.courseCode ? `${failure.courseCode}: ` : "";

                    return course + failure.reason;
                })
                .join(" | ");

            return res.status(400).json({
                message:
                    details ||
                    "No schedules could be generated for the selected program and semester.",

                ...result,
            });
        }

        return res.status(200).json({
            message: "Schedule generation completed.",

            ...result,
        });
    } catch (error) {
        console.error("Generate schedules error:", error);

        return res.status(400).json({
            message: error.message || "Failed to generate schedules.",
        });
    }
};

// ============================================================
// CONFIRM GENERATED SCHEDULES
// ============================================================

const confirmSchedules = async (req, res) => {
    try {
        const { programId, semester, schedules } = req.body;

        const authenticatedUser = await getAuthenticatedUser(req);

        if (!authenticatedUser) {
            return res.status(401).json({
                message: "Authentication required.",
            });
        }

        if (authenticatedUser.role === "PROGRAM_HEAD") {
            if (!authenticatedUser.programId) {
                return res.status(403).json({
                    message: "Program Head does not have a program assigned.",
                });
            }

            if (Number(programId) !== Number(authenticatedUser.programId)) {
                return res.status(403).json({
                    message:
                        "Program Head can only confirm schedules for their assigned program.",
                });
            }
        }

        // ----------------------------------------------------
        // PROGRAM
        // ----------------------------------------------------

        const program = await prisma.program.findUnique({
            where: {
                id: programId,
            },
        });

        if (!program) {
            return res.status(404).json({
                message: "Program not found.",
            });
        }

        if (program.status !== "ACTIVE") {
            return res.status(400).json({
                message: "The selected program is archived.",
            });
        }

        // ----------------------------------------------------
        // ACADEMIC PERIOD
        // ----------------------------------------------------

        const academicPeriod = await getActiveAcademicPeriod(semester);

        // ----------------------------------------------------
        // DUPLICATE PROPOSAL DETECTION
        // ----------------------------------------------------

        const proposalKeys = new Set();

        for (const schedule of schedules) {
            if (schedule.semester !== semester) {
                return res.status(400).json({
                    message: "One or more generated schedules have an invalid semester.",
                });
            }

            const key = [
                schedule.facultyId,
                schedule.sectionId,
                schedule.roomId,
                schedule.component,
                schedule.day,
                schedule.startTime,
                schedule.endTime,
            ].join("|");

            if (proposalKeys.has(key)) {
                return res.status(409).json({
                    message: "The generated schedules contain duplicate entries.",
                });
            }

            proposalKeys.add(key);
        }

        // ----------------------------------------------------
        // VALIDATE EACH PROPOSAL
        // ----------------------------------------------------

        const validatedSchedules = [];

        for (const schedule of schedules) {
            const sectionIds = Array.isArray(schedule.sectionIds)
                ? [...new Set(schedule.sectionIds.map(Number))]
                : [Number(schedule.sectionId)];


            if (schedule.component === "LECTURE_AND_LAB") {
                return res.status(400).json({
                    message:
                        "Lecture & Lab schedules can only be created manually.",
                });
            }


            const result = await validateMergedSections({
                courseId: Number(schedule.courseId),
                facultyId: Number(schedule.facultyId),
                sectionId: Number(schedule.sectionId),
                sectionIds,
                roomId: Number(schedule.roomId),
                semester,
                component: schedule.component,
            });

            if (!result.valid) {
                return res.status(result.status).json({
                    message: result.message,
                });
            }

            // Program Heads can only confirm schedules for their assigned program.
            // Admins may confirm merged schedules across different programs.
            if (authenticatedUser.role === "PROGRAM_HEAD") {
                const unauthorizedSection = result.sections.find(
                    (section) =>
                        Number(section.programId) !== Number(authenticatedUser.programId)
                );

                if (unauthorizedSection) {
                    return res.status(403).json({
                        message:
                            `Section ${unauthorizedSection.name} is outside your assigned program.`,
                    });
                }
            }

            // Every linked section must belong to the active academic period.
            if (Number(result.academicPeriod.id) !== Number(academicPeriod.id)) {
                return res.status(400).json({
                    message:
                        `One or more sections do not belong to the active ${academicPeriod.schoolYear} ${semester} academic period.`,
                });
            }

            // ----------------------------------------------------
            // WEEKLY COURSE COMPONENT DUPLICATE CHECK
            // ----------------------------------------------------

            const weeklyComponentCheck = await validateWeeklyCourseComponent({
                courseId: Number(schedule.courseId),
                academicPeriodId: academicPeriod.id,
                sectionIds: result.ids,
                component: schedule.component,
            });

            if (!weeklyComponentCheck.valid) {
                return res.status(409).json({
                    message: weeklyComponentCheck.message,
                });
            }

            const eventBlocked = await isWednesdayEventBlocked({
                day: schedule.day,
                startTime: schedule.startTime,
                endTime: schedule.endTime,
            });

            if (eventBlocked) {
                return res.status(400).json({
                    message:
                        "Schedules are not allowed on Wednesdays from 1:00 PM to 3:00 PM due to the institution-wide event.",
                });
            }

            const available = await checkFacultyAvailability({
                facultyId: result.faculty.id,
                day: schedule.day,
                startTime: schedule.startTime,
                endTime: schedule.endTime,
            });

            if (!available) {
                return res.status(400).json({
                    message: `Faculty ${result.faculty.name} is not available on ${schedule.day} from ${schedule.startTime} to ${schedule.endTime}.`,
                });
            }

            validatedSchedules.push({
                courseId: Number(schedule.courseId),
                facultyId: Number(schedule.facultyId),
                sectionId: Number(schedule.sectionId),
                sectionIds: result.ids,
                roomId: Number(schedule.roomId),
                academicPeriodId: academicPeriod.id,
                semester,
                component: schedule.component,
                day: schedule.day,
                startTime: schedule.startTime,
                endTime: schedule.endTime,
            });
        }

        // ----------------------------------------------------
        // CHECK CONFLICTS INSIDE PROPOSAL
        // ----------------------------------------------------

        for (let i = 0; i < validatedSchedules.length; i++) {
            for (let j = i + 1; j < validatedSchedules.length; j++) {
                const a = validatedSchedules[i];
                const b = validatedSchedules[j];

                // ----------------------------------------------------
                // WEEKLY COURSE COMPONENT DUPLICATE CHECK
                // ----------------------------------------------------

                const sharesCourse = a.courseId === b.courseId;

                const sharesSection = a.sectionIds.some(
                    (sectionId) => b.sectionIds.includes(sectionId)
                );

                const sharesComponent = a.component === b.component;

                if (sharesCourse && sharesSection && sharesComponent) {
                    return res.status(409).json({
                        message:
                            "The generated schedules contain duplicate weekly course components for one or more sections.",
                    });
                }

                if (a.day !== b.day) {
                    continue;
                }

                if (!timesOverlap(a.startTime, a.endTime, b.startTime, b.endTime)) {
                    continue;
                }

                const sharedSections = a.sectionIds.some(
                    (sectionId) => b.sectionIds.includes(sectionId)
                );

                if (
                    a.facultyId === b.facultyId ||
                    sharedSections ||
                    a.roomId === b.roomId
                ) {
                    return res.status(409).json({
                        message:
                            "The generated schedules contain a faculty, section, or room conflict.",
                    });
                }
            }
        }

        // ----------------------------------------------------
        // CHECK EXISTING DATABASE SCHEDULES
        // ----------------------------------------------------

        const existingSchedules = await prisma.schedule.findMany({
            where: {
                academicPeriodId: academicPeriod.id,

                semester,

                OR: validatedSchedules.map((schedule) => ({
                    day: schedule.day,

                    AND: [
                        {
                            startTime: {
                                lt: schedule.endTime,
                            },
                        },

                        {
                            endTime: {
                                gt: schedule.startTime,
                            },
                        },
                    ],

                    OR: [
                        {
                            facultyId: schedule.facultyId,
                        },

                        {
                            sectionId: {
                                in: schedule.sectionIds,
                            },
                        },

                        {
                            mergedSections: {
                                some: {
                                    sectionId: {
                                        in: schedule.sectionIds,
                                    },
                                },
                            },
                        },

                        {
                            roomId: schedule.roomId,
                        },
                    ],
                })),
            },
        });

        if (existingSchedules.length > 0) {
            return res.status(409).json({
                message:
                    "One or more generated schedules conflict with existing schedules in the active academic period.",
            });
        }

        // ----------------------------------------------------
        // SAVE ATOMICALLY
        // ----------------------------------------------------

        const createdSchedules = await prisma.$transaction(async (tx) => {
            const created = [];

            for (const schedule of validatedSchedules) {
                const { sectionIds, ...scheduleData } = schedule;

                const savedSchedule = await tx.schedule.create({
                    data: {
                        ...scheduleData,

                        mergedSections: {
                            create: sectionIds.map((sectionId) => ({
                                section: {
                                    connect: {
                                        id: sectionId,
                                    },
                                },
                            })),
                        },
                    },

                    include: scheduleInclude,
                });

                created.push(savedSchedule);
            }

            await tx.auditLog.create({
                data: {
                    userId: req.user?.userId || null,

                    action: "CREATE",

                    module: "SCHEDULE",

                    description: `Confirmed ${created.length} generated schedule(s) for ${program.name}.`,

                    academicYear: academicPeriod.schoolYear,
                },
            });

            return created;
        });

        return res.status(201).json({
            message: "Generated schedules confirmed successfully.",

            academicPeriod: {
                id: academicPeriod.id,

                schoolYear: academicPeriod.schoolYear,

                semester: academicPeriod.semester,
            },

            schedules: createdSchedules,
        });
    } catch (error) {
        console.error("Confirm schedules error:", error);

        return res.status(500).json({
            message: error.message || "Failed to confirm generated schedules.",
        });
    }
};

// ============================================================
// EXPORTS
// ============================================================

module.exports = {
    getSchedules,

    getScheduleById,

    createSchedule,

    updateSchedule,

    deleteSchedule,

    generateSchedules,

    confirmSchedules,
};
