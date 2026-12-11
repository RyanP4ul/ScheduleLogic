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
const sectionsFilePath = path.resolve(__dirname, "../../database/sections.json");

const DEFAULT_SECTIONS = [
    {
        name: "BSIT - 1A",
        yearLevel: 1,
        status: "ACTIVE",
        programCode: "BSIT",
        curriculumRef: "CUR-0001",
        schoolYear: "2030-2031",
        semester: "FIRST"
    },
    {
        name: "BMMA - 1A",
        yearLevel: 1,
        status: "ACTIVE",
        programCode: "BMMA",
        curriculumRef: "CUR-0002",
        schoolYear: "2030-2031",
        semester: "FIRST"
    },
    {
        name: "BSIT - 1C",
        yearLevel: 1,
        status: "ACTIVE",
        programCode: "BSIT",
        curriculumRef: "CUR-0001",
        schoolYear: "2030-2031",
        semester: "FIRST"
    },
    {
        name: "BSCPE - 1A",
        yearLevel: 1,
        status: "ACTIVE",
        programCode: "BSCPE",
        curriculumRef: "BSCPE-22-01",
        schoolYear: "2030-2031",
        semester: "FIRST"
    },
    {
        name: "BSCS - 1A",
        yearLevel: 1,
        status: "ACTIVE",
        programCode: "BSCS",
        curriculumRef: "BSCS-24-01",
        schoolYear: "2030-2031",
        semester: "FIRST"
    },
    {
        name: "BSTM - 1A",
        yearLevel: 1,
        status: "ACTIVE",
        programCode: "BSTM",
        curriculumRef: "BSTM-22-01",
        schoolYear: "2030-2031",
        semester: "FIRST"
    },
    {
        name: "BSHM - 1A",
        yearLevel: 1,
        status: "ACTIVE",
        programCode: "BSHM",
        curriculumRef: "BSHM-22-01",
        schoolYear: "2030-2031",
        semester: "FIRST"
    },
    {
        name: "BSBA - 1A",
        yearLevel: 1,
        status: "ACTIVE",
        programCode: "BSBA",
        curriculumRef: "BSBA-24-01",
        schoolYear: "2030-2031",
        semester: "FIRST"
    }
];

function readSections() {
    const mergedByKey = new Map();

    if (fs.existsSync(sectionsFilePath)) {
        const exported = JSON.parse(fs.readFileSync(sectionsFilePath, "utf8"));
        for (const row of exported) {
            const name = String(row.name || "").trim();
            const programCode = String(row.program?.code || "").trim().toUpperCase();
            const schoolYear = String(
                row.academicPeriod?.schoolYear || row.curriculum?.schoolYear || ""
            ).trim();
            const semester = String(
                row.academicPeriod?.semester || "FIRST"
            ).trim().toUpperCase();

            if (!name || !programCode) continue;

            const key = `${name.toUpperCase()}::${schoolYear}::${semester}`;
            mergedByKey.set(key, {
                name,
                yearLevel: Number(row.yearLevel) || 1,
                status: row.status || "ACTIVE",
                programCode,
                curriculumRef: row.curriculum?.displayId
                    ? String(row.curriculum.displayId).trim().toUpperCase()
                    : row.curriculum?.versionName
                        ? `${programCode}-${String(row.curriculum.versionName).trim().toUpperCase()}`
                        : null,
                schoolYear,
                semester,
                createdAt: row.createdAt,
                updatedAt: row.updatedAt
            });
        }
    }

    for (const fallback of DEFAULT_SECTIONS) {
        const key = `${fallback.name.toUpperCase()}::${fallback.schoolYear}::${fallback.semester}`;
        if (!mergedByKey.has(key)) {
            mergedByKey.set(key, fallback);
        }
    }

    return Array.from(mergedByKey.values());
}

function resolveCurriculum(ref, programId, allCurriculums, activeCurriculums) {
    if (ref) {
        const normalizedRef = ref.trim().toUpperCase();

        const byDisplayId = allCurriculums.find(
            (c) => c.displayId.trim().toUpperCase() === normalizedRef
        );
        if (byDisplayId) return byDisplayId;

        const byComposite = activeCurriculums.find((c) => {
            const progCode = (c.program?.code || "").trim().toUpperCase();
            const verName = (c.versionName || "").trim().toUpperCase();
            return (
                `${progCode}-${verName}` === normalizedRef ||
                (verName === normalizedRef && verName.startsWith(`${progCode}-`))
            );
        });
        if (byComposite) return byComposite;
    }

    return activeCurriculums.find((c) => c.programId === programId) || null;
}

async function seedSections(db) {
    // Ensure programs, active academic periods, and curricula exist first.
    await seedCurricula(db);

    const [programs, allCurriculums, academicPeriods] = await Promise.all([
        db.program.findMany({
            select: { id: true, code: true }
        }),
        db.curriculum.findMany({
            include: {
                program: { select: { code: true } },
                academicPeriod: { select: { status: true } }
            },
            orderBy: { id: "asc" }
        }),
        db.academicPeriod.findMany({
            orderBy: { id: "asc" }
        })
    ]);

    const programByCode = new Map(
        programs.map((p) => [p.code.trim().toUpperCase(), p])
    );

    const activeCurriculums = allCurriculums.filter(
        (c) => c.academicPeriodId === null || c.academicPeriod?.status === "ACTIVE"
    );

    const periodByKey = new Map(
        academicPeriods.map((p) => [`${p.schoolYear}::${p.semester}`, p])
    );
    const defaultActivePeriod =
        academicPeriods.find((p) => p.status === "ACTIVE") || academicPeriods[0] || null;

    const sections = readSections();

    let createdCount = 0;
    let skippedCount = 0;

    for (const row of sections) {
        const program = programByCode.get(row.programCode);
        if (!program) continue;

        const curriculum = resolveCurriculum(
            row.curriculumRef,
            program.id,
            allCurriculums,
            activeCurriculums
        );
        if (!curriculum) continue;

        const academicPeriod =
            periodByKey.get(`${row.schoolYear}::${row.semester}`) ||
            (curriculum.academicPeriodId
                ? academicPeriods.find((p) => p.id === curriculum.academicPeriodId)
                : null) ||
            defaultActivePeriod;

        if (!academicPeriod) continue;

        const existing = await db.section.findUnique({
            where: {
                name_academicPeriodId: {
                    name: row.name,
                    academicPeriodId: academicPeriod.id
                }
            }
        });

        if (existing) {
            skippedCount += 1;
            continue;
        }

        await db.section.create({
            data: {
                name: row.name,
                yearLevel: row.yearLevel,
                status: row.status,
                programId: program.id,
                curriculumId: curriculum.id,
                academicPeriodId: academicPeriod.id,
                ...(row.createdAt ? { createdAt: new Date(row.createdAt) } : {}),
                ...(row.updatedAt ? { updatedAt: new Date(row.updatedAt) } : {})
            }
        });

        createdCount += 1;
    }

    return {
        createdCount,
        skippedCount,
        total: sections.length
    };
}

async function main() {
    const result = await prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(724893512)`;
        return seedSections(tx);
    }, { maxWait: 15000, timeout: 120000 });

    console.log(
        `Sections seed complete: ${result.createdCount} created, ${result.skippedCount} skipped (total: ${result.total}).`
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

module.exports = { seedSections };
