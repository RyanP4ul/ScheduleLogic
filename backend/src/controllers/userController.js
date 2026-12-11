const prisma = require("../config/prisma");
const bcrypt = require("bcryptjs");
const { Prisma } = require("@prisma/client");

const {
    createAuditLog
} = require("../services/auditLogService");

const {
    sendTemporaryPasswordEmail
} = require("../services/emailService");

// ============================================================
// PASSWORD VALIDATION
// ============================================================

const validatePassword = (password) => {
    return (
        typeof password === "string" &&
        password.length >= 8 &&
        /[A-Z]/.test(password) &&
        /[a-z]/.test(password) &&
        /[0-9]/.test(password) &&
        /[^A-Za-z0-9\s]/.test(password)
    );
};

const PASSWORD_REQUIREMENTS_MESSAGE =
    "Password must contain at least 8 characters, one uppercase letter, one lowercase letter, one number, and one special character.";


const isValidName = (name) =>
    typeof name === "string" &&
    /^[\p{L}\p{M} .'\u2019-]+$/u.test(name.trim());

const CANONICAL_DEPARTMENTS = {
    "ICT AND ENGINEERING": "ICT and Engineering",
    "ICT": "ICT and Engineering",
    "BUSINESS MANAGEMENT": "Business Management",
    "BUSINESS AND MANAGEMENT": "Business Management",
    "GENERAL EDUCATION": "General Education",
    "GEN ED": "General Education",
    "CRIMINOLOGY": "Criminology",
    "TMHM": "TMHM"
};

const normalizeDepartment = (department) => {
    if (typeof department !== "string") {
        return "";
    }

    const trimmed = department.trim().replace(/\s+/g, " ");

    if (!trimmed) {
        return "";
    }

    return CANONICAL_DEPARTMENTS[trimmed.toUpperCase()] || trimmed;
};
// ============================================================
// GENERATE EMPLOYEE DISPLAY ID
// ============================================================
// Format:
// EMP-YYYY-0001
// EMP-YYYY-0002
// EMP-YYYY-0003
//
// The year comes from the account creation year.
// The sequence starts at 0001 for each year.
// ============================================================

const generateEmployeeDisplayId = async () => {
    const currentYear =
        new Date().getFullYear();

    const prefix =
        `EMP-${currentYear}-`;

    const latestEmployee =
        await prisma.user.findFirst({
            where: {
                displayId: {
                    startsWith: prefix
                }
            },

            orderBy: {
                displayId: "desc"
            },

            select: {
                displayId: true
            }
        });

    let nextNumber = 1;

    if (latestEmployee?.displayId) {

        const match =
            latestEmployee.displayId.match(
                new RegExp(
                    `^EMP-${currentYear}-(\\d+)$`
                )
            );

        if (match) {
            nextNumber =
                Number(match[1]) + 1;
        }
    }

    return `${prefix}${String(nextNumber).padStart(4, "0")}`;
};


// ============================================================
// USER SELECT
// ============================================================

const userSelect = {
    id: true,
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
            code: true,
            status: true
        }
    },

    availabilities: {
        orderBy: {
            id: "asc"
        }
    },

    createdAt: true,
    updatedAt: true
};

// ============================================================
// USER SELECT WITH ACTIVE SCHEDULES
// ============================================================

const facultyLoadSelect = {
    ...userSelect,

    schedules: {
        where: {
            academicPeriod: {
                status: "ACTIVE"
            }
        },

        select: {
            courseId: true,
            sectionId: true,

            course: {
                select: {
                    units: true
                }
            },

            mergedSections: {
                select: {
                    sectionId: true
                }
            }
        }
    }
};


// ============================================================
// CALCULATE FACULTY ASSIGNED LOAD
// ============================================================


const calculateAssignedLoad = (schedules = []) => {
    const uniqueAssignments = new Map();

    schedules.forEach((schedule) => {
        // Primary section + merged sections
        const sectionIds = [
            schedule.sectionId,
            ...schedule.mergedSections.map(
                (merged) => merged.sectionId
            )
        ];

        // Remove duplicates and sort section IDs
        const sectionGroup = [
            ...new Set(sectionIds)
        ].sort((a, b) => a - b);

        // Same course + same section group = one assignment
        const assignmentKey = [
            schedule.courseId,
            ...sectionGroup
        ].join("-");

        uniqueAssignments.set(
            assignmentKey,
            schedule.course.units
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
// GET ALL USERS
// ============================================================

const getUsers = async (req, res) => {
    try {

        const users =
            await prisma.user.findMany({
                select: facultyLoadSelect,

                orderBy: {
                    id: "asc"
                }
            });

        const usersWithLoads = users.map((user) => {
            const { schedules, ...userData } = user;

            return {
                ...userData,
                department: userData.department
                    ? normalizeDepartment(userData.department)
                    : userData.department,
                assignedLoad: calculateAssignedLoad(schedules)
            };
        });

        return res.status(200).json(usersWithLoads);
    } catch (error) {

        console.error(error);

        return res.status(500).json({
            message: "Failed to get users"
        });
    }
};

// ============================================================
// GET FACULTY BY DEPARTMENT
// ============================================================
// ADMIN:
//   Returns all faculty.
//
// PROGRAM HEAD:
//   Returns only faculty from the Program Head's department.
//
// The department is taken from the authenticated user's account.
// It is NOT supplied by the frontend.
// ============================================================

const getFacultyByDepartment = async (req, res) => {
    try {

        if (!req.user || !req.user.userId) {
            return res.status(401).json({
                message: "Authentication required"
            });
        }

        // ----------------------------------------------------
        // GET AUTHENTICATED USER
        // ----------------------------------------------------

        const authenticatedUser =
            await prisma.user.findUnique({
                where: {
                    id: req.user.userId
                },

                select: {
                    id: true,
                    role: true,
                    department: true,
                    programId: true
                }
            });

        if (!authenticatedUser) {
            return res.status(404).json({
                message: "Authenticated user not found"
            });
        }

        // ----------------------------------------------------
        // DETERMINE DEPARTMENT FILTER
        // ----------------------------------------------------

        let departmentFilter =
            undefined;

        // Program Heads can ONLY access
        // their own department.
        if (
            authenticatedUser.role ===
            "PROGRAM_HEAD"
        ) {

            if (!authenticatedUser.department) {
                return res.status(400).json({
                    message:
                        "Program Head does not have a department assigned"
                });
            }

            departmentFilter =
                authenticatedUser.department;
        }

        // ----------------------------------------------------
        // GET FACULTY
        // ----------------------------------------------------

        // ----------------------------------------------------
        // GET FACULTY
        // ----------------------------------------------------

        let facultyWhere = {
            role: "FACULTY"
        };

        if (authenticatedUser.role === "PROGRAM_HEAD") {

            if (!authenticatedUser.programId) {
                return res.status(400).json({
                    message:
                        "Program Head does not have a program assigned"
                });
            }

            facultyWhere.OR = [
                // Faculty assigned to the Program Head's program
                {
                    programId: authenticatedUser.programId
                },

                // Faculty from other departments who teach
                // sections belonging to the Program Head's program
                {
                    schedules: {
                        some: {
                            academicPeriod: {
                                status: "ACTIVE"
                            },

                            OR: [
                                {
                                    section: {
                                        programId:
                                            authenticatedUser.programId
                                    }
                                },
                                {
                                    mergedSections: {
                                        some: {
                                            section: {
                                                programId:
                                                    authenticatedUser.programId
                                            }
                                        }
                                    }
                                }
                            ]
                        }
                    }
                }
            ];
        }

        const faculty =
            await prisma.user.findMany({

                where: facultyWhere,

                select: facultyLoadSelect,

                orderBy: {
                    id: "asc"
                }
            });

        const facultyWithLoads = faculty.map((member) => {
            const { schedules, ...facultyData } = member;

            return {
                ...facultyData,
                assignedLoad: calculateAssignedLoad(schedules),
                hasActiveSchedules: schedules.length > 0
            };
        });

        return res.status(200).json(facultyWithLoads);

    } catch (error) {

        console.error(error);

        return res.status(500).json({
            message:
                "Failed to get faculty by department"
        });
    }
};

// ============================================================
// GET USER BY ID
// ============================================================

const getUserById = async (req, res) => {
    try {

        const id =
            Number(req.params.id);

        if (
            !Number.isInteger(id) ||
            id <= 0
        ) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        const user =
            await prisma.user.findUnique({
                where: {
                    id
                },

                select: userSelect
            });

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        const activeScheduleCount =
            await prisma.schedule.count({
                where: {
                    facultyId: id,
                    academicPeriod: {
                        status: "ACTIVE"
                    }
                }
            });

        return res.status(200).json({
            ...user,
            hasActiveSchedules: activeScheduleCount > 0
        });

    } catch (error) {

        console.error(error);

        return res.status(500).json({
            message: "Failed to get user"
        });
    }
};

// ============================================================
// VALIDATE PROGRAM ASSIGNMENT
// ============================================================

const validateProgramAssignment = async (
    role,
    programId
) => {

    // ADMIN must not have a program.
    if (role === "ADMIN") {

        if (
            programId !== null &&
            programId !== undefined
        ) {
            return {
                valid: false,
                status: 400,
                message:
                    "Admin users cannot be assigned to a program"
            };
        }

        return {
            valid: true,
            programId: null
        };
    }

    // Faculty and Program Head require a program.
    if (
        role === "FACULTY" ||
        role === "PROGRAM_HEAD"
    ) {

        if (
            programId === null ||
            programId === undefined
        ) {
            return {
                valid: false,
                status: 400,
                message:
                    "Faculty and Program Head users must be assigned to a program"
            };
        }
    }

    // No program.
    if (
        programId === null ||
        programId === undefined ||
        programId === ""
    ) {
        return {
            valid: true,
            programId: null
        };
    }

    const parsedProgramId =
        Number(programId);

    if (
        !Number.isInteger(parsedProgramId) ||
        parsedProgramId <= 0
    ) {
        return {
            valid: false,
            status: 400,
            message: "Invalid program ID"
        };
    }

    const program =
        await prisma.program.findUnique({
            where: {
                id: parsedProgramId
            }
        });

    if (!program) {
        return {
            valid: false,
            status: 404,
            message: "Program not found"
        };
    }

    if (program.status !== "ACTIVE") {
        return {
            valid: false,
            status: 400,
            message:
                "Users can only be assigned to active programs"
        };
    }

    return {
        valid: true,
        programId: parsedProgramId
    };
};

// ============================================================
// PREPARE AVAILABILITY
// ============================================================

const prepareAvailability = (
    availability
) => {

    if (!Array.isArray(availability)) {
        return [];
    }

    return availability
        .filter(item => item.available)
        .map(item => ({
            day: item.day,
            startTime: item.startTime,
            endTime: item.endTime
        }));
};

// ============================================================
// CREATE USER
// ============================================================

const createUser = async (req, res) => {
    try {

        const {
            name,
            email,
            password,
            role,
            programId,
            classification,
            department,
            availability
        } = req.body;

        // ----------------------------------------------------
        // NAME VALIDATION
        // ----------------------------------------------------

        if (!isValidName(name)) {
            return res.status(400).json({
                message: "Name contains invalid characters."
            });
        }

        // ----------------------------------------------------
        // PROGRAM HEAD RESTRICTION
        // ----------------------------------------------------
        // Program Heads can only create Faculty accounts
        // under their own assigned program.
        // ----------------------------------------------------

        let finalRole = role;
        let finalProgramId = programId;

        if (req.user?.role === "PROGRAM_HEAD") {

            if (!req.user.programId) {
                return res.status(403).json({
                    message:
                        "Program Head is not assigned to a program"
                });
            }

            // Program Heads can only create Faculty.
            if (role !== "FACULTY") {
                return res.status(403).json({
                    message:
                        "Program Heads can only create Faculty accounts"
                });
            }

            // Ignore any programId supplied by the frontend.
            finalProgramId =
                req.user.programId;
        }

        // ----------------------------------------------------
        // DEPARTMENT
        // ----------------------------------------------------

        const normalizedDepartment =
            normalizeDepartment(department);

        if (
            (finalRole === "FACULTY" ||
                finalRole === "PROGRAM_HEAD") &&
            !normalizedDepartment
        ) {
            return res.status(400).json({
                message:
                    "Department is required for faculty members"
            });
        }

        // ----------------------------------------------------
        // CLASSIFICATION
        // ----------------------------------------------------

        const finalClassification =
            classification ||
            "FULL_TIME";

        // Classification only matters for faculty.
        const savedClassification =
            finalRole === "FACULTY"
                ? finalClassification
                : "FULL_TIME";

        // ----------------------------------------------------
        // PROGRAM
        // ----------------------------------------------------

        const programResult =
            await validateProgramAssignment(
                finalRole,
                finalProgramId
            );

        if (!programResult.valid) {
            return res.status(
                programResult.status
            ).json({
                message:
                    programResult.message
            });
        }

        // ----------------------------------------------------
        // EMAIL
        // ----------------------------------------------------

        const normalizedEmail =
            email.trim().toLowerCase();

        const existingUser =
            await prisma.user.findUnique({
                where: {
                    email: normalizedEmail
                }
            });

        if (existingUser) {
            return res.status(409).json({
                message:
                    "Email is already registered"
            });
        }

        // ----------------------------------------------------
        // PASSWORD
        // ----------------------------------------------------

        if (!validatePassword(password)) {
            return res.status(400).json({
                message: PASSWORD_REQUIREMENTS_MESSAGE
            });
        }

        const hashedPassword =
            await bcrypt.hash(
                password,
                12
            );

        // ----------------------------------------------------
        // AVAILABILITY
        // ----------------------------------------------------

        const validAvailability =
            finalRole === "FACULTY"
                ? prepareAvailability(
                    availability
                )
                : [];

        // ----------------------------------------------------
        // EMPLOYEE DISPLAY ID
        // ----------------------------------------------------

        const displayId =
            await generateEmployeeDisplayId();

        // ----------------------------------------------------
        // CREATE USER
        // ----------------------------------------------------

        const user =
            await prisma.user.create({

                data: {

                    displayId,

                    name:
                        name.trim(),

                    email:
                        normalizedEmail,

                    password:
                        hashedPassword,

                    mustChangePassword:
                        finalRole === "FACULTY" ||
                        finalRole === "PROGRAM_HEAD",

                    role:
                        finalRole,

                    classification:
                        savedClassification,

                    department:
                        finalRole === "FACULTY" ||
                            finalRole === "PROGRAM_HEAD"
                            ? normalizedDepartment
                            : null,

                    programId:
                        programResult.programId,

                    availabilities: {
                        create:
                            validAvailability
                    }
                },

                select: userSelect
            });

        // ----------------------------------------------------
        // AUDIT
        // ----------------------------------------------------

        await createAuditLog({
            userId:
                req.user?.userId ||
                null,

            action: "CREATE",

            module:
                "USER_MANAGEMENT",

            description:
                `Created ${finalRole.toLowerCase()} account for ${user.name}`,

            ipAddress:
                req.ip
        });

        // ----------------------------------------------------
        // SEND TEMPORARY PASSWORD EMAIL
        // ----------------------------------------------------

        if (
            finalRole === "FACULTY" ||
            finalRole === "PROGRAM_HEAD"
        ) {
            try {
                await sendTemporaryPasswordEmail({
                    name: user.name,
                    email: user.email,
                    password
                });

                console.log(
                    `Temporary password email accepted for ${user.email}`
                );

            } catch (emailError) {

                console.error(
                    "Temporary password email failed:",
                    emailError.message
                );

            }
        }

        return res.status(201).json(user);

    } catch (error) {

        console.error(error);

        if (
            error instanceof
            Prisma.PrismaClientKnownRequestError &&
            error.code === "P2002"
        ) {
            return res.status(409).json({
                message:
                    "Employee ID or email already exists"
            });
        }

        return res.status(500).json({
            message:
                "Failed to create user"
        });
    }
};

// ============================================================
// UPDATE USER
// ============================================================

const updateUser = async (req, res) => {
    try {

        const id =
            Number(req.params.id);

        if (
            !Number.isInteger(id) ||
            id <= 0
        ) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        // ----------------------------------------------------
        // EXISTING USER
        // ----------------------------------------------------

        const existingUser =
            await prisma.user.findUnique({
                where: {
                    id
                }
            });

        if (!existingUser) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        // ----------------------------------------------------
        // FACULTY AVAILABILITY LOCK
        // ----------------------------------------------------

        const availabilityWasSubmitted =
            Object.prototype.hasOwnProperty.call(
                req.body,
                "availability"
            );

        if (
            (
                req.user?.role === "ADMIN" ||
                req.user?.role === "PROGRAM_HEAD"
            ) &&
            existingUser.role === "FACULTY" &&
            availabilityWasSubmitted
        ) {
            const activeScheduleCount =
                await prisma.schedule.count({
                    where: {
                        facultyId: id,
                        academicPeriod: {
                            status: "ACTIVE"
                        }
                    }
                });

            if (activeScheduleCount > 0) {
                return res.status(409).json({
                    message:
                        "Faculty availability cannot be changed because this faculty member already has schedules in the active academic period."
                });
            }
        }


        // ----------------------------------------------------
        // PROGRAM HEAD RESTRICTIONS
        // ----------------------------------------------------
        // Program Heads can only edit Faculty members
        // assigned to their own program.
        //
        // They cannot modify:
        // - role
        // - program
        // - department
        // - password
        // ----------------------------------------------------

        if (req.user?.role === "PROGRAM_HEAD") {

            if (!req.user.programId) {
                return res.status(403).json({
                    message:
                        "Program Head is not assigned to a program"
                });
            }

            // Can only edit Faculty.
            if (existingUser.role !== "FACULTY") {
                return res.status(403).json({
                    message:
                        "Program Heads can only edit Faculty accounts"
                });
            }

            // Can only edit Faculty from their own program.
            if (
                existingUser.programId !==
                req.user.programId
            ) {
                return res.status(403).json({
                    message:
                        "You can only edit Faculty members from your own program"
                });
            }

            // Program Heads cannot modify protected fields.
            const protectedFields = [
                "role",
                "programId",
                "department",
                "password"
            ];

            const attemptedProtectedField =
                protectedFields.find(
                    (field) =>
                        Object.prototype.hasOwnProperty.call(
                            req.body,
                            field
                        )
                );

            if (attemptedProtectedField) {
                return res.status(403).json({
                    message:
                        `Program Heads cannot modify ${attemptedProtectedField}`
                });
            }
        }

        const {
            name,
            email,
            password,
            role,
            programId,
            classification,
            department,
            availability
        } = req.body;

        // ----------------------------------------------------
        // NAME VALIDATION
        // ----------------------------------------------------

        if (name !== undefined && !isValidName(name)) {
            return res.status(400).json({
                message: "Name contains invalid characters."
            });
        }

        // ----------------------------------------------------
        // DETERMINE FINAL VALUES
        // ----------------------------------------------------

        const finalRole =
            role ??
            existingUser.role;

        const finalClassification =
            classification ??
            existingUser.classification;

        const finalProgramId =
            programId !== undefined
                ? programId
                : existingUser.programId;

        const finalDepartment =
            department !== undefined
                ? normalizeDepartment(department)
                : existingUser.department
                    ? normalizeDepartment(existingUser.department)
                    : existingUser.department;

        // ----------------------------------------------------
        // DEPARTMENT VALIDATION
        // ----------------------------------------------------

        if ((finalRole === "FACULTY" || finalRole === "PROGRAM_HEAD") && !finalDepartment) {
            return res.status(400).json({
                message:
                    "Department is required for faculty and program head users"
            });
        }

        // ----------------------------------------------------
        // PROGRAM VALIDATION
        // ----------------------------------------------------

        const programResult =
            await validateProgramAssignment(
                finalRole,
                finalProgramId
            );

        if (!programResult.valid) {
            return res.status(
                programResult.status
            ).json({
                message:
                    programResult.message
            });
        }

        // ----------------------------------------------------
        // EMAIL
        // ----------------------------------------------------

        let normalizedEmail =
            existingUser.email;

        if (email !== undefined) {

            normalizedEmail =
                email.trim().toLowerCase();

            if (
                normalizedEmail !==
                existingUser.email
            ) {

                const emailExists =
                    await prisma.user.findUnique({
                        where: {
                            email:
                                normalizedEmail
                        }
                    });

                if (emailExists) {
                    return res.status(409).json({
                        message:
                            "Email is already registered"
                    });
                }
            }
        }

        // ----------------------------------------------------
        // BUILD USER UPDATE
        // ----------------------------------------------------

        const data = {};

        if (name !== undefined) {
            data.name =
                name.trim();
        }

        if (email !== undefined) {
            data.email =
                normalizedEmail;
        }

        if (role !== undefined) {
            data.role =
                finalRole;
        }

        if (
            classification !== undefined ||
            finalRole !== existingUser.role
        ) {
            data.classification =
                finalRole === "FACULTY"
                    ? finalClassification
                    : "FULL_TIME";
        }

        if (department !== undefined || finalRole !== existingUser.role) {
            data.department =
                finalRole === "FACULTY" ||
                    finalRole === "PROGRAM_HEAD"
                    ? finalDepartment
                    : null;
        }

        if (
            programId !== undefined ||
            finalRole === "ADMIN"
        ) {
            data.programId =
                programResult.programId;
        }

        // ----------------------------------------------------
        // UPDATE PASSWORD
        // ----------------------------------------------------

        if (password !== undefined) {

            if (!validatePassword(password)) {
                return res.status(400).json({
                    message: PASSWORD_REQUIREMENTS_MESSAGE
                });
            }

            data.password =
                await bcrypt.hash(
                    password,
                    12
                );
        }

        // ----------------------------------------------------
        // TRANSACTION
        // ----------------------------------------------------

        const updatedUser =
            await prisma.$transaction(
                async (tx) => {

                    await tx.user.update({
                        where: {
                            id
                        },

                        data
                    });

                    // ----------------------------------------
                    // ADMIN
                    // ----------------------------------------

                    if (
                        finalRole === "ADMIN"
                    ) {

                        await tx.facultyAvailability
                            .deleteMany({
                                where: {
                                    facultyId:
                                        id
                                }
                            });
                    }

                    // ----------------------------------------
                    // FACULTY
                    // ----------------------------------------

                    else if (
                        finalRole === "FACULTY" &&
                        Array.isArray(
                            availability
                        )
                    ) {

                        const validAvailability =
                            prepareAvailability(
                                availability
                            );

                        await tx.facultyAvailability
                            .deleteMany({
                                where: {
                                    facultyId:
                                        id
                                }
                            });

                        if (
                            validAvailability.length >
                            0
                        ) {

                            await tx.facultyAvailability
                                .createMany({

                                    data:
                                        validAvailability
                                            .map(
                                                item => ({
                                                    facultyId:
                                                        id,

                                                    day:
                                                        item.day,

                                                    startTime:
                                                        item.startTime,

                                                    endTime:
                                                        item.endTime
                                                })
                                            )
                                });
                        }
                    }

                    return tx.user.findUnique({
                        where: {
                            id
                        },

                        select:
                            userSelect
                    });
                }
            );

        // ----------------------------------------------------
        // AUDIT
        // ----------------------------------------------------

        await createAuditLog({
            userId:
                req.user?.userId ||
                null,

            action:
                "UPDATE",

            module:
                "USER_MANAGEMENT",

            description:
                `Updated ${updatedUser.role.toLowerCase()} account for ${updatedUser.name}`,

            ipAddress:
                req.ip
        });

        return res.status(200).json(
            updatedUser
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
                    "Employee ID or email already exists"
            });
        }

        return res.status(500).json({
            message:
                "Failed to update user"
        });
    }
};

// ============================================================
// DELETE USER
// ============================================================

const deleteUser = async (req, res) => {
    try {

        const id =
            Number(req.params.id);

        if (
            !Number.isInteger(id) ||
            id <= 0
        ) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        const existingUser =
            await prisma.user.findUnique({
                where: {
                    id
                }
            });

        if (!existingUser) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        // ----------------------------------------------------
        // SELF DELETE
        // ----------------------------------------------------

        if (
            req.user &&
            req.user.userId === id
        ) {
            return res.status(400).json({
                message:
                    "You cannot delete your own account"
            });
        }

        // ----------------------------------------------------
        // CHECK SCHEDULES
        // ----------------------------------------------------

        const scheduleCount =
            await prisma.schedule.count({
                where: {
                    facultyId:
                        id
                }
            });

        if (scheduleCount > 0) {
            return res.status(409).json({
                message:
                    "Cannot delete a user assigned to existing schedules"
            });
        }

        // ----------------------------------------------------
        // DELETE
        // ----------------------------------------------------

        await prisma.user.delete({
            where: {
                id
            }
        });

        // ----------------------------------------------------
        // AUDIT
        // ----------------------------------------------------

        await createAuditLog({
            userId:
                req.user?.userId ||
                null,

            action:
                "DELETE",

            module:
                "USER_MANAGEMENT",

            description:
                `Deleted user account for ${existingUser.name}`,

            ipAddress:
                req.ip
        });

        return res.status(204).send();

    } catch (error) {

        console.error(error);

        return res.status(500).json({
            message:
                "Failed to delete user"
        });
    }
};

// ============================================================
// EXPORTS
// ============================================================

module.exports = {
    getUsers,
    getFacultyByDepartment,
    getUserById,
    createUser,
    updateUser,
    deleteUser
};