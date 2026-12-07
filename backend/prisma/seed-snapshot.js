const { randomBytes } = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const { Prisma } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const databaseDir = path.resolve(__dirname, "../../database");
const archiveDir = path.resolve(__dirname, "../storage/archives");

function readRows(file) {
    return JSON.parse(fs.readFileSync(path.join(databaseDir, file + ".json"), "utf8"));
}

async function seedSnapshot(tx) {
    const ids = {};
    const references = {
        programId: "Program", academicPeriodId: "AcademicPeriod", buildingId: "Building",
        courseId: "Course", curriculumId: "Curriculum", sectionId: "Section",
        roomId: "Room", facultyId: "User", scheduleId: "Schedule"
    };

    function resolveId(model, sourceId) {
        const id = ids[model]?.get(sourceId);
        if (id === undefined) throw new Error(`Missing ${model} ID ${sourceId} in database export`);
        return id;
    }

    // The API exports include nested objects and computed fields. Import scalar
    // columns only, letting PostgreSQL allocate IDs and translating each reference.
    async function importRows(model, rows, keyFields, prepareCreate) {
        const delegate = tx[model[0].toLowerCase() + model.slice(1)];
        const fields = Object.keys(Prisma[model + "ScalarFieldEnum"]);
        ids[model] = new Map();
        for (const row of rows) {
            const data = {};
            for (const field of fields) {
                if (field === "id" || row[field] === undefined) continue;
                const value = row[field];
                data[field] = references[field] && value !== null
                    ? resolveId(references[field], value)
                    : value;
            }

            const where = Object.fromEntries(keyFields.map(field => [field, data[field]]));
            let record = await delegate.findFirst({ where });
            if (!record) {
                if (prepareCreate) await prepareCreate(data);
                record = await delegate.create({ data });
            }
            if (row.id !== undefined) ids[model].set(row.id, record.id);
        }
    }

    const courses = readRows("courses");
    const curricula = readRows("curriculum");
    const users = readRows("users");
    const schedules = readRows("schedules");

    await importRows("AcademicPeriod", readRows("academic-periods"), ["schoolYear", "semester"]);
    await importRows("Program", readRows("programs"), ["code"]);
    await importRows("Building", readRows("buildings"), ["name"]);
    await importRows("Room", readRows("rooms"), ["name"]);
    await importRows("Course", courses, ["code"]);
    for (const course of courses) {
        if (course.prerequisites.length) {
            await tx.course.update({
                where: { id: resolveId("Course", course.id) },
                data: { prerequisites: { connect: course.prerequisites.map(prerequisite => ({
                    id: resolveId("Course", prerequisite.id)
                })) } }
            });
        }
    }
    await importRows("Curriculum", curricula, ["displayId"]);
    await importRows("CurriculumCourse", curricula.flatMap(c => c.curriculumCourses),
        ["curriculumId", "courseId"]);
    await importRows("Section", readRows("sections"), ["name", "academicPeriodId"]);
    await importRows("User", users, ["email"], async data => {
        // Passwords are omitted from the export. An admin can set a temporary password.
        data.password = await bcrypt.hash("123456", 12);
        data.mustChangePassword = true;
    });
    await importRows("FacultyAvailability", users.flatMap(user => user.availabilities),
        ["facultyId", "day"]);
    await importRows("Schedule", schedules, [
        "courseId", "facultyId", "sectionId", "roomId", "academicPeriodId",
        "semester", "day", "component", "startTime", "endTime"
    ]);
    await importRows("ScheduleSection", schedules.flatMap(schedule => schedule.mergedSections),
        ["scheduleId", "sectionId"]);
    await importRows("Archive", readRows("archives"), ["referenceId"], data => {
        const localPath = path.join(archiveDir, path.basename(data.fileName));
        data.filePath = data.filePath && fs.existsSync(localPath) ? localPath : null;
    });
}

module.exports = { seedSnapshot };
