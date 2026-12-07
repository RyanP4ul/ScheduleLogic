
const fs = require("fs");
const path = require("path");
const archiver = require("archiver");
const ExcelJS = require("exceljs");
const PDFDocument = require("pdfkit");

const prisma = require("../config/prisma");


// ============================================================
// ARCHIVE STORAGE
// ============================================================

const ARCHIVE_DIRECTORY = path.resolve(
    __dirname,
    "../../storage/archives"
);


// ============================================================
// HELPERS
// ============================================================

const safeValue = (value) => {
    if (value === null || value === undefined) {
        return "";
    }

    if (value instanceof Date) {
        return value.toLocaleString("en-PH", {
            timeZone: "Asia/Manila"
        });
    }

    if (typeof value === "object") {
        return JSON.stringify(value);
    }

    return String(value);
};


const getProgramName = (program) => {
    return (
        program?.name ||
        program?.programName ||
        program?.code ||
        ""
    );
};


const getCourseCode = (course) => {
    return (
        course?.code ||
        course?.courseCode ||
        ""
    );
};


const getCourseName = (course) => {
    return (
        course?.name ||
        course?.title ||
        course?.courseName ||
        ""
    );
};


const getSectionNames = (schedule) => {
    const names = [
        schedule.section?.name,
        ...(schedule.mergedSections || []).map(
            item => item.section?.name
        )
    ].filter(Boolean);

    return [...new Set(names)].join(", ");
};


const sanitizeFileName = (value) => {
    return String(value)
        .replace(/[^a-zA-Z0-9_-]/g, "_");
};


// ============================================================
// GENERATE EXCEL WORKBOOK
// ============================================================

const generateExcel = async (data, outputPath) => {

    const workbook = new ExcelJS.Workbook();

    workbook.creator = "ScheduLogic";
    workbook.subject = "Semester Archive";
    workbook.title = "Academic Semester Archive";

    workbook.created = new Date();


    const createSheet = (name, columns, rows) => {

        const sheet = workbook.addWorksheet(name);

        sheet.columns = columns;

        sheet.addRows(rows);

        sheet.getRow(1).font = {
            bold: true,
            color: {
                argb: "FFFFFFFF"
            }
        };

        sheet.getRow(1).fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: {
                argb: "FF082B54"
            }
        };

        sheet.views = [
            {
                state: "frozen",
                ySplit: 1
            }
        ];

        sheet.columns.forEach(column => {
            column.width = Math.min(
                Math.max(column.header.length + 4, 16),
                35
            );
        });

        return sheet;
    };


    const {
        archive,
        academicPeriod,
        curriculums,
        sections,
        schedules
    } = data;


    // --------------------------------------------------------
    // OVERVIEW
    // --------------------------------------------------------

    createSheet(
        "Overview",
        [
            { header: "Field", key: "field" },
            { header: "Value", key: "value" }
        ],
        [
            {
                field: "Archive Reference",
                value: archive.referenceId
            },
            {
                field: "Description",
                value: archive.description
            },
            {
                field: "Academic Year",
                value: archive.academicYear
            },
            {
                field: "Semester",
                value: archive.semester
            },
            {
                field: "Archive Date",
                value: safeValue(archive.archivedAt)
            },
            {
                field: "Academic Period Status",
                value: academicPeriod?.status || ""
            },
            {
                field: "Total Curriculums",
                value: curriculums.length
            },
            {
                field: "Total Curriculum Courses",
                value: curriculums.reduce(
                    (total, curriculum) =>
                        total +
                        (curriculum.curriculumCourses?.length || 0),
                    0
                )
            },
            {
                field: "Total Sections",
                value: sections.length
            },
            {
                field: "Total Schedules",
                value: schedules.length
            }
        ]
    );


    // --------------------------------------------------------
    // CURRICULUMS
    // --------------------------------------------------------

    createSheet(
        "Curriculums",
        [
            { header: "Display ID", key: "displayId" },
            { header: "Version", key: "versionName" },
            { header: "School Year", key: "schoolYear" },
            { header: "Program", key: "program" }
        ],
        curriculums.map(curriculum => ({
            displayId: curriculum.displayId,
            versionName: curriculum.versionName,
            schoolYear: curriculum.schoolYear,
            program: getProgramName(curriculum.program)
        }))
    );


    // --------------------------------------------------------
    // CURRICULUM COURSES
    // --------------------------------------------------------

    const curriculumCourseRows = [];

    curriculums.forEach(curriculum => {

        (curriculum.curriculumCourses || []).forEach(item => {

            curriculumCourseRows.push({

                curriculum: curriculum.displayId,

                program: getProgramName(
                    curriculum.program
                ),

                courseCode: getCourseCode(
                    item.course
                ),

                courseName: getCourseName(
                    item.course
                ),

                yearLevel: item.yearLevel,

                semester: item.semester

            });

        });

    });


    createSheet(
        "Curriculum Courses",
        [
            { header: "Curriculum", key: "curriculum" },
            { header: "Program", key: "program" },
            { header: "Course Code", key: "courseCode" },
            { header: "Course Name", key: "courseName" },
            { header: "Year Level", key: "yearLevel" },
            { header: "Semester", key: "semester" }
        ],
        curriculumCourseRows
    );


    // --------------------------------------------------------
    // SECTIONS
    // --------------------------------------------------------

    createSheet(
        "Sections",
        [
            { header: "Section", key: "name" },
            { header: "Year Level", key: "yearLevel" },
            { header: "Program", key: "program" },
            { header: "Curriculum", key: "curriculum" },
            { header: "Status", key: "status" }
        ],
        sections.map(section => ({
            name: section.name,
            yearLevel: section.yearLevel,
            program: getProgramName(section.program),
            curriculum: section.curriculum?.displayId || "",
            status: section.status
        }))
    );


    // --------------------------------------------------------
    // SCHEDULES
    // --------------------------------------------------------

    createSheet(
        "Schedules",
        [
            { header: "Course Code", key: "courseCode" },
            { header: "Course Name", key: "courseName" },
            { header: "Faculty", key: "faculty" },
            { header: "Faculty Email", key: "email" },
            { header: "Primary Section", key: "section" },
            { header: "Merged Sections", key: "mergedSections" },
            { header: "Day", key: "day" },
            { header: "Start Time", key: "startTime" },
            { header: "End Time", key: "endTime" },
            { header: "Room", key: "room" },
            { header: "Building", key: "building" }
        ],
        schedules.map(schedule => ({
            courseCode: getCourseCode(schedule.course),
            courseName: getCourseName(schedule.course),
            faculty: schedule.faculty?.name,
            email: schedule.faculty?.email,
            section: schedule.section?.name,
            mergedSections: (schedule.mergedSections || [])
                .map(item => item.section?.name)
                .filter(Boolean)
                .join(", "),
            day: schedule.day,
            startTime: schedule.startTime,
            endTime: schedule.endTime,
            room: schedule.room?.name,
            building: schedule.room?.building?.name
        }))
    );


    // --------------------------------------------------------
    // MERGED SECTIONS
    // --------------------------------------------------------

    const mergedSectionRows = [];

    schedules.forEach(schedule => {

        (schedule.mergedSections || []).forEach(item => {

            mergedSectionRows.push({

                courseCode: getCourseCode(schedule.course),

                primarySection:
                    schedule.section?.name || "",

                mergedSection:
                    item.section?.name || "",

                program:
                    getProgramName(item.section?.program),

                day:
                    schedule.day,

                startTime:
                    schedule.startTime,

                endTime:
                    schedule.endTime

            });

        });

    });


    createSheet(
        "Merged Sections",
        [
            { header: "Course Code", key: "courseCode" },
            { header: "Primary Section", key: "primarySection" },
            { header: "Merged Section", key: "mergedSection" },
            { header: "Program", key: "program" },
            { header: "Day", key: "day" },
            { header: "Start Time", key: "startTime" },
            { header: "End Time", key: "endTime" }
        ],
        mergedSectionRows
    );


    await workbook.xlsx.writeFile(outputPath);
};


// ============================================================
// GENERATE PDF SUMMARY
// ============================================================

const generatePDF = async (data, outputPath) => {

    return new Promise((resolve, reject) => {

        const doc = new PDFDocument({
            size: "A4",
            margin: 50
        });

        const stream = fs.createWriteStream(outputPath);

        doc.pipe(stream);


        stream.on("finish", resolve);
        stream.on("error", reject);

        doc.on("error", reject);


        const {
            archive,
            academicPeriod,
            curriculums,
            sections,
            schedules
        } = data;


        const curriculumCourseCount =
            curriculums.reduce(
                (total, curriculum) =>
                    total +
                    (curriculum.curriculumCourses?.length || 0),
                0
            );


        const mergedSectionCount =
            schedules.reduce(
                (total, schedule) =>
                    total +
                    (schedule.mergedSections?.length || 0),
                0
            );


        // ----------------------------------------------------
        // HEADER
        // ----------------------------------------------------

        doc
            .fontSize(20)
            .fillColor("#082b54")
            .text("ScheduLogic", {
                align: "center"
            });

        doc
            .fontSize(11)
            .fillColor("#697386")
            .text("SEMESTER ARCHIVE SUMMARY", {
                align: "center"
            });

        doc.moveDown(2);


        // ----------------------------------------------------
        // ARCHIVE INFORMATION
        // ----------------------------------------------------

        doc
            .fontSize(14)
            .fillColor("#082b54")
            .text("Archive Information");

        doc.moveDown(0.5);

        doc
            .fontSize(10)
            .fillColor("#07152f");

        const archiveDetails = [
            ["Reference ID", archive.referenceId],
            ["Academic Year", archive.academicYear],
            ["Semester", archive.semester],
            ["Description", archive.description],
            ["Archived At", safeValue(archive.archivedAt)],
            ["Academic Period Status", academicPeriod?.status || ""]
        ];

        archiveDetails.forEach(([label, value]) => {
            doc.text(`${label}: ${safeValue(value)}`);
        });


        doc.moveDown(2);


        // ----------------------------------------------------
        // RECORD SUMMARY
        // ----------------------------------------------------

        doc
            .fontSize(14)
            .fillColor("#082b54")
            .text("Archived Records");

        doc.moveDown(0.5);

        const records = [
            ["Curriculums", curriculums.length],
            ["Curriculum Courses", curriculumCourseCount],
            ["Sections", sections.length],
            ["Schedules", schedules.length],
            ["Merged Section Entries", mergedSectionCount]
        ];

        records.forEach(([label, value]) => {

            doc
                .fontSize(11)
                .fillColor("#07152f")
                .text(`${label}: ${value}`);

        });


        doc.moveDown(2);


        // ----------------------------------------------------
        // SCHEDULE OVERVIEW
        // ----------------------------------------------------

        doc
            .fontSize(14)
            .fillColor("#082b54")
            .text("Schedule Overview");

        doc.moveDown(0.5);


        schedules.forEach((schedule, index) => {

            if (doc.y > 700) {
                doc.addPage();
            }

            const mergedSections =
                getSectionNames(schedule);

            doc
                .fontSize(9)
                .fillColor("#07152f")
                .text(
                    `${index + 1}. ${getCourseCode(schedule.course)} - ${getCourseName(schedule.course)}`
                );

            doc
                .fontSize(8)
                .fillColor("#34383e")
                .text(
                    `Faculty: ${schedule.faculty?.name || "N/A"}`
                );

            doc.text(
                `Sections: ${mergedSections || "N/A"}`
            );

            doc.text(
                `Schedule: ${schedule.day} | ${schedule.startTime} - ${schedule.endTime}`
            );

            doc.text(
                `Room: ${schedule.room?.name || "N/A"} | Building: ${schedule.room?.building?.name || "N/A"}`
            );

            doc.moveDown(0.7);

        });


        // ----------------------------------------------------
        // FOOTER
        // ----------------------------------------------------

        doc
            .fontSize(8)
            .fillColor("#697386")
            .text(
                `Generated by ScheduLogic | ${new Date().toLocaleString("en-PH", {
                    timeZone: "Asia/Manila"
                })}`,
                50,
                780,
                {
                    align: "center",
                    width: 495
                }
            );


        doc.end();

    });

};


// ============================================================
// GENERATE ZIP ARCHIVE
// ============================================================

const generateSemesterArchiveFile = async (archiveId) => {

    const id = Number(archiveId);

    if (!Number.isInteger(id)) {
        throw new Error("Invalid archive ID.");
    }


    const data =
        await require("./archiveService")
            .getSemesterArchiveDetails(id);


    if (!data || data.archive?.category !== "SEMESTER") {
        throw new Error("Semester archive not found.");
    }

    if (!data.academicPeriod) {
        throw new Error("Academic period data could not be found.");
    }


    await fs.promises.mkdir(
        ARCHIVE_DIRECTORY,
        {
            recursive: true
        }
    );


    const baseName = sanitizeFileName(
        `${data.archive.academicYear}-${data.archive.semester}-${data.archive.referenceId}`
    );


    const pdfFileName =
        "semester-archive-summary.pdf";

    const excelFileName =
        "semester-archive-data.xlsx";

    const zipFileName =
        `${baseName}.zip`;


    const pdfPath =
        path.join(ARCHIVE_DIRECTORY, `${baseName}-summary.pdf`);

    const excelPath =
        path.join(ARCHIVE_DIRECTORY, `${baseName}-data.xlsx`);

    const zipPath =
        path.join(ARCHIVE_DIRECTORY, zipFileName);


    try {

        // ----------------------------------------------------
        // GENERATE PDF AND EXCEL
        // ----------------------------------------------------

        await generatePDF(data, pdfPath);

        await generateExcel(data, excelPath);


        // ----------------------------------------------------
        // PACKAGE FILES INTO ZIP
        // ----------------------------------------------------

        await new Promise((resolve, reject) => {

            const output =
                fs.createWriteStream(zipPath);

            const archive =
                archiver("zip", {
                    zlib: {
                        level: 9
                    }
                });


            output.on("close", resolve);

            output.on("error", reject);

            archive.on("error", reject);


            archive.pipe(output);

            archive.file(pdfPath, {
                name: pdfFileName
            });

            archive.file(excelPath, {
                name: excelFileName
            });

            archive.finalize();

        });


        const stats =
            await fs.promises.stat(zipPath);


        // ----------------------------------------------------
        // UPDATE ARCHIVE RECORD
        // ----------------------------------------------------

        const updatedArchive =
            await prisma.archive.update({

                where: {
                    id
                },

                data: {
                    fileName: zipFileName,
                    filePath: zipPath,
                    fileSize: stats.size
                }

            });


        // ----------------------------------------------------
        // REMOVE TEMPORARY FILES
        // ----------------------------------------------------

        await Promise.all([
            fs.promises.unlink(pdfPath),
            fs.promises.unlink(excelPath)
        ]);


        return updatedArchive;

    } catch (error) {

        await Promise.all([
            fs.promises.rm(pdfPath, { force: true }),
            fs.promises.rm(excelPath, { force: true }),
            fs.promises.rm(zipPath, { force: true })
        ]);

        throw error;

    }

};


// ============================================================
// DELETE GENERATED ARCHIVE FILE
// ============================================================

const deleteArchiveFile = async (filePath) => {

    if (!filePath) {
        return;
    }

    const resolvedPath = path.resolve(filePath);

    const relativePath = path.relative(
        ARCHIVE_DIRECTORY,
        resolvedPath
    );

    if (
        relativePath.startsWith("..") ||
        path.isAbsolute(relativePath)
    ) {
        throw new Error("Invalid archive file path.");
    }

    await fs.promises.rm(
        resolvedPath,
        {
            force: true
        }
    );

};


// ============================================================
// EXPORTS
// ============================================================

module.exports = {
    generateSemesterArchiveFile,
    deleteArchiveFile
};
