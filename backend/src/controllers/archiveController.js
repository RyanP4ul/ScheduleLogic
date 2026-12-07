const archiveService =
    require("../services/archiveService");

const prisma =
    require("../config/prisma");
const fs = require("fs");
const path = require("path");

const ARCHIVE_DIRECTORY =
    path.resolve(__dirname, "../../storage/archives");

// ============================================================
// GET ALL ARCHIVES
// ============================================================

const getArchives = async (req, res) => {

    try {

        const {
            search,
            academicYear,
            category,
            semester,
            status
        } = req.query;


        const archives =
            await archiveService.getArchives({

                search,

                academicYear,

                category,

                semester,

                status

            });


        return res.json(archives);

    } catch (error) {

        console.error(
            "Get archives error:",
            error
        );


        return res.status(500).json({

            message:
                "Failed to retrieve archives."

        });

    }

};


// ============================================================
// GET ARCHIVE BY ID
// ============================================================

const getArchiveById = async (req, res) => {

    try {

        // --------------------------------------------------------
        // Get the full archive details.
        //
        // For SEMESTER archives this includes:
        // - Academic Period
        // - Curriculums
        // - Curriculum Courses
        // - Sections
        // - Schedules
        // - Courses
        // - Faculty
        // - Rooms
        // - Buildings
        // --------------------------------------------------------

        const archiveDetails =
            await archiveService.getSemesterArchiveDetails(
                req.params.id
            );


        if (!archiveDetails) {

            return res.status(404).json({

                message:
                    "Archive not found."

            });

        }


        return res.json(archiveDetails);

    } catch (error) {

        console.error(
            "Get archive error:",
            error
        );


        return res.status(500).json({

            message:
                "Failed to retrieve archive."

        });

    }

};

// ============================================================
// DOWNLOAD ARCHIVE ZIP
// ============================================================

const downloadArchive = async (req, res) => {

    try {

        const id = Number(req.params.id);

        if (!Number.isInteger(id)) {

            return res.status(400).json({
                message: "Invalid archive ID."
            });

        }

        const archive =
            await archiveService.getArchiveById(id);

        if (!archive) {

            return res.status(404).json({
                message: "Archive not found."
            });

        }

        if (archive.category !== "SEMESTER") {

            return res.status(400).json({
                message: "This archive does not have a downloadable ZIP file."
            });

        }

        if (!archive.filePath) {

            return res.status(404).json({
                message: "The archive file has not been generated yet."
            });

        }

        // Ensure the requested file is inside the archive directory.
        const resolvedPath = path.resolve(archive.filePath);

        const relativePath =
            path.relative(ARCHIVE_DIRECTORY, resolvedPath);

        if (
            !relativePath ||
            relativePath.startsWith("..") ||
            path.isAbsolute(relativePath)
        ) {

            return res.status(403).json({
                message: "Invalid archive file path."
            });

        }

        // Check that the file exists.
        await fs.promises.access(resolvedPath);

        return res.download(
            resolvedPath,
            archive.fileName || "semester-archive.zip",
            (error) => {

                if (error) {

                    console.error(
                        "Archive download error:",
                        error
                    );

                    if (!res.headersSent) {
                        res.status(500).json({
                            message: "Failed to download archive."
                        });
                    }

                }

            }
        );

    } catch (error) {

        if (error.code === "ENOENT") {

            return res.status(404).json({
                message: "Archive file could not be found on the server."
            });

        }

        console.error(
            "Download archive error:",
            error
        );

        return res.status(500).json({
            message: "Failed to download archive."
        });

    }

};

// ============================================================
// CREATE ARCHIVE
// ============================================================

const createArchive = async (req, res) => {

    try {

        const {
            description,
            fileName,
            category,
            academicYear,
            semester,
            fileSize,
            filePath
        } = req.body;


        if (
            !description ||
            !fileName ||
            !category ||
            !academicYear ||
            !semester
        ) {

            return res.status(400).json({

                message:
                    "description, fileName, category, academicYear, and semester are required."

            });

        }


        const archive =
            await archiveService.createArchive({

                description,

                fileName,

                category,

                academicYear,

                semester,

                fileSize,

                filePath

            });


        return res.status(201).json(archive);

    } catch (error) {

        console.error(
            "Create archive error:",
            error
        );


        return res.status(500).json({

            message:
                "Failed to create archive."

        });

    }

};


// ============================================================
// RESTORE ARCHIVE
// ============================================================

const restoreArchive = async (req, res) => {

    try {

        const archive =
            await archiveService.getArchiveById(
                req.params.id
            );


        if (!archive) {

            return res.status(404).json({

                message:
                    "Archive not found."

            });

        }


        if (archive.status === "RESTORED") {

            return res.status(400).json({

                message:
                    "Archive has already been restored."

            });

        }


        // ========================================================
        // SEMESTER ARCHIVE
        // ========================================================

        if (archive.category === "SEMESTER") {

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

                return res.status(404).json({

                    message:
                        "The academic period associated with this semester archive could not be found."

                });

            }


            if (
                academicPeriod.status ===
                "ACTIVE"
            ) {

                return res.status(409).json({

                    message:
                        "The academic period associated with this archive is already active."

                });

            }


            const restored =
                await prisma.$transaction(
                    async (tx) => {

                        // ------------------------------------------------
                        // Restore sections
                        // ------------------------------------------------

                        await tx.section.updateMany({

                            where: {

                                academicPeriodId:
                                    academicPeriod.id,

                                status:
                                    "ARCHIVED"

                            },

                            data: {

                                status:
                                    "ACTIVE"

                            }

                        });


                        // ------------------------------------------------
                        // Restore academic period
                        // ------------------------------------------------

                        await tx.academicPeriod.update({

                            where: {

                                id:
                                    academicPeriod.id

                            },

                            data: {

                                status:
                                    "ACTIVE",

                                archivedAt:
                                    null

                            }

                        });


                        // ------------------------------------------------
                        // Restore archive record
                        // ------------------------------------------------

                        const restoredArchive =
                            await tx.archive.update({

                                where: {

                                    id:
                                        archive.id

                                },

                                data: {

                                    status:
                                        "RESTORED",

                                    restoredAt:
                                        new Date()

                                }

                            });


                        // ------------------------------------------------
                        // Audit restoration
                        // ------------------------------------------------

                        await tx.auditLog.create({

                            data: {

                                userId:
                                    req.user?.id ||
                                    null,

                                action:
                                    "RESTORE",

                                module:
                                    "ARCHIVES",

                                description:
                                    `Restored semester archive ${archive.academicYear} ${archive.semester}.`,

                                academicYear:
                                    archive.academicYear

                            }

                        });


                        return restoredArchive;

                    }

                );


            return res.json({

                message:
                    "Semester archive restored successfully.",

                archive:
                    restored

            });

        }


        // ========================================================
        // NORMAL FILE ARCHIVE
        // ========================================================

        const restoredArchive =
            await archiveService.restoreArchive(
                req.params.id
            );


        return res.json(restoredArchive);

    } catch (error) {

        console.error(
            "Restore archive error:",
            error
        );


        return res.status(500).json({

            message:
                "Failed to restore archive."

        });

    }

};


// ============================================================
// DELETE ARCHIVE
// ============================================================

const deleteArchive = async (req, res) => {

    try {

        const archive =
            await archiveService.getArchiveById(
                req.params.id
            );


        if (!archive) {

            return res.status(404).json({

                message:
                    "Archive not found."

            });

        }


        await archiveService.deleteArchive(
            req.params.id
        );


        return res.json({

            message:
                "Archive deleted successfully."

        });

    } catch (error) {

        console.error(
            "Delete archive error:",
            error
        );


        return res.status(500).json({

            message:
                "Failed to delete archive."

        });

    }

};


// ============================================================
// EXPORTS
// ============================================================

module.exports = {

    getArchives,

    getArchiveById,

    downloadArchive,

    createArchive,

    restoreArchive,

    deleteArchive

};