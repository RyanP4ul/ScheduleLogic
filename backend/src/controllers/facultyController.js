const prisma = require("../config/prisma");

// ============================================================
// CALCULATE FACULTY ASSIGNED LOAD
// ============================================================

const calculateAssignedLoad = (schedules = []) => {
    const uniqueAssignments = new Map();

    schedules.forEach((schedule) => {
        const sectionIds = [
            schedule.sectionId,
            ...(schedule.mergedSections || []).map(
                (merged) => merged.sectionId
            )
        ];

        const sectionGroup = [
            ...new Set(sectionIds)
        ].sort((a, b) => a - b);

        const assignmentKey = [
            schedule.courseId,
            ...sectionGroup
        ].join("-");

        uniqueAssignments.set(
            assignmentKey,
            Number(schedule.course?.units || 0)
        );
    });

    return Array.from(
        uniqueAssignments.values()
    ).reduce(
        (total, units) => total + units,
        0
    );
};

// ============================================================
// GET FACULTY
// ============================================================

const getFaculty = async (req, res) => {
    try {

        const { userId, role } = req.user;

        const where = {
            role: "FACULTY"
        };

        // ----------------------------------------------------
        // PROGRAM HEAD
        // Only see faculty belonging to their program.
        // ----------------------------------------------------

        if (role === "PROGRAM_HEAD") {

            const currentUser =
                await prisma.user.findUnique({
                    where: {
                        id: userId
                    },

                    select: {
                        programId: true
                    }
                });

            if (!currentUser) {
                return res.status(404).json({
                    message: "User not found"
                });
            }

            if (currentUser.programId === null) {
                return res.status(400).json({
                    message:
                        "Program Head is not assigned to a program"
                });
            }

            where.programId =
                currentUser.programId;
        }

        // ----------------------------------------------------
        // FACULTY
        // Only see themselves.
        // ----------------------------------------------------

        if (role === "FACULTY") {
            where.id = userId;
        }

        const faculty =
            await prisma.user.findMany({

                where,

                select: {

                    id: true,

                    // Employee display ID
                    displayId: true,

                    name: true,

                    email: true,

                    role: true,

                    classification: true,

                    department: true,

                    programId: true,

                    program: {
                        select: {
                            id: true,
                            name: true,
                            code: true
                        }
                    },

                    availabilities: {
                        select: {
                            id: true,
                            day: true,
                            startTime: true,
                            endTime: true
                        },

                        orderBy: {
                            day: "asc"
                        }
                    },

                    schedules: {
                        where: {
                            academicPeriod: {
                                status: "ACTIVE"
                            }
                        },

                        include: {
                            course: true,
                            section: true,
                            room: true,

                            mergedSections: {
                                select: {
                                    sectionId: true
                                }
                            }
                        },

                        orderBy: [
                            {
                                day: "asc"
                            },
                            {
                                startTime: "asc"
                            }
                        ]
                    },

                    createdAt: true,

                    updatedAt: true

                },

                orderBy: {
                    id: "asc"
                }

            });

        const facultyWithLoad = faculty.map((member) => ({
            ...member,
            assignedLoad: calculateAssignedLoad(member.schedules)
        }));

        res.status(200).json(facultyWithLoad);

    } catch (error) {

        console.error(
            "Get faculty error:",
            error
        );

        res.status(500).json({
            message: "Failed to get faculty"
        });

    }
};

// ============================================================
// GET FACULTY BY ID
// ============================================================

const getFacultyById = async (req, res) => {

    try {

        const id =
            Number(req.params.id);

        if (Number.isNaN(id)) {

            return res.status(400).json({
                message: "Invalid faculty ID"
            });

        }

        const { userId, role } =
            req.user;

        // ----------------------------------------------------
        // FIND FACULTY
        // ----------------------------------------------------

        const faculty =
            await prisma.user.findFirst({

                where: {
                    id,
                    role: "FACULTY"
                },

                select: {

                    id: true,

                    // Employee display ID
                    displayId: true,

                    name: true,

                    email: true,

                    role: true,

                    classification: true,

                    department: true,

                    programId: true,

                    program: {
                        select: {
                            id: true,
                            name: true,
                            code: true
                        }
                    },

                    availabilities: {
                        select: {
                            id: true,
                            day: true,
                            startTime: true,
                            endTime: true
                        },

                        orderBy: {
                            day: "asc"
                        }
                    },

                    schedules: {
                        include: {

                            course: true,

                            section: true,

                            room: true

                        },

                        orderBy: [
                            {
                                day: "asc"
                            },

                            {
                                startTime: "asc"
                            }
                        ]
                    },

                    createdAt: true,

                    updatedAt: true

                }

            });

        if (!faculty) {

            return res.status(404).json({
                message: "Faculty not found"
            });

        }

        // ----------------------------------------------------
        // FACULTY ACCESS
        // ----------------------------------------------------

        if (
            role === "FACULTY" &&
            faculty.id !== userId
        ) {

            return res.status(403).json({
                message:
                    "You can only access your own faculty information"
            });

        }

        // ----------------------------------------------------
        // PROGRAM HEAD ACCESS
        // ----------------------------------------------------

        if (role === "PROGRAM_HEAD") {

            const currentUser =
                await prisma.user.findUnique({

                    where: {
                        id: userId
                    },

                    select: {
                        programId: true
                    }

                });

            if (!currentUser) {

                return res.status(404).json({
                    message: "User not found"
                });

            }

            if (
                currentUser.programId === null ||
                faculty.programId !== currentUser.programId
            ) {

                return res.status(403).json({
                    message:
                        "You do not have access to this faculty member"
                });

            }

        }

        const activeScheduleCount = await prisma.schedule.count({
            where: {
                facultyId: id,
                academicPeriod: {
                    status: "ACTIVE"
                }
            }
        });

        res.status(200).json({
            ...faculty,
            hasActiveSchedules: activeScheduleCount > 0
        });

    } catch (error) {

        console.error(
            "Get faculty by ID error:",
            error
        );

        res.status(500).json({
            message: "Failed to get faculty"
        });

    }

};

// ============================================================
// GET FACULTY SCHEDULES
// ============================================================

const getFacultySchedules = async (req, res) => {

    try {

        const id =
            Number(req.params.id);

        if (Number.isNaN(id)) {

            return res.status(400).json({
                message: "Invalid faculty ID"
            });

        }

        const { userId, role } =
            req.user;

        // ----------------------------------------------------
        // CHECK FACULTY
        // ----------------------------------------------------

        const faculty =
            await prisma.user.findFirst({

                where: {
                    id,
                    role: "FACULTY"
                },

                select: {
                    id: true,
                    programId: true
                }

            });

        if (!faculty) {

            return res.status(404).json({
                message: "Faculty not found"
            });

        }

        // ----------------------------------------------------
        // FACULTY ACCESS
        // ----------------------------------------------------

        if (
            role === "FACULTY" &&
            faculty.id !== userId
        ) {

            return res.status(403).json({
                message:
                    "You can only access your own schedules"
            });

        }

        // ----------------------------------------------------
        // PROGRAM HEAD ACCESS
        // ----------------------------------------------------

        if (role === "PROGRAM_HEAD") {

            const currentUser =
                await prisma.user.findUnique({

                    where: {
                        id: userId
                    },

                    select: {
                        programId: true
                    }

                });

            if (!currentUser) {

                return res.status(404).json({
                    message: "User not found"
                });

            }

            if (
                currentUser.programId === null ||
                faculty.programId !== currentUser.programId
            ) {

                return res.status(403).json({
                    message:
                        "You do not have access to this faculty member's schedules"
                });

            }

        }

        // ----------------------------------------------------
        // GET SCHEDULES
        // Only schedules from the active academic period.
        // ----------------------------------------------------

        const schedules =
            await prisma.schedule.findMany({

                where: {
                    facultyId: id,

                    academicPeriod: {
                        status: "ACTIVE"
                    }
                },

                include: {

                    course: true,

                    section: {
                        include: {
                            program: true
                        }
                    },

                    room: true,

                    academicPeriod: true

                },

                orderBy: [
                    {
                        day: "asc"
                    },

                    {
                        startTime: "asc"
                    }
                ]

            });

        res.status(200).json(schedules);

    } catch (error) {

        console.error(
            "Get faculty schedules error:",
            error
        );

        res.status(500).json({
            message: "Failed to get faculty schedules"
        });

    }

};

// ============================================================
// EXPORTS
// ============================================================

module.exports = {
    getFaculty,
    getFacultyById,
    getFacultySchedules
};