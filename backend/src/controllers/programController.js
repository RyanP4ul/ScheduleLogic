const prisma = require("../config/prisma");
const { Prisma } = require("@prisma/client");


// ============================================================
// GET PROGRAMS
// ============================================================

const getPrograms = async (req, res) => {

    try {

        let where = {};

        // ====================================================
        // PROGRAM HEAD
        // ====================================================

        if (req.user.role === "PROGRAM_HEAD") {

            if (!req.user.programId) {

                return res.status(403).json({
                    message:
                        "Program Head is not assigned to a program"
                });

            }

            where = {
                id: req.user.programId
            };

        }


        // ====================================================
        // GET PROGRAMS
        // ====================================================

        const programs =
            await prisma.program.findMany({

                where,

                include: {

                    _count: {

                        select: {

                            curricula: true,
                            sections: true,
                            users: true

                        }

                    }

                },

                orderBy: {

                    id: "asc"

                }

            });


        return res.status(200).json(programs);

    } catch (error) {

        console.error(
            "Get programs error:",
            error
        );

        return res.status(500).json({

            message:
                "Failed to get programs"

        });

    }

};


// ============================================================
// GET PROGRAM BY ID
// ============================================================

const getProgramById = async (req, res) => {

    try {

        const id =
            Number(req.params.id);


        if (Number.isNaN(id)) {

            return res.status(400).json({

                message:
                    "Invalid program ID"

            });

        }


        // ====================================================
        // PROGRAM HEAD ACCESS CONTROL
        // ====================================================

        if (
            req.user.role === "PROGRAM_HEAD" &&
            Number(req.user.programId) !== id
        ) {

            return res.status(403).json({

                message:
                    "You are not authorized to view this program"

            });

        }


        // ====================================================
        // GET PROGRAM
        // ====================================================

        const program =
            await prisma.program.findUnique({

                where: {

                    id

                },

                include: {

                    curricula: {

                        orderBy: {

                            id: "asc"

                        }

                    },

                    sections: {

                        include: {

                            curriculum: true

                        },

                        orderBy: {

                            id: "asc"

                        }

                    },

                    _count: {

                        select: {

                            users: true,
                            curricula: true,
                            sections: true

                        }

                    }

                }

            });


        if (!program) {

            return res.status(404).json({

                message:
                    "Program not found"

            });

        }


        return res.status(200).json(program);

    } catch (error) {

        console.error(
            "Get program error:",
            error
        );

        return res.status(500).json({

            message:
                "Failed to get program"

        });

    }

};


// ============================================================
// CREATE PROGRAM
// ============================================================

const createProgram = async (req, res) => {

    try {

        const {
            name,
            code,
            department
        } = req.body;

        if (
            typeof name !== "string" ||
            !name.trim() ||
            typeof code !== "string" ||
            !code.trim() ||
            typeof department !== "string" ||
            !department.trim()
        ) {
            return res.status(400).json({
                message: "Program name, code, and department are required."
            });
        }

        const validDepartments = [
            "ICT and Engineering",
            "Business Management",
            "General Education",
            "Criminology",
            "TMHM"
        ];

        if (!validDepartments.includes(department.trim())) {
            return res.status(400).json({
                message: "Invalid department."
            });
        }


        const normalizedCode =
            code.trim().toUpperCase();

        const normalizedName =
            name.trim().replace(/\s+/g, " ");


        const existingProgramByCode =
            await prisma.program.findUnique({

                where: {

                    code:
                        normalizedCode

                }

            });


        if (existingProgramByCode) {

            return res.status(409).json({

                message:
                    existingProgramByCode.status === "ARCHIVED"
                        ? "Program code is already registered (currently archived)"
                        : "Program code is already registered"

            });

        }


        const existingProgramByName =
            await prisma.program.findFirst({

                where: {

                    name: {
                        equals: normalizedName,
                        mode: "insensitive"
                    }

                }

            });


        if (existingProgramByName) {

            return res.status(409).json({

                message:
                    existingProgramByName.status === "ARCHIVED"
                        ? "Program name is already registered (currently archived)"
                        : "Program name is already registered"

            });

        }


        const program =
            await prisma.program.create({

                data: {
                    name: normalizedName,
                    code: normalizedCode,
                    department: department.trim(),
                    status: "ACTIVE"
                },

                include: {

                    _count: {

                        select: {

                            curricula: true,
                            sections: true,
                            users: true

                        }

                    }

                }

            });


        // ====================================================
        // AUDIT LOG
        // ====================================================

        await prisma.auditLog.create({

            data: {

                userId:
                    req.user?.id || null,

                action:
                    "CREATE",

                module:
                    "PROGRAMS",

                description:
                    `Created program ${program.code} - ${program.name}.`

            }

        });


        return res.status(201).json(program);

    } catch (error) {

        console.error(
            "Create program error:",
            error
        );


        if (
            error instanceof
            Prisma.PrismaClientKnownRequestError &&
            error.code === "P2002"
        ) {

            return res.status(409).json({

                message:
                    "Program code is already registered"

            });

        }


        return res.status(500).json({

            message:
                "Failed to create program"

        });

    }

};


// ============================================================
// UPDATE PROGRAM
// ============================================================

const updateProgram = async (req, res) => {

    try {

        const id =
            Number(req.params.id);


        if (Number.isNaN(id)) {

            return res.status(400).json({

                message:
                    "Invalid program ID"

            });

        }


        const existing =
            await prisma.program.findUnique({

                where: {

                    id

                }

            });


        if (!existing) {

            return res.status(404).json({

                message:
                    "Program not found"

            });

        }


        const {
            name,
            code,
            department
        } = req.body;


        const data = {};


        if (name !== undefined) {

            const normalizedName =
                name.trim().replace(/\s+/g, " ");

            const duplicateProgramName =
                await prisma.program.findFirst({
                    where: {
                        id: { not: id },
                        name: {
                            equals: normalizedName,
                            mode: "insensitive"
                        }
                    }
                });

            if (duplicateProgramName) {
                return res.status(409).json({
                    message:
                        duplicateProgramName.status === "ARCHIVED"
                            ? "Program name is already registered (currently archived)"
                            : "Program name is already registered"
                });
            }

            data.name = normalizedName;

        }


        if (code !== undefined) {

            const normalizedCode =
                code.trim().toUpperCase();

            const duplicateProgramCode =
                await prisma.program.findFirst({
                    where: {
                        id: { not: id },
                        code: normalizedCode
                    }
                });

            if (duplicateProgramCode) {
                return res.status(409).json({
                    message:
                        duplicateProgramCode.status === "ARCHIVED"
                            ? "Program code is already registered (currently archived)"
                            : "Program code is already registered"
                });
            }

            data.code = normalizedCode;

        }

        if (department !== undefined) {
            const validDepartments = [
                "ICT and Engineering",
                "Business Management",
                "General Education",
                "Criminology",
                "TMHM"
            ];

            if (
                typeof department !== "string" ||
                !validDepartments.includes(department.trim())
            ) {
                return res.status(400).json({
                    message: "Invalid department."
                });
            }

            data.department = department.trim();
        }

        const program =
            await prisma.program.update({

                where: {

                    id

                },

                data,

                include: {

                    _count: {

                        select: {

                            curricula: true,
                            sections: true,
                            users: true

                        }

                    }

                }

            });


        // ====================================================
        // AUDIT LOG
        // ====================================================

        await prisma.auditLog.create({

            data: {

                userId:
                    req.user?.id || null,

                action:
                    "UPDATE",

                module:
                    "PROGRAMS",

                description:
                    `Updated program ${program.code} - ${program.name}.`

            }

        });


        return res.status(200).json(program);

    } catch (error) {

        console.error(
            "Update program error:",
            error
        );


        if (
            error instanceof
            Prisma.PrismaClientKnownRequestError &&
            error.code === "P2002"
        ) {

            return res.status(409).json({

                message:
                    "Program code is already registered"

            });

        }


        return res.status(500).json({

            message:
                "Failed to update program"

        });

    }

};


// ============================================================
// ARCHIVE PROGRAM
// ============================================================

const archiveProgram = async (req, res) => {

    try {

        const id =
            Number(req.params.id);


        if (Number.isNaN(id)) {

            return res.status(400).json({

                message:
                    "Invalid program ID"

            });

        }


        const program =
            await prisma.program.findUnique({

                where: {

                    id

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
                    "Program is already archived"

            });

        }


        // ====================================================
        // ARCHIVE PROGRAM + AUDIT LOG
        // ====================================================

        const archivedProgram =
            await prisma.$transaction(
                async (tx) => {

                    const updatedProgram =
                        await tx.program.update({

                            where: {

                                id

                            },

                            data: {

                                status:
                                    "ARCHIVED"

                            },

                            include: {

                                _count: {

                                    select: {

                                        curricula: true,
                                        sections: true,
                                        users: true

                                    }

                                }

                            }

                        });


                    await tx.auditLog.create({

                        data: {

                            userId:
                                req.user?.id || null,

                            action:
                                "ARCHIVE",

                            module:
                                "PROGRAMS",

                            description:
                                `Archived program ${updatedProgram.code} - ${updatedProgram.name}.`

                        }

                    });


                    return updatedProgram;

                }
            );


        return res.status(200).json(

            archivedProgram

        );

    } catch (error) {

        console.error(
            "Archive program error:",
            error
        );


        return res.status(500).json({

            message:
                "Failed to archive program"

        });

    }

};


// ============================================================
// RESTORE PROGRAM
// ============================================================

const restoreProgram = async (req, res) => {

    try {

        const id =
            Number(req.params.id);


        if (Number.isNaN(id)) {

            return res.status(400).json({

                message:
                    "Invalid program ID"

            });

        }


        const program =
            await prisma.program.findUnique({

                where: {

                    id

                }

            });


        if (!program) {

            return res.status(404).json({

                message:
                    "Program not found"

            });

        }


        if (program.status === "ACTIVE") {

            return res.status(400).json({

                message:
                    "Program is already active"

            });

        }


        // ====================================================
        // RESTORE PROGRAM + AUDIT LOG
        // ====================================================

        const restoredProgram =
            await prisma.$transaction(
                async (tx) => {

                    const updatedProgram =
                        await tx.program.update({

                            where: {

                                id

                            },

                            data: {

                                status:
                                    "ACTIVE"

                            },

                            include: {

                                _count: {

                                    select: {

                                        curricula: true,
                                        sections: true,
                                        users: true

                                    }

                                }

                            }

                        });


                    await tx.auditLog.create({

                        data: {

                            userId:
                                req.user?.id || null,

                            action:
                                "RESTORE",

                            module:
                                "PROGRAMS",

                            description:
                                `Restored program ${updatedProgram.code} - ${updatedProgram.name}.`

                        }

                    });


                    return updatedProgram;

                }
            );


        return res.status(200).json(

            restoredProgram

        );

    } catch (error) {

        console.error(
            "Restore program error:",
            error
        );


        return res.status(500).json({

            message:
                "Failed to restore program"

        });

    }

};


// ============================================================
// EXPORTS
// ============================================================

module.exports = {

    getPrograms,
    getProgramById,
    createProgram,
    updateProgram,
    archiveProgram,
    restoreProgram

};