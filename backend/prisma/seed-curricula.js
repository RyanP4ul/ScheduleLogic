const fs = require("node:fs");
const path = require("node:path");
const { PrismaClient } = require("@prisma/client");
const { seedPrograms } = require("./seed-programs");

try {
    require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
} catch {
    // dotenv is optional when environment variables are already provided.
}

const prisma = new PrismaClient();
const curriculumFilePath = path.resolve(__dirname, "../../database/curriculum.json");
const academicPeriodsFilePath = path.resolve(__dirname, "../../database/academic-periods.json");

const DEFAULT_ACTIVE_PERIOD = {
    schoolYear: "2030-2031",
    semester: "FIRST",
    remarks: null,
    status: "ACTIVE"
};

const REQUIRED_CSV_CURRICULA = [
	{ programCode: "BSCPE", versionName: "24-01" },
    { programCode: "BSCPE", versionName: "22-01" },
    { programCode: "BSCS", versionName: "24-01" },
    { programCode: "BSTM", versionName: "22-01" },
    { programCode: "BSHM", versionName: "22-01" },
    { programCode: "BSBA", versionName: "24-01" }
];

function readExportedCurricula() {
    if (!fs.existsSync(curriculumFilePath)) {
        return [];
    }

    const exported = JSON.parse(fs.readFileSync(curriculumFilePath, "utf8"));
    return exported
        .filter((item) => item?.program?.code && item?.versionName)
        .map((item) => ({
            displayId: item.displayId ? String(item.displayId).trim().toUpperCase() : null,
            programCode: String(item.program.code).trim().toUpperCase(),
            versionName: String(item.versionName).trim(),
            schoolYear: String(item.schoolYear || "").trim(),
            academicPeriod: item.academicPeriod
                ? {
                    schoolYear: String(item.academicPeriod.schoolYear || item.schoolYear || "").trim(),
                    semester: item.academicPeriod.semester || "FIRST",
                    remarks: item.academicPeriod.remarks ?? null,
                    status: item.academicPeriod.status || "ACTIVE"
                }
                : null,
            createdAt: item.createdAt,
            updatedAt: item.updatedAt
        }));
}

async function ensureAcademicPeriod(db, spec) {
    const schoolYear = spec.schoolYear;
    const semester = spec.semester || "FIRST";

    const existing = await db.academicPeriod.findUnique({
        where: {
            schoolYear_semester: {
                schoolYear,
                semester
            }
        }
    });

    if (existing) {
        return { period: existing, created: false };
    }

    const created = await db.academicPeriod.create({
        data: {
            schoolYear,
            semester,
            remarks: spec.remarks ?? null,
            status: spec.status || "ACTIVE"
        }
    });

    return { period: created, created: true };
}

async function ensureDefaultActivePeriod(db) {
    const existingActive = await db.academicPeriod.findFirst({
        where: { status: "ACTIVE" },
        orderBy: { id: "asc" }
    });

    if (existingActive) {
        return { period: existingActive, created: false };
    }

    if (fs.existsSync(academicPeriodsFilePath)) {
        const exportedPeriods = JSON.parse(fs.readFileSync(academicPeriodsFilePath, "utf8"));
        const firstActive = exportedPeriods.find((p) => p.status === "ACTIVE");
        if (firstActive) {
            return ensureAcademicPeriod(db, firstActive);
        }
    }

    return ensureAcademicPeriod(db, DEFAULT_ACTIVE_PERIOD);
}

async function getNextCurriculumDisplayId(db) {
    const all = await db.curriculum.findMany({
        where: { displayId: { startsWith: "CUR-" } },
        select: { displayId: true }
    });

    let maxNum = 0;

    for (const item of all) {
        const match = item.displayId.match(/^CUR-(\d+)$/);
        if (match) {
            const num = Number(match[1]);
            if (num > maxNum) maxNum = num;
        }
    }

    return `CUR-${String(maxNum + 1).padStart(4, "0")}`;
}

async function seedCurricula(db) {
    // Ensure all programs exist before creating curricula.
    await seedPrograms(db);

    const programs = await db.program.findMany({
        select: { id: true, code: true }
    });
    const programMap = new Map(
        programs.map((p) => [p.code.trim().toUpperCase(), p])
    );

    let periodsCreated = 0;
    let createdCount = 0;
    let skippedCount = 0;

    // 1. Seed curricula from database/curriculum.json (preserving displayIds & periods)
    const exportedCurricula = readExportedCurricula();

    for (const item of exportedCurricula) {
        const program = programMap.get(item.programCode);
        if (!program) continue;

        let existing = null;

        if (item.displayId) {
            existing = await db.curriculum.findUnique({
                where: { displayId: item.displayId }
            });
        }

        if (!existing) {
            existing = await db.curriculum.findFirst({
                where: {
                    programId: program.id,
                    versionName: item.versionName,
                    schoolYear: item.schoolYear || undefined
                }
            });
        }

        if (existing) {
            skippedCount += 1;
            continue;
        }

        let academicPeriod = null;
        if (item.academicPeriod?.schoolYear) {
            const periodResult = await ensureAcademicPeriod(db, item.academicPeriod);
            academicPeriod = periodResult.period;
            if (periodResult.created) periodsCreated += 1;
        } else {
            const periodResult = await ensureDefaultActivePeriod(db);
            academicPeriod = periodResult.period;
            if (periodResult.created) periodsCreated += 1;
        }

        const displayId = item.displayId || (await getNextCurriculumDisplayId(db));

        await db.curriculum.create({
            data: {
                displayId,
                versionName: item.versionName,
                schoolYear: item.schoolYear || academicPeriod.schoolYear,
                programId: program.id,
                academicPeriodId: academicPeriod.id,
                ...(item.createdAt ? { createdAt: new Date(item.createdAt) } : {}),
                ...(item.updatedAt ? { updatedAt: new Date(item.updatedAt) } : {})
            }
        });

        createdCount += 1;
    }

    // 2. Ensure the 5 standard CSV curricula exist under an ACTIVE academic period
    const defaultPeriodResult = await ensureDefaultActivePeriod(db);
    const activePeriod = defaultPeriodResult.period;
    if (defaultPeriodResult.created) periodsCreated += 1;

    for (const item of REQUIRED_CSV_CURRICULA) {
        const program = programMap.get(item.programCode);
        if (!program) continue;

        const existing = await db.curriculum.findFirst({
            where: {
                programId: program.id,
                versionName: item.versionName,
                OR: [
                    { academicPeriodId: null },
                    { academicPeriod: { status: "ACTIVE" } }
                ]
            }
        });

        if (existing) {
            skippedCount += 1;
            continue;
        }

        const displayId = await getNextCurriculumDisplayId(db);

        await db.curriculum.create({
            data: {
                displayId,
                versionName: item.versionName,
                schoolYear: activePeriod.schoolYear,
                programId: program.id,
                academicPeriodId: activePeriod.id
            }
        });

        createdCount += 1;
    }

    return {
        periodsCreated,
        createdCount,
        skippedCount,
        total: exportedCurricula.length + REQUIRED_CSV_CURRICULA.length
    };
}

async function main() {
    const result = await prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(724893510)`;
        return seedCurricula(tx);
    }, { timeout: 120000 });

    console.log(
        `Curricula seed complete: ${result.createdCount} created, ${result.skippedCount} skipped` +
        (result.periodsCreated > 0 ? ` (${result.periodsCreated} academic period(s) created)` : "") +
        ` (total: ${result.total}).`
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

module.exports = { seedCurricula };
