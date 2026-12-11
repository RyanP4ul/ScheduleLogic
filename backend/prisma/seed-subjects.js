const fs = require("node:fs");
const path = require("node:path");
const { PrismaClient } = require("@prisma/client");
const { seedCurricula } = require("./seed-curricula");

try {
    require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
} catch {
    // dotenv is optional when environment variables are already provided.
}

const prisma = new PrismaClient();
const coursesJsonPath = path.resolve(__dirname, "../../database/courses.json");

const MAX_SEED_SUBJECTS = 10;

const DEPARTMENT_ALIASES = {
    "TOURISM AND HOSPITALITY MANAGEMENT": "TMHM",
    "BUSINESS AND MANAGEMENT": "BUSINESS MANAGEMENT"
};

const CATEGORY_ALIASES = {
    "GENERAL EDUCATION": "GE"
};

const DEFAULT_SUBJECTS = [
    {
        code: "CITE1003",
        name: "Computer Programming 1",
        department: "ICT AND ENGINEERING",
        category: "MAJOR",
        lectureHours: 3,
        laboratoryHours: 3,
        units: 3,
        status: "ACTIVE",
        curriculumCourses: [{ curriculum: { displayId: "CUR-0001" }, yearLevel: 1, semester: "FIRST" }]
    },
    {
        code: "CITE1004",
        name: "Introduction to Computing",
        department: "ICT AND ENGINEERING",
        category: "MAJOR",
        lectureHours: 3,
        laboratoryHours: 3,
        units: 3,
        status: "ACTIVE",
        curriculumCourses: [{ curriculum: { displayId: "CUR-0001" }, yearLevel: 1, semester: "FIRST" }]
    },
    {
        code: "GEDC1002",
        name: "The Contemporary World",
        department: "GENERAL EDUCATION",
        category: "GE",
        lectureHours: 3,
        laboratoryHours: 0,
        units: 3,
        status: "ACTIVE",
        curriculumCourses: [{ curriculum: { displayId: "CUR-0001" }, yearLevel: 1, semester: "FIRST" }]
    },
    {
        code: "GEDC1008",
        name: "Understanding the Self",
        department: "GENERAL EDUCATION",
        category: "GE",
        lectureHours: 3,
        laboratoryHours: 0,
        units: 3,
        status: "ACTIVE",
        curriculumCourses: [{ curriculum: { displayId: "CUR-0001" }, yearLevel: 1, semester: "FIRST" }]
    },
    {
        code: "GEDC1016",
        name: "Purposive Communication",
        department: "GENERAL EDUCATION",
        category: "GE",
        lectureHours: 3,
        laboratoryHours: 0,
        units: 3,
        status: "ACTIVE",
        curriculumCourses: [{ curriculum: { displayId: "CUR-0001" }, yearLevel: 1, semester: "FIRST" }]
    },
    {
        code: "GEDC1041",
        name: "Philippine Popular Culture",
        department: "GENERAL EDUCATION",
        category: "GE",
        lectureHours: 3,
        laboratoryHours: 0,
        units: 3,
        status: "ACTIVE",
        curriculumCourses: [{ curriculum: { displayId: "CUR-0001" }, yearLevel: 1, semester: "FIRST" }]
    },
    {
        code: "IT2203",
        name: "Network Technology 1",
        department: "ICT AND ENGINEERING",
        category: "MAJOR",
        lectureHours: 3,
        laboratoryHours: 2,
        units: 3,
        status: "ACTIVE",
        curriculumCourses: [{ curriculum: { displayId: "CUR-0001" }, yearLevel: 1, semester: "FIRST" }]
    },
    {
        code: "NSTP1008",
        name: "National Service Training Program 1",
        department: "GENERAL EDUCATION",
        category: "GE",
        lectureHours: 3,
        laboratoryHours: 0,
        units: 3,
        status: "ACTIVE",
        curriculumCourses: [{ curriculum: { displayId: "CUR-0001" }, yearLevel: 1, semester: "FIRST" }]
    },
    {
        code: "PHED1005",
        name: "P.E./PATHFIT 1. Movement Competency Training",
        department: "GENERAL EDUCATION",
        category: "GE",
        lectureHours: 3,
        laboratoryHours: 0,
        units: 2,
        status: "ACTIVE",
        curriculumCourses: [{ curriculum: { displayId: "CUR-0001" }, yearLevel: 1, semester: "FIRST" }]
    },
    {
        code: "STIC1002",
        name: "Euthenics 1",
        department: "GENERAL EDUCATION",
        category: "GE",
        lectureHours: 3,
        laboratoryHours: 0,
        units: 1,
        status: "ACTIVE",
        curriculumCourses: [
            { curriculum: { displayId: "CUR-0001" }, yearLevel: 1, semester: "FIRST" },
            { curriculum: { displayId: "CUR-0002" }, yearLevel: 1, semester: "FIRST" }
        ]
    }
];

function normalizeDepartment(value) {
    const normalized = String(value || "").trim().toUpperCase();
    return DEPARTMENT_ALIASES[normalized] || normalized;
}

function normalizeCategory(value) {
    const normalized = String(value || "MAJOR").trim().toUpperCase();
    return CATEGORY_ALIASES[normalized] || normalized;
}

function readSubjects() {
    if (fs.existsSync(coursesJsonPath)) {
        const exported = JSON.parse(fs.readFileSync(coursesJsonPath, "utf8"));
        if (Array.isArray(exported) && exported.length > 0) {
            return exported.slice(0, MAX_SEED_SUBJECTS);
        }
    }

    return DEFAULT_SUBJECTS.slice(0, MAX_SEED_SUBJECTS);
}

function resolveCurriculum(ref, allCurriculums, activeCurriculums) {
    const normalizedRef = String(ref || "").trim().toUpperCase();

    const byDisplayId = allCurriculums.find(
        (c) => c.displayId.trim().toUpperCase() === normalizedRef
    );
    if (byDisplayId) return byDisplayId;

    const matches = activeCurriculums.filter((c) => {
        const progCode = (c.program?.code || "").trim().toUpperCase();
        const verName = (c.versionName || "").trim().toUpperCase();
        if (!progCode || !verName) return false;
        return (
            `${progCode}-${verName}` === normalizedRef ||
            (verName === normalizedRef && verName.startsWith(`${progCode}-`))
        );
    });

    return matches.length === 1 ? matches[0] : null;
}

async function seedSubjects(db) {
    // Ensure programs, active academic periods, and curricula exist first.
    await seedCurricula(db);

    const [allCurriculums, existingCourses] = await Promise.all([
        db.curriculum.findMany({
            include: {
                program: { select: { code: true } },
                academicPeriod: { select: { status: true } }
            }
        }),
        db.course.findMany({
            select: {
                id: true,
                code: true,
                curriculumCourses: {
                    select: { curriculumId: true }
                }
            }
        })
    ]);

    const activeCurriculums = allCurriculums.filter(
        (c) => c.academicPeriodId === null || c.academicPeriod?.status === "ACTIVE"
    );

    const courseIdByCode = new Map();
    const assignedCurriculumsByCourseId = new Map();

    for (const c of existingCourses) {
        const code = c.code.trim().toUpperCase();
        courseIdByCode.set(code, c.id);
        assignedCurriculumsByCourseId.set(
            c.id,
            new Set(c.curriculumCourses.map((cc) => cc.curriculumId))
        );
    }

    const subjects = readSubjects();

    let createdCoursesCount = 0;
    let skippedCoursesCount = 0;
    let addedAssignmentsCount = 0;

    for (const row of subjects) {
        const code = String(row.code || "").trim().toUpperCase();
        if (!code) continue;

        let courseId = courseIdByCode.get(code);

        if (!courseId) {
            const created = await db.course.create({
                data: {
                    code,
                    name: String(row.name || code).trim(),
                    department: normalizeDepartment(row.department),
                    category: normalizeCategory(row.category),
                    lectureHours: Number(row.lectureHours) || 0,
                    laboratoryHours: Number(row.laboratoryHours) || 0,
                    units: Number(row.units) || 3,
                    status: row.status || "ACTIVE",
                    ...(row.createdAt ? { createdAt: new Date(row.createdAt) } : {}),
                    ...(row.updatedAt ? { updatedAt: new Date(row.updatedAt) } : {})
                },
                select: { id: true }
            });
            courseId = created.id;
            courseIdByCode.set(code, courseId);
            assignedCurriculumsByCourseId.set(courseId, new Set());
            createdCoursesCount += 1;
        } else {
            skippedCoursesCount += 1;
        }

        const existingSet = assignedCurriculumsByCourseId.get(courseId);

        for (const cc of row.curriculumCourses || []) {
            const ref = cc.curriculum?.displayId;
            if (!ref) continue;

            const resolved = resolveCurriculum(ref, allCurriculums, activeCurriculums);
            if (!resolved || existingSet.has(resolved.id)) continue;

            await db.curriculumCourse.create({
                data: {
                    courseId,
                    curriculumId: resolved.id,
                    yearLevel: cc.yearLevel ?? null,
                    semester: cc.semester ?? null,
                    track: cc.track ?? null,
                    isTrackElective: Boolean(cc.isTrackElective),
                    isElectiveSlot: Boolean(cc.isElectiveSlot)
                }
            });

            existingSet.add(resolved.id);
            addedAssignmentsCount += 1;
        }
    }

    return {
        createdCoursesCount,
        skippedCoursesCount,
        addedAssignmentsCount,
        total: subjects.length
    };
}

async function main() {
    const result = await prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(724893511)`;
        return seedSubjects(tx);
    }, { maxWait: 15000, timeout: 120000 });

    console.log(
        `Subjects seed complete: ${result.createdCoursesCount} created, ${result.skippedCoursesCount} skipped, ${result.addedAssignmentsCount} curriculum assignment(s) added (total in seed: ${result.total}).`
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

module.exports = { seedSubjects };
