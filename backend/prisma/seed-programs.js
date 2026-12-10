const fs = require("node:fs");
const path = require("node:path");
const { PrismaClient } = require("@prisma/client");

try {
    require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
} catch {
    // dotenv is optional when environment variables are already provided.
}

const prisma = new PrismaClient();
const programsFilePath = path.resolve(__dirname, "../../database/programs.json");

const DEFAULT_PROGRAMS = [
    {
        code: "BSIT",
        name: "Bachelor of Science in Information Technology",
        department: "ICT and Engineering",
        status: "ACTIVE"
    },
    {
        code: "BSPSYCH",
        name: "Bachelor of Science in Psychology",
        department: "General Education",
        status: "ACTIVE"
    },
    {
        code: "BSCS",
        name: "BS in Computer Science",
        department: "ICT and Engineering",
        status: "ACTIVE"
    },
    {
        code: "BSCPE",
        name: "BS in Computer Engineering",
        department: "ICT and Engineering",
        status: "ACTIVE"
    },
    {
        code: "BMMA",
        name: "Bachelor of Multimedia Arts",
        department: "ICT and Engineering",
        status: "ACTIVE"
    },
    {
        code: "BSTM",
        name: "Bachelor of Science in Tourism Management",
        department: "TMHM",
        status: "ACTIVE"
    },
    {
        code: "BSHM",
        name: "Bachelor of Science in Hospitality Management",
        department: "TMHM",
        status: "ACTIVE"
    },
    {
        code: "BSBA",
        name: "Bachelor of Science in Business Administration",
        department: "Business Management",
        status: "ACTIVE"
    }
];

function readPrograms() {
    const mergedByCode = new Map();

    if (fs.existsSync(programsFilePath)) {
        const exported = JSON.parse(fs.readFileSync(programsFilePath, "utf8"));
        for (const row of exported) {
            const code = String(row.code || "").trim().toUpperCase();
            if (!code) continue;
            mergedByCode.set(code, {
                code,
                name: String(row.name || code).trim(),
                department: String(row.department || "General Education").trim(),
                status: row.status || "ACTIVE",
                createdAt: row.createdAt,
                updatedAt: row.updatedAt
            });
        }
    }

    for (const fallback of DEFAULT_PROGRAMS) {
        if (!mergedByCode.has(fallback.code)) {
            mergedByCode.set(fallback.code, fallback);
        }
    }

    return Array.from(mergedByCode.values());
}

async function seedPrograms(db) {
    const programs = readPrograms();

    let createdCount = 0;
    let skippedCount = 0;

    for (const row of programs) {
        const existing = await db.program.findUnique({
            where: { code: row.code }
        });

        if (existing) {
            skippedCount += 1;
            continue;
        }

        await db.program.create({
            data: {
                code: row.code,
                name: row.name,
                department: row.department,
                status: row.status,
                ...(row.createdAt ? { createdAt: new Date(row.createdAt) } : {}),
                ...(row.updatedAt ? { updatedAt: new Date(row.updatedAt) } : {})
            }
        });

        createdCount += 1;
    }

    return { createdCount, skippedCount, total: programs.length };
}

async function main() {
    const result = await prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(724893508)`;
        return seedPrograms(tx);
    }, { timeout: 120000 });

    console.log(
        `Programs seed complete: ${result.createdCount} created, ${result.skippedCount} skipped (total: ${result.total}).`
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

module.exports = { seedPrograms };
