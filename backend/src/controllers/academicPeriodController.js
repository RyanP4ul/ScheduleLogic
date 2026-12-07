const prisma = require("../config/prisma");

const archiveFileService = require("../services/archiveFileService");
// ============================================================
// GENERATE ARCHIVE REFERENCE ID
// ============================================================

const generateArchiveReferenceId = async (tx) => {

    const year =
        new Date().getFullYear();

    const prefix =
        `ARC-${year}-`;

    const latestArchive =
        await tx.archive.findFirst({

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


    return (
        `${prefix}${String(nextNumber).padStart(3, "0")}`
    );

};


// ============================================================
// GET ALL ACADEMIC PERIODS
// ============================================================

const getAcademicPeriods = async (req, res) => {

    try {

        const periods =
            await prisma.academicPeriod.findMany({

                orderBy: [

                    {
                        schoolYear: "desc"
                    },

                    {
                        semester: "asc"
                    }

                ]

            });


        return res.json(periods);

    } catch (error) {

        console.error(
            "Get academic periods error:",
            error
        );


        return res.status(500).json({

            message:
                "Failed to retrieve academic periods"

        });

    }

};


// ============================================================
// GET ARCHIVED SEMESTERS
// ============================================================

const getArchivedSemesters = async (req, res) => {

    try {

        const periods =
            await prisma.academicPeriod.findMany({

                where: {

                    status: "ARCHIVED"

                },

                include: {

                    curriculums: {

                        include: {

                            _count: {

                                select: {

                                    curriculumCourses: true,

                                    sections: true

                                }

                            }

                        }

                    },

                    _count: {

                        select: {

                            curriculums: true,

                            sections: true,

                            schedules: true

                        }

                    }

                },

                orderBy: {

                    archivedAt: "desc"

                }

            });


        const archivedSemesters =
            periods.map((period) => {

                const curriculumCourseCount =
                    period.curriculums.reduce(

                        (
                            total,
                            curriculum
                        ) =>

                            total +
                            curriculum._count
                                .curriculumCourses,

                        0

                    );


                const sectionCount =
                    period._count.sections;


                const curriculumCount =
                    period._count.curriculums;


                const scheduleCount =
                    period._count.schedules;


                const recordCount =
                    curriculumCount +
                    curriculumCourseCount +
                    sectionCount +
                    scheduleCount;


                return {

                    id:
                        period.id,

                    schoolYear:
                        period.schoolYear,

                    semester:
                        period.semester,

                    remarks:
                        period.remarks,

                    status:
                        period.status,

                    archivedAt:
                        period.archivedAt,

                    curriculumCount,

                    curriculumCourseCount,

                    sectionCount,

                    scheduleCount,

                    recordCount

                };

            });


        return res.json(
            archivedSemesters
        );

    } catch (error) {

        console.error(
            "Get archived semesters error:",
            error
        );


        return res.status(500).json({

            message:
                "Failed to retrieve archived semesters"

        });

    }

};


// ============================================================
// GET ONE ACADEMIC PERIOD
// ============================================================

const getAcademicPeriodById = async (req, res) => {

    try {

        const id =
            Number(req.params.id);


        if (!Number.isInteger(id)) {

            return res.status(400).json({

                message:
                    "Invalid academic period ID"

            });

        }


        const period =
            await prisma.academicPeriod.findUnique({

                where: {

                    id

                }

            });


        if (!period) {

            return res.status(404).json({

                message:
                    "Academic period not found"

            });

        }


        return res.json(period);

    } catch (error) {

        console.error(
            "Get academic period error:",
            error
        );


        return res.status(500).json({

            message:
                "Failed to retrieve academic period"

        });

    }

};


// ============================================================
// CREATE ACADEMIC PERIOD
// ============================================================

const createAcademicPeriod = async (req, res) => {

    try {

        const {
            schoolYear,
            semester,
            remarks
        } = req.body;


        const normalizedSchoolYear =
            schoolYear.trim();


        const normalizedRemarks =
            remarks?.trim() || null;


        const existing =
            await prisma.academicPeriod.findUnique({

                where: {

                    schoolYear_semester: {

                        schoolYear:
                            normalizedSchoolYear,

                        semester

                    }

                }

            });


        if (existing) {

            return res.status(409).json({

                message:
                    "This academic period already exists"

            });

        }


        const period =
            await prisma.academicPeriod.create({

                data: {

                    schoolYear:
                        normalizedSchoolYear,

                    semester,

                    remarks:
                        normalizedRemarks,

                    status:
                        "ACTIVE",

                    archivedAt:
                        null

                }

            });


        return res.status(201).json({

            message:
                "Academic period created successfully",

            academicPeriod:
                period

        });

    } catch (error) {

        console.error(
            "Create academic period error:",
            error
        );


        if (error.code === "P2002") {

            return res.status(409).json({

                message:
                    "This academic period already exists"

            });

        }


        return res.status(500).json({

            message:
                "Failed to create academic period"

        });

    }

};


// ============================================================
// ARCHIVE ACADEMIC PERIOD
// ============================================================

const archiveAcademicPeriod = async (req, res) => {

    try {

        const id =
            Number(req.params.id);


        if (!Number.isInteger(id)) {

            return res.status(400).json({

                message:
                    "Invalid academic period ID"

            });

        }


        const period =
            await prisma.academicPeriod.findUnique({

                where: {

                    id

                },

                include: {

                    curriculums: {

                        include: {

                            _count: {

                                select: {

                                    curriculumCourses: true

                                }

                            }

                        }

                    },

                    _count: {

                        select: {

                            curriculums: true,

                            sections: true,

                            schedules: true

                        }

                    }

                }

            });


        if (!period) {

            return res.status(404).json({

                message:
                    "Academic period not found"

            });

        }


        if (period.status === "ARCHIVED") {

            return res.status(409).json({

                message:
                    "Academic period is already archived"

            });

        }


        const curriculumCount =
            period._count.curriculums;


        const curriculumCourseCount =
            period.curriculums.reduce(

                (
                    total,
                    curriculum
                ) =>

                    total +
                    curriculum._count
                        .curriculumCourses,

                0

            );


        const sectionCount =
            period._count.sections;


        const scheduleCount =
            period._count.schedules;


        const recordCount =
            curriculumCount +
            curriculumCourseCount +
            sectionCount +
            scheduleCount;


        const {
            archivedPeriod: updatedPeriod,
            archiveRecord
        } = await prisma.$transaction(
            async (tx) => {

                // ------------------------------------------------
                // 1. Archive sections
                // ------------------------------------------------

                await tx.section.updateMany({

                    where: {

                        academicPeriodId:
                            id

                    },

                    data: {

                        status:
                            "ARCHIVED"

                    }

                });


                // ------------------------------------------------
                // 2. Archive academic period
                // ------------------------------------------------

                const archivedPeriod =
                    await tx.academicPeriod.update({

                        where: {

                            id

                        },

                        data: {

                            status:
                                "ARCHIVED",

                            archivedAt:
                                new Date()

                        }

                    });


                // ------------------------------------------------
                // 3. Create archive repository record
                // ------------------------------------------------

                const referenceId =
                    await generateArchiveReferenceId(tx);


                const archiveRecord = await tx.archive.create({

                    data: {

                        referenceId,

                        description:
                            `Semester archive for ${period.schoolYear} ${period.semester}`,

                        fileName:
                            `SEM-${period.schoolYear}-${period.semester}.zip`,

                        category: "SEMESTER",

                        academicYear:
                            period.schoolYear,

                        semester:
                            period.semester,

                        fileSize: null,

                        filePath: null,

                        status: "ARCHIVED",

                        archivedAt: new Date()

                    }

                });


                // ------------------------------------------------
                // 4. Create audit log
                // ------------------------------------------------

                await tx.auditLog.create({

                    data: {

                        userId:
                            req.user?.id ||
                            null,

                        action:
                            "ARCHIVE",

                        module:
                            "CURRICULUM",

                        description:
                            `Archived academic period ${archivedPeriod.schoolYear} ${archivedPeriod.semester}. Archived ${recordCount} semester records.`,

                        academicYear:
                            archivedPeriod.schoolYear

                    }

                });


                return {
                    archivedPeriod,
                    archiveRecord
                };

            }

        );

        let generatedArchive = null;

        try {

            generatedArchive =
                await archiveFileService.generateSemesterArchiveFile(
                    archiveRecord.id
                );

        } catch (fileError) {

            console.error(
                "Generate semester archive file error:",
                fileError
            );

        }


        return res.json({

            message: generatedArchive
                ? "Semester archived and ZIP file generated successfully"
                : "Semester archived successfully, but ZIP generation failed",

            academicPeriod: updatedPeriod,

            archive: generatedArchive || archiveRecord,

            fileGenerated: Boolean(generatedArchive),

            recordCount,

            records: {

                curriculums: curriculumCount,

                curriculumCourses: curriculumCourseCount,

                sections: sectionCount,

                schedules: scheduleCount

            }

        });

    } catch (error) {

        console.error(
            "Archive academic period error:",
            error
        );


        return res.status(500).json({

            message:
                "Failed to archive academic period"

        });

    }

};


// ============================================================
// RESTORE ARCHIVED SEMESTER
// ============================================================

const restoreAcademicPeriod = async (req, res) => {

    try {

        const id =
            Number(req.params.id);


        if (!Number.isInteger(id)) {

            return res.status(400).json({

                message:
                    "Invalid academic period ID"

            });

        }


        const period =
            await prisma.academicPeriod.findUnique({

                where: {

                    id

                }

            });


        if (!period) {

            return res.status(404).json({

                message:
                    "Academic period not found"

            });

        }


        if (period.status === "ACTIVE") {

            return res.status(409).json({

                message:
                    "Academic period is already active"

            });

        }


        const conflictingPeriod =
            await prisma.academicPeriod.findFirst({

                where: {

                    schoolYear:
                        period.schoolYear,

                    semester:
                        period.semester,

                    status:
                        "ACTIVE",

                    NOT: {

                        id

                    }

                }

            });


        if (conflictingPeriod) {

            return res.status(409).json({

                message:
                    "Another active academic period already exists for this semester"

            });

        }


        const updated =
            await prisma.$transaction(
                async (tx) => {

                    // ------------------------------------------------
                    // 1. Restore sections
                    // ------------------------------------------------

                    await tx.section.updateMany({

                        where: {

                            academicPeriodId:
                                id,

                            status:
                                "ARCHIVED"

                        },

                        data: {

                            status:
                                "ACTIVE"

                        }

                    });


                    // ------------------------------------------------
                    // 2. Restore academic period
                    // ------------------------------------------------

                    const restoredPeriod =
                        await tx.academicPeriod.update({

                            where: {

                                id

                            },

                            data: {

                                status:
                                    "ACTIVE",

                                archivedAt:
                                    null

                            }

                        });


                    // ------------------------------------------------
                    // 3. Audit restoration
                    // ------------------------------------------------

                    await tx.auditLog.create({

                        data: {

                            userId:
                                req.user?.id ||
                                null,

                            action:
                                "RESTORE",

                            module:
                                "CURRICULUM",

                            description:
                                `Restored academic period ${restoredPeriod.schoolYear} ${restoredPeriod.semester}.`,

                            academicYear:
                                restoredPeriod.schoolYear

                        }

                    });


                    return restoredPeriod;

                }

            );


        return res.json({

            message:
                "Academic period restored successfully",

            academicPeriod:
                updated

        });

    } catch (error) {

        console.error(
            "Restore academic period error:",
            error
        );


        return res.status(500).json({

            message:
                "Failed to restore academic period"

        });

    }

};


// ============================================================
// EXPORTS
// ============================================================

module.exports = {

    getAcademicPeriods,

    getArchivedSemesters,

    getAcademicPeriodById,

    createAcademicPeriod,

    archiveAcademicPeriod,

    restoreAcademicPeriod

};