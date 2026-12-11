const fs = require("node:fs");
const path = require("node:path");
const { PrismaClient } = require("@prisma/client");
const { seedCurricula } = require("./seed-curricula");
const { BSIT_COURSES } = require("./seed-bsit-curriculum");

try {
    require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
} catch {
    // dotenv is optional when environment variables are already provided.
}

const prisma = new PrismaClient();
const coursesCsvPath = path.resolve(__dirname, "../../courses_import_ready.csv");

const DEPARTMENT_ALIASES = {
    "TOURISM AND HOSPITALITY MANAGEMENT": "TMHM",
    "BUSINESS AND MANAGEMENT": "BUSINESS MANAGEMENT"
};

const CATEGORY_ALIASES = {
    "GENERAL EDUCATION": "GE"
};

const VALID_SEMESTERS = ["FIRST", "SECOND", "SUMMER"];

// Full 4-year STI BMMA Curriculum (Bachelor of Multimedia Arts)
const BMMA_COURSES = [
    // Year 1 — First Semester
    { code: "MMAR1001", name: "Introduction to Multimedia Arts", department: "ICT AND ENGINEERING", category: "MAJOR", units: 3, lectureHours: 3, laboratoryHours: 0, yearLevel: 1, semester: "FIRST", prerequisites: [] },
    { code: "MMAR1002", name: "Drawing 1 (Freehand Drawing)", department: "ICT AND ENGINEERING", category: "MAJOR", units: 3, lectureHours: 1, laboratoryHours: 4, yearLevel: 1, semester: "FIRST", prerequisites: [] },
    { code: "MMAR1003", name: "Elements and Principles of Design", department: "ICT AND ENGINEERING", category: "MAJOR", units: 3, lectureHours: 2, laboratoryHours: 3, yearLevel: 1, semester: "FIRST", prerequisites: [] },
    { code: "GEDC1002", name: "The Contemporary World", department: "GENERAL EDUCATION", category: "GE", units: 3, lectureHours: 3, laboratoryHours: 0, yearLevel: 1, semester: "FIRST", prerequisites: [] },
    { code: "GEDC1008", name: "Understanding the Self", department: "GENERAL EDUCATION", category: "GE", units: 3, lectureHours: 3, laboratoryHours: 0, yearLevel: 1, semester: "FIRST", prerequisites: [] },
    { code: "GEDC1016", name: "Purposive Communication", department: "GENERAL EDUCATION", category: "GE", units: 3, lectureHours: 3, laboratoryHours: 0, yearLevel: 1, semester: "FIRST", prerequisites: [] },
    { code: "NSTP1008", name: "National Service Training Program 1", department: "GENERAL EDUCATION", category: "GE", units: 3, lectureHours: 3, laboratoryHours: 0, yearLevel: 1, semester: "FIRST", prerequisites: [] },
    { code: "PHED1005", name: "P.E./PATHFIT 1: Movement Competency Training", department: "GENERAL EDUCATION", category: "GE", units: 2, lectureHours: 2, laboratoryHours: 0, yearLevel: 1, semester: "FIRST", prerequisites: [] },
    { code: "STIC1002", name: "Euthenics 1", department: "GENERAL EDUCATION", category: "GE", units: 1, lectureHours: 1, laboratoryHours: 0, yearLevel: 1, semester: "FIRST", prerequisites: [] },

    // Year 1 — Second Semester
    { code: "MMAR1004", name: "Drawing 2 (Figure Drawing)", department: "ICT AND ENGINEERING", category: "MAJOR", units: 3, lectureHours: 1, laboratoryHours: 4, yearLevel: 1, semester: "SECOND", prerequisites: ["MMAR1002"] },
    { code: "MMAR1005", name: "Color Theory", department: "ICT AND ENGINEERING", category: "MAJOR", units: 3, lectureHours: 2, laboratoryHours: 3, yearLevel: 1, semester: "SECOND", prerequisites: ["MMAR1003"] },
    { code: "MMAR1006", name: "History of Graphic Design", department: "ICT AND ENGINEERING", category: "MAJOR", units: 3, lectureHours: 3, laboratoryHours: 0, yearLevel: 1, semester: "SECOND", prerequisites: ["MMAR1001"] },
    { code: "GEDC1005", name: "Mathematics in the Modern World", department: "GENERAL EDUCATION", category: "GE", units: 3, lectureHours: 3, laboratoryHours: 0, yearLevel: 1, semester: "SECOND", prerequisites: [] },
    { code: "GEDC1010", name: "Art Appreciation", department: "GENERAL EDUCATION", category: "GE", units: 3, lectureHours: 3, laboratoryHours: 0, yearLevel: 1, semester: "SECOND", prerequisites: [] },
    { code: "GEDC1013", name: "Science, Technology, and Society", department: "GENERAL EDUCATION", category: "GE", units: 3, lectureHours: 3, laboratoryHours: 0, yearLevel: 1, semester: "SECOND", prerequisites: [] },
    { code: "NSTP1010", name: "National Service Training Program 2", department: "GENERAL EDUCATION", category: "GE", units: 3, lectureHours: 3, laboratoryHours: 0, yearLevel: 1, semester: "SECOND", prerequisites: ["NSTP1008"] },
    { code: "PHED1006", name: "P.E./PATHFIT 2: Exercise-based Fitness Activities", department: "GENERAL EDUCATION", category: "GE", units: 2, lectureHours: 2, laboratoryHours: 0, yearLevel: 1, semester: "SECOND", prerequisites: ["PHED1005"] },

    // Year 2 — First Semester
    { code: "MMAR1007", name: "Typography and Layout", department: "ICT AND ENGINEERING", category: "MAJOR", units: 3, lectureHours: 2, laboratoryHours: 3, yearLevel: 2, semester: "FIRST", prerequisites: ["MMAR1003"] },
    { code: "MMAR1008", name: "Digital Photography", department: "ICT AND ENGINEERING", category: "MAJOR", units: 3, lectureHours: 2, laboratoryHours: 3, yearLevel: 2, semester: "FIRST", prerequisites: ["MMAR1005"] },
    { code: "MMAR1009", name: "Digital Illustration", department: "ICT AND ENGINEERING", category: "MAJOR", units: 3, lectureHours: 2, laboratoryHours: 3, yearLevel: 2, semester: "FIRST", prerequisites: ["MMAR1004"] },
    { code: "MMAR1010", name: "Writing for New Media", department: "ICT AND ENGINEERING", category: "MAJOR", units: 3, lectureHours: 3, laboratoryHours: 0, yearLevel: 2, semester: "FIRST", prerequisites: ["GEDC1016"] },
    { code: "GEDC1006", name: "Readings in Philippine History", department: "GENERAL EDUCATION", category: "GE", units: 3, lectureHours: 3, laboratoryHours: 0, yearLevel: 2, semester: "FIRST", prerequisites: [] },
    { code: "GEDC1009", name: "Ethics", department: "GENERAL EDUCATION", category: "GE", units: 3, lectureHours: 3, laboratoryHours: 0, yearLevel: 2, semester: "FIRST", prerequisites: [] },
    { code: "PHED1007", name: "P.E./PATHFIT 3: Individual-Dual Sports", department: "GENERAL EDUCATION", category: "GE", units: 2, lectureHours: 2, laboratoryHours: 0, yearLevel: 2, semester: "FIRST", prerequisites: ["PHED1005", "PHED1006"] },

    // Year 2 — Second Semester
    { code: "MMAR1011", name: "Digital Sound Production", department: "ICT AND ENGINEERING", category: "MAJOR", units: 3, lectureHours: 2, laboratoryHours: 3, yearLevel: 2, semester: "SECOND", prerequisites: ["MMAR1001"] },
    { code: "MMAR1012", name: "Digital Video Production", department: "ICT AND ENGINEERING", category: "MAJOR", units: 3, lectureHours: 2, laboratoryHours: 3, yearLevel: 2, semester: "SECOND", prerequisites: ["MMAR1008"] },
    { code: "MMAR1013", name: "2D Animation", department: "ICT AND ENGINEERING", category: "MAJOR", units: 3, lectureHours: 2, laboratoryHours: 3, yearLevel: 2, semester: "SECOND", prerequisites: ["MMAR1009"] },
    { code: "MMAR1014", name: "Web Design Principles", department: "ICT AND ENGINEERING", category: "MAJOR", units: 3, lectureHours: 2, laboratoryHours: 3, yearLevel: 2, semester: "SECOND", prerequisites: ["MMAR1007"] },
    { code: "GEDC1014", name: "Rizal's Life and Works", department: "GENERAL EDUCATION", category: "GE", units: 3, lectureHours: 3, laboratoryHours: 0, yearLevel: 2, semester: "SECOND", prerequisites: [] },
    { code: "GEDC1041", name: "Philippine Popular Culture", department: "GENERAL EDUCATION", category: "GE", units: 3, lectureHours: 3, laboratoryHours: 0, yearLevel: 2, semester: "SECOND", prerequisites: [] },
    { code: "PHED1008", name: "P.E./PATHFIT 4: Team Sports", department: "GENERAL EDUCATION", category: "GE", units: 2, lectureHours: 2, laboratoryHours: 0, yearLevel: 2, semester: "SECOND", prerequisites: ["PHED1005", "PHED1006"] },

    // Year 3 — First Semester
    { code: "MMAR1015", name: "3D Modeling", department: "ICT AND ENGINEERING", category: "MAJOR", units: 3, lectureHours: 2, laboratoryHours: 3, yearLevel: 3, semester: "FIRST", prerequisites: ["MMAR1009"] },
    { code: "MMAR1016", name: "Motion Graphics and Compositing", department: "ICT AND ENGINEERING", category: "MAJOR", units: 3, lectureHours: 2, laboratoryHours: 3, yearLevel: 3, semester: "FIRST", prerequisites: ["MMAR1012", "MMAR1013"] },
    { code: "MMAR1017", name: "Interactive Media Design (UI/UX)", department: "ICT AND ENGINEERING", category: "MAJOR", units: 3, lectureHours: 2, laboratoryHours: 3, yearLevel: 3, semester: "FIRST", prerequisites: ["MMAR1014"] },
    { code: "MMAR1018", name: "Brand Identity and Corporate Design", department: "ICT AND ENGINEERING", category: "MAJOR", units: 3, lectureHours: 2, laboratoryHours: 3, yearLevel: 3, semester: "FIRST", prerequisites: ["MMAR1007"] },
    { code: "GEDC1003", name: "The Entrepreneurial Mind", department: "GENERAL EDUCATION", category: "GE", units: 3, lectureHours: 3, laboratoryHours: 0, yearLevel: 3, semester: "FIRST", prerequisites: [] },
    { code: "GEDC1045", name: "Great Books", department: "GENERAL EDUCATION", category: "GE", units: 3, lectureHours: 3, laboratoryHours: 0, yearLevel: 3, semester: "FIRST", prerequisites: [] },

    // Year 3 — Second Semester
    { code: "MMAR1019", name: "3D Animation", department: "ICT AND ENGINEERING", category: "MAJOR", units: 3, lectureHours: 2, laboratoryHours: 3, yearLevel: 3, semester: "SECOND", prerequisites: ["MMAR1015"] },
    { code: "MMAR1020", name: "Visual Effects and Post-Production", department: "ICT AND ENGINEERING", category: "MAJOR", units: 3, lectureHours: 2, laboratoryHours: 3, yearLevel: 3, semester: "SECOND", prerequisites: ["MMAR1016"] },
    { code: "MMAR1021", name: "Advertising Principles and Production", department: "ICT AND ENGINEERING", category: "MAJOR", units: 3, lectureHours: 2, laboratoryHours: 3, yearLevel: 3, semester: "SECOND", prerequisites: ["MMAR1018"] },
    { code: "MMAR1022", name: "Research Methods in Multimedia Arts", department: "ICT AND ENGINEERING", category: "MAJOR", units: 3, lectureHours: 3, laboratoryHours: 0, yearLevel: 3, semester: "SECOND", prerequisites: ["MMAR1010"] },
    { code: "MMAR1023", name: "Multimedia Seminar and Portfolio Preparation", department: "ICT AND ENGINEERING", category: "MAJOR", units: 2, lectureHours: 2, laboratoryHours: 0, yearLevel: 3, semester: "SECOND", prerequisites: ["MMAR1017"] },

    // Year 4 — First Semester
    { code: "MMAR1024", name: "Multimedia Arts Capstone Project 1", department: "ICT AND ENGINEERING", category: "MAJOR", units: 3, lectureHours: 3, laboratoryHours: 0, yearLevel: 4, semester: "FIRST", prerequisites: ["MMAR1022"] },
    { code: "MMAR1025", name: "Multimedia Publishing and Exhibition", department: "ICT AND ENGINEERING", category: "MAJOR", units: 3, lectureHours: 2, laboratoryHours: 3, yearLevel: 4, semester: "FIRST", prerequisites: ["MMAR1023"] },
    { code: "MMAR1026", name: "Intellectual Property and Media Ethics", department: "ICT AND ENGINEERING", category: "MAJOR", units: 3, lectureHours: 3, laboratoryHours: 0, yearLevel: 4, semester: "FIRST", prerequisites: ["GEDC1009"] },
    { code: "STIC1007", name: "Euthenics 2", department: "GENERAL EDUCATION", category: "GE", units: 1, lectureHours: 1, laboratoryHours: 0, yearLevel: 4, semester: "FIRST", prerequisites: ["STIC1002"] },

    // Year 4 — Second Semester
    { code: "MMAR1027", name: "Multimedia Arts Capstone Project 2", department: "ICT AND ENGINEERING", category: "MAJOR", units: 3, lectureHours: 3, laboratoryHours: 0, yearLevel: 4, semester: "SECOND", prerequisites: ["MMAR1024"] },
    { code: "MMAR1028", name: "BMMA Practicum (300 Hours)", department: "ICT AND ENGINEERING", category: "MAJOR", units: 6, lectureHours: 0, laboratoryHours: 6, yearLevel: 4, semester: "SECOND", prerequisites: ["MMAR1024"] }
];

function normalizeDepartment(value) {
    const normalized = String(value || "").trim().toUpperCase();
    return DEPARTMENT_ALIASES[normalized] || normalized;
}

function normalizeCategory(value) {
    const normalized = String(value || "MAJOR").trim().toUpperCase();
    return CATEGORY_ALIASES[normalized] || normalized;
}

function parseCsvLine(line) {
    const cols = [];
    let current = "";
    let inQuotes = false;

    for (let i = 0; i < line.length; i += 1) {
        const ch = line[i];
        if (ch === '"') {
            if (inQuotes && line[i + 1] === '"') {
                current += '"';
                i += 1;
            } else {
                inQuotes = !inQuotes;
            }
        } else if (ch === "," && !inQuotes) {
            cols.push(current);
            current = "";
        } else {
            current += ch;
        }
    }

    cols.push(current);
    return cols;
}

function parseAssignmentToken(rawAssignment, category) {
    const parts = String(rawAssignment || "")
        .split(":")
        .map((part) => part.trim());

    if (parts.length !== 3 && parts.length !== 4) {
        return null;
    }

    const ref = parts[0].toUpperCase();
    if (!ref) return null;

    if (parts.length === 3 && parts[1].toUpperCase() === "ELECTIVE") {
        const track = parts[2].toUpperCase();
        if (!track) return null;
        return {
            ref,
            yearLevel: null,
            semester: null,
            track,
            isTrackElective: true,
            isElectiveSlot: false
        };
    }

    const yearLevel = Number(parts[1]);
    const semester = parts[2].toUpperCase();

    if (!Number.isInteger(yearLevel) || yearLevel < 1 || yearLevel > 4) {
        return null;
    }

    if (!VALID_SEMESTERS.includes(semester)) {
        return null;
    }

    if (parts.length === 4) {
        const track = parts[3].toUpperCase();
        if (!track) return null;
        return {
            ref,
            yearLevel,
            semester,
            track,
            isTrackElective: true,
            isElectiveSlot: false
        };
    }

    return {
        ref,
        yearLevel,
        semester,
        track: null,
        isTrackElective: false,
        isElectiveSlot: category === "ELECTIVE"
    };
}

function readCsvProgramCatalogs() {
    const catalogByProgram = new Map();

    if (!fs.existsSync(coursesCsvPath)) {
        return catalogByProgram;
    }

    const lines = fs
        .readFileSync(coursesCsvPath, "utf8")
        .split(/\r?\n/)
        .filter((line) => line.trim().length > 0);

    if (lines.length < 2) {
        return catalogByProgram;
    }

    const headers = parseCsvLine(lines[0]).map((h) => h.trim());

    for (const line of lines.slice(1)) {
        const cols = parseCsvLine(line);
        const row = {};
        headers.forEach((h, i) => {
            row[h] = cols[i] ?? "";
        });

        const code = String(row.code || "").trim().toUpperCase();
        const name = String(row.name || "").trim();
        if (!code || !name) continue;

        const department = normalizeDepartment(row.department);
        const category = normalizeCategory(row.category);
        const units = Number(row.units) || 3;
        const lectureHours = Number(row.lectureHours) || 0;
        const laboratoryHours = Number(row.laboratoryHours) || 0;
        const prerequisites = String(row.prerequisiteCodes || "")
            .split(";")
            .map((v) => v.trim().toUpperCase())
            .filter((v) => v && v !== code);

        const tokens = String(row.curriculumAssignments || "")
            .split(";")
            .map((t) => t.trim())
            .filter(Boolean);

        for (const token of tokens) {
            const parsed = parseAssignmentToken(token, category);
            if (!parsed) continue;

            const programCode = parsed.ref.split("-")[0];
            if (!programCode) continue;

            if (!catalogByProgram.has(programCode)) {
                catalogByProgram.set(programCode, []);
            }

            catalogByProgram.get(programCode).push({
                code,
                name,
                department,
                category,
                units,
                lectureHours,
                laboratoryHours,
                yearLevel: parsed.yearLevel,
                semester: parsed.semester,
                track: parsed.track,
                isTrackElective: parsed.isTrackElective,
                isElectiveSlot: parsed.isElectiveSlot,
                prerequisites
            });
        }
    }

    return catalogByProgram;
}

async function seedCurriculumCourses(db) {
    // Ensure all base programs, academic periods, and curricula exist first.
    await seedCurricula(db);

    const csvCatalogByProgram = readCsvProgramCatalogs();
    const programCatalogs = new Map([
        ["BSIT", BSIT_COURSES],
        ["BMMA", BMMA_COURSES],
        ...csvCatalogByProgram.entries()
    ]);

    const [activeCurriculums, existingCourses] = await Promise.all([
        db.curriculum.findMany({
            where: {
                OR: [
                    { academicPeriodId: null },
                    { academicPeriod: { status: "ACTIVE" } }
                ]
            },
            include: {
                program: { select: { code: true } },
                curriculumCourses: {
                    select: { courseId: true }
                }
            },
            orderBy: { id: "asc" }
        }),
        db.course.findMany({
            select: {
                id: true,
                code: true
            }
        })
    ]);

    const courseIdByCode = new Map(
        existingCourses.map((c) => [c.code.trim().toUpperCase(), c.id])
    );

    let createdCoursesCount = 0;
    let addedAssignmentsCount = 0;
    let syncedElectiveSlotsCount = 0;
    let populatedCurriculumsCount = 0;

    const newlyCreatedWithPrereqs = [];
    const touchedElectiveCurriculumIds = new Set();

    for (const curriculum of activeCurriculums) {
        const programCode = (curriculum.program?.code || "").trim().toUpperCase();
        const catalog = programCatalogs.get(programCode);

        if (!catalog || catalog.length === 0) {
            continue;
        }

        const assignedCourseIds = new Set(
            curriculum.curriculumCourses.map((cc) => cc.courseId)
        );
        let addedForThisCurriculum = 0;

        for (const item of catalog) {
            const code = item.code.trim().toUpperCase();
            let courseId = courseIdByCode.get(code);
            let isNew = false;

            if (!courseId) {
                const created = await db.course.create({
                    data: {
                        code,
                        name: item.name,
                        department: item.department,
                        category: item.category,
                        units: item.units,
                        lectureHours: item.lectureHours,
                        laboratoryHours: item.laboratoryHours,
                        status: "ACTIVE"
                    },
                    select: { id: true }
                });
                courseId = created.id;
                courseIdByCode.set(code, courseId);
                createdCoursesCount += 1;
                isNew = true;
            }

            if (!assignedCourseIds.has(courseId)) {
                await db.curriculumCourse.create({
                    data: {
                        curriculumId: curriculum.id,
                        courseId,
                        yearLevel: item.yearLevel ?? null,
                        semester: item.semester ?? null,
                        track: item.track ?? null,
                        isTrackElective: Boolean(item.isTrackElective),
                        isElectiveSlot: Boolean(item.isElectiveSlot)
                    }
                });
                assignedCourseIds.add(courseId);
                addedAssignmentsCount += 1;
                addedForThisCurriculum += 1;
            }

            if (item.isTrackElective || item.isElectiveSlot) {
                touchedElectiveCurriculumIds.add(curriculum.id);
            }

            if (item.isElectiveSlot && item.yearLevel != null && item.semester) {
                await db.curriculumElectiveRequirement.upsert({
                    where: {
                        curriculumId_code: {
                            curriculumId: curriculum.id,
                            code
                        }
                    },
                    update: {
                        slotCourseId: courseId,
                        name: item.name,
                        yearLevel: item.yearLevel,
                        semester: item.semester,
                        track: item.track ?? null,
                        units: item.units,
                        lectureHours: item.lectureHours,
                        laboratoryHours: item.laboratoryHours
                    },
                    create: {
                        curriculumId: curriculum.id,
                        slotCourseId: courseId,
                        code,
                        name: item.name,
                        yearLevel: item.yearLevel,
                        semester: item.semester,
                        track: item.track ?? null,
                        units: item.units,
                        lectureHours: item.lectureHours,
                        laboratoryHours: item.laboratoryHours
                    }
                });
                syncedElectiveSlotsCount += 1;
            }

            if (isNew && Array.isArray(item.prerequisites) && item.prerequisites.length > 0) {
                newlyCreatedWithPrereqs.push({
                    courseId,
                    prerequisites: item.prerequisites
                });
            }
        }

        if (addedForThisCurriculum > 0) {
            populatedCurriculumsCount += 1;
        }
    }

    // Connect prerequisites for all newly created courses.
    for (const entry of newlyCreatedWithPrereqs) {
        const prereqIds = Array.from(
            new Set(
                entry.prerequisites
                    .map((code) => courseIdByCode.get(code.trim().toUpperCase()))
                    .filter((id) => id && id !== entry.courseId)
            )
        );

        if (prereqIds.length === 0) continue;

        await db.course.update({
            where: { id: entry.courseId },
            data: {
                prerequisites: {
                    connect: prereqIds.map((id) => ({ id }))
                }
            }
        });
    }

    // Link eligible track electives to elective requirements per curriculum.
    for (const curriculumId of touchedElectiveCurriculumIds) {
        const [requirements, trackElectives] = await Promise.all([
            db.curriculumElectiveRequirement.findMany({
                where: { curriculumId },
                select: { id: true, track: true }
            }),
            db.curriculumCourse.findMany({
                where: {
                    curriculumId,
                    isTrackElective: true
                },
                select: {
                    courseId: true,
                    track: true
                }
            })
        ]);

        if (requirements.length === 0 || trackElectives.length === 0) {
            continue;
        }

        const options = [];
        for (const req of requirements) {
            for (const elective of trackElectives) {
                if (req.track && elective.track && req.track !== elective.track) {
                    continue;
                }
                options.push({
                    requirementId: req.id,
                    courseId: elective.courseId,
                    track: elective.track
                });
            }
        }

        if (options.length > 0) {
            await db.curriculumElectiveOption.createMany({
                data: options,
                skipDuplicates: true
            });
        }
    }

    return {
        curriculumsChecked: activeCurriculums.length,
        populatedCurriculumsCount,
        createdCoursesCount,
        addedAssignmentsCount,
        syncedElectiveSlotsCount
    };
}

async function main() {
    const result = await prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(724893514)`;
        return seedCurriculumCourses(tx);
    }, { maxWait: 15000, timeout: 120000 });

    console.log(
        `Curriculum courses seed complete: ${result.populatedCurriculumsCount}/${result.curriculumsChecked} curriculum(s) populated, ${result.createdCoursesCount} new course(s) created, ${result.addedAssignmentsCount} curriculum assignment(s) added, ${result.syncedElectiveSlotsCount} elective slot(s) synced.`
    );
}

if (require.main === module) {
    main()
        .catch((error) => {
            console.error(error);
            process.exitCode = 1;
        })
        .finally(async () => {
            await prisma.$disconnect();
        });
}

module.exports = { seedCurriculumCourses };
