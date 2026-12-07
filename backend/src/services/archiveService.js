const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();


// ============================================================
// GENERATE REFERENCE ID
// ============================================================

const generateReferenceId = async () => {

    const year = new Date().getFullYear();

    const prefix = `ARC-${year}-`;

    const latestArchive = await prisma.archive.findFirst({

        where: {

            referenceId: {

                startsWith: prefix

            }

        },

        orderBy: {

            id: "desc"

        }

    });


    let nextNumber = 1;


    if (latestArchive) {

        const parts =
            latestArchive.referenceId.split("-");

        const lastNumber =
            Number(parts[2]);


        if (!Number.isNaN(lastNumber)) {

            nextNumber =
                lastNumber + 1;

        }

    }


    return `${prefix}${String(nextNumber).padStart(3, "0")}`;

};


// ============================================================
// GET ALL ARCHIVES
// ============================================================

const getArchives = async ({

    search,

    academicYear,

    category,

    semester,

    status

} = {}) => {

    const where = {};


    // --------------------------------------------------------
    // SEARCH
    // --------------------------------------------------------

    if (search) {

        where.OR = [

            {

                referenceId: {

                    contains: search,

                    mode: "insensitive"

                }

            },

            {

                fileName: {

                    contains: search,

                    mode: "insensitive"

                }

            },

            {

                description: {

                    contains: search,

                    mode: "insensitive"

                }

            }

        ];

    }


    // --------------------------------------------------------
    // FILTERS
    // --------------------------------------------------------

    if (academicYear) {

        where.academicYear =
            academicYear;

    }


    if (category) {

        where.category =
            category;

    }


    if (semester) {

        where.semester =
            semester;

    }


    if (status) {

        where.status =
            status;

    }


    // --------------------------------------------------------
    // QUERY
    // --------------------------------------------------------

    return prisma.archive.findMany({

        where,

        orderBy: {

            archivedAt: "desc"

        }

    });

};


// ============================================================
// GET ARCHIVE BY ID
// ============================================================

const getArchiveById = async (id) => {

    return prisma.archive.findUnique({

        where: {

            id: Number(id)

        }

    });

};


// ============================================================
// GET SEMESTER ARCHIVE DETAILS
// ============================================================

const getSemesterArchiveDetails = async (id) => {

    const archive =
        await prisma.archive.findUnique({

            where: {

                id: Number(id)

            }

        });


    if (!archive) {

        return null;

    }


    // --------------------------------------------------------
    // Only semester archives have database-backed
    // academic records to inspect.
    // --------------------------------------------------------

    if (archive.category !== "SEMESTER") {

        return {

            archive,

            academicPeriod: null,

            curriculums: [],

            sections: [],

            schedules: []

        };

    }


    // --------------------------------------------------------
    // FIND THE ACADEMIC PERIOD
    // --------------------------------------------------------

    const academicPeriod =
        await prisma.academicPeriod.findUnique({

            where: {

                schoolYear_semester: {

                    schoolYear:
                        archive.academicYear,

                    semester:
                        archive.semester

                }

            }

        });


    if (!academicPeriod) {

        return {

            archive,

            academicPeriod: null,

            curriculums: [],

            sections: [],

            schedules: []

        };

    }


    // --------------------------------------------------------
    // GET CURRICULUMS
    // --------------------------------------------------------

    const curriculums =
        await prisma.curriculum.findMany({

            where: {

                academicPeriodId:
                    academicPeriod.id

            },

            include: {

                program: true,

                curriculumCourses: {

                    include: {

                        course: true

                    },

                    orderBy: [

                        {

                            yearLevel:
                                "asc"

                        },

                        {

                            semester:
                                "asc"

                        },

                        {

                            course: {

                                code:
                                    "asc"

                            }

                        }

                    ]

                }

            },

            orderBy: {

                id: "asc"

            }

        });


    // --------------------------------------------------------
    // GET SECTIONS
    // --------------------------------------------------------

    const sections =
        await prisma.section.findMany({

            where: {

                academicPeriodId:
                    academicPeriod.id

            },

            include: {

                program: true,

                curriculum: true

            },

            orderBy: [

                {

                    yearLevel:
                        "asc"

                },

                {
                    name: "asc"
                }

            ]

        });


    // --------------------------------------------------------
    // GET SCHEDULES
    // --------------------------------------------------------

    const schedules =
        await prisma.schedule.findMany({

            where: {

                academicPeriodId:
                    academicPeriod.id

            },

            include: {

                course: true,

                faculty: {

                    select: {

                        id: true,

                        name: true,

                        email: true,

                        role: true,

                        classification: true

                    }

                },

                section: {

                    include: {

                        program: true

                    }

                },

                room: {
                    include: {
                        building: true
                    }
                },

                mergedSections: {
                    include: {
                        section: {
                            include: {
                                program: true
                            }
                        }
                    }
                }

            },

            orderBy: [

                {

                    day:
                        "asc"

                },

                {

                    startTime:
                        "asc"

                }

            ]

        });


    return {

        archive,

        academicPeriod,

        curriculums,

        sections,

        schedules

    };

};


// ============================================================
// CREATE ARCHIVE
// ============================================================

const createArchive = async ({

    description,

    fileName,

    category,

    academicYear,

    semester,

    fileSize,

    filePath

}) => {

    const referenceId =
        await generateReferenceId();


    return prisma.archive.create({

        data: {

            referenceId,

            description,

            fileName,

            category,

            academicYear,

            semester,

            fileSize:

                fileSize !== undefined &&
                    fileSize !== null

                    ? Number(fileSize)

                    : null,

            filePath:
                filePath || null,

            status:
                "ARCHIVED"

        }

    });

};


// ============================================================
// RESTORE ARCHIVE
// ============================================================

const restoreArchive = async (id) => {

    return prisma.archive.update({

        where: {

            id: Number(id)

        },

        data: {

            status:
                "RESTORED",

            restoredAt:
                new Date()

        }

    });

};


// ============================================================
// DELETE ARCHIVE
// ============================================================

const deleteArchive = async (id) => {

    return prisma.archive.delete({

        where: {

            id: Number(id)

        }

    });

};


// ============================================================
// EXPORTS
// ============================================================

module.exports = {

    getArchives,

    getArchiveById,

    getSemesterArchiveDetails,

    createArchive,

    restoreArchive,

    deleteArchive

};