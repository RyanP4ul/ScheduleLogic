const fs = require("node:fs");
const path = require("node:path");
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");
const { seedPrograms } = require("./seed-programs");

try {
    require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
} catch {
    // dotenv is optional when environment variables are already provided.
}

const prisma = new PrismaClient();
const usersFilePath = path.resolve(__dirname, "../../database/users.json");

const FULL_WEEK_AVAILABILITY = [
    { day: "MONDAY", startTime: "07:00", endTime: "20:00" },
    { day: "TUESDAY", startTime: "07:00", endTime: "20:00" },
    { day: "WEDNESDAY", startTime: "07:00", endTime: "20:00" },
    { day: "THURSDAY", startTime: "07:00", endTime: "20:00" },
    { day: "FRIDAY", startTime: "07:00", endTime: "20:00" },
    { day: "SATURDAY", startTime: "08:00", endTime: "17:00" }
];

const DEFAULT_FACULTY = [
    {
        displayId: "EMP-2026-0013",
        name: "Carlos Mendoza",
        email: "faculty.bscpe@schedulogic.com",
        role: "FACULTY",
        classification: "FULL_TIME",
        department: "ICT and Engineering",
        programCode: "BSCPE",
        availabilities: FULL_WEEK_AVAILABILITY
    },
    {
        displayId: "EMP-2026-0014",
        name: "Elena Villanueva",
        email: "faculty.bscs@schedulogic.com",
        role: "FACULTY",
        classification: "FULL_TIME",
        department: "ICT and Engineering",
        programCode: "BSCS",
        availabilities: FULL_WEEK_AVAILABILITY
    },
    {
        displayId: "EMP-2026-0015",
        name: "Paolo Santos",
        email: "faculty.bmma@schedulogic.com",
        role: "FACULTY",
        classification: "FULL_TIME",
        department: "ICT and Engineering",
        programCode: "BMMA",
        availabilities: FULL_WEEK_AVAILABILITY
    },
    {
        displayId: "EMP-2026-0016",
        name: "Clarisse Navarro",
        email: "faculty.bstm@schedulogic.com",
        role: "FACULTY",
        classification: "FULL_TIME",
        department: "TMHM",
        programCode: "BSTM",
        availabilities: FULL_WEEK_AVAILABILITY
    },
    {
        displayId: "EMP-2026-0017",
        name: "Jerome Bautista",
        email: "faculty.bshm@schedulogic.com",
        role: "FACULTY",
        classification: "FULL_TIME",
        department: "TMHM",
        programCode: "BSHM",
        availabilities: FULL_WEEK_AVAILABILITY
    },
    {
        displayId: "EMP-2026-0018",
        name: "Patricia Lim",
        email: "faculty.bsba@schedulogic.com",
        role: "FACULTY",
        classification: "FULL_TIME",
        department: "Business Management",
        programCode: "BSBA",
        availabilities: FULL_WEEK_AVAILABILITY
    },
    {
        displayId: "EMP-2026-0019",
        name: "Rafael Soriano",
        email: "faculty.ge@schedulogic.com",
        role: "FACULTY",
        classification: "FULL_TIME",
        department: "General Education",
        programCode: null,
        availabilities: FULL_WEEK_AVAILABILITY
    },
    {
        displayId: "EMP-2026-0020",
        name: "Miguel Ramos",
        email: "faculty.bsit@schedulogic.com",
        role: "FACULTY",
        classification: "FULL_TIME",
        department: "ICT and Engineering",
        programCode: "BSIT",
        availabilities: FULL_WEEK_AVAILABILITY
    }
];

function readUsers() {
    const mergedByEmail = new Map();

    if (fs.existsSync(usersFilePath)) {
        const exported = JSON.parse(fs.readFileSync(usersFilePath, "utf8"));
        for (const row of exported) {
            const email = String(row.email || "").trim().toLowerCase();
            if (!email) continue;

            mergedByEmail.set(email, {
                displayId: row.displayId ?? null,
                name: row.name,
                email: row.email,
                role: row.role,
                classification: row.classification ?? "FULL_TIME",
                department: row.department ?? null,
                programCode: row.program?.code
                    ? String(row.program.code).trim().toUpperCase()
                    : null,
                availabilities: Array.isArray(row.availabilities)
                    ? row.availabilities.map((a) => ({
                        day: a.day,
                        startTime: a.startTime,
                        endTime: a.endTime
                    }))
                    : [],
                createdAt: row.createdAt,
                updatedAt: row.updatedAt
            });
        }
    }

    for (const fallback of DEFAULT_FACULTY) {
        const email = fallback.email.trim().toLowerCase();
        if (!mergedByEmail.has(email)) {
            mergedByEmail.set(email, fallback);
        }
    }

    return Array.from(mergedByEmail.values());
}

async function resolveDisplayId(db, preferredDisplayId) {
    if (!preferredDisplayId) {
        return null;
    }

    const existing = await db.user.findUnique({
        where: { displayId: preferredDisplayId },
        select: { id: true }
    });

    if (!existing) {
        return preferredDisplayId;
    }

    const yearMatch = String(preferredDisplayId).match(/^EMP-(\d{4})-(\d+)$/);
    const prefix = yearMatch ? `EMP-${yearMatch[1]}-` : `EMP-${new Date().getFullYear()}-`;

    const allWithPrefix = await db.user.findMany({
        where: { displayId: { startsWith: prefix } },
        select: { displayId: true }
    });

    let maxNum = 0;
    for (const item of allWithPrefix) {
        const match = item.displayId?.match(new RegExp(`^${prefix}(\\d+)$`));
        if (match) {
            const num = Number(match[1]);
            if (num > maxNum) maxNum = num;
        }
    }

    return `${prefix}${String(maxNum + 1).padStart(4, "0")}`;
}

async function seedAvailabilitiesForUser(db, userId, availabilities) {
    if (!Array.isArray(availabilities) || availabilities.length === 0) {
        return 0;
    }

    const existingCount = await db.facultyAvailability.count({
        where: { facultyId: userId }
    });

    if (existingCount > 0) {
        return 0;
    }

    let created = 0;

    for (const item of availabilities) {
        if (!item?.day || !item?.startTime || !item?.endTime) {
            continue;
        }

        await db.facultyAvailability.upsert({
            where: {
                facultyId_day: {
                    facultyId: userId,
                    day: item.day
                }
            },
            update: {},
            create: {
                facultyId: userId,
                day: item.day,
                startTime: item.startTime,
                endTime: item.endTime
            }
        });

        created += 1;
    }

    return created;
}

async function seedUsers(db) {
    // Ensure programs exist before assigning programId to faculty/program heads.
    await seedPrograms(db);

    const programs = await db.program.findMany({
        select: { id: true, code: true }
    });
    const programIdByCode = new Map(
        programs.map((p) => [p.code.trim().toUpperCase(), p.id])
    );

    const users = readUsers();
    const defaultPassword = process.env.SEED_USER_PASSWORD || "123456";
    const adminPassword = process.env.ADMIN_PASSWORD || defaultPassword;

    let createdCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;
    let availabilitiesCreated = 0;

    for (const row of users) {
        const resolvedProgramId = row.programCode
            ? (programIdByCode.get(row.programCode) ?? null)
            : null;

        const existing = await db.user.findUnique({
            where: { email: row.email }
        });

        if (existing) {
            const updateData = {};

            if (existing.programId === null && resolvedProgramId !== null) {
                updateData.programId = resolvedProgramId;
            }

            if (!existing.department && row.department) {
                updateData.department = row.department;
            }

            if (Object.keys(updateData).length > 0) {
                await db.user.update({
                    where: { id: existing.id },
                    data: updateData
                });
                updatedCount += 1;
            } else {
                skippedCount += 1;
            }

            availabilitiesCreated += await seedAvailabilitiesForUser(
                db,
                existing.id,
                row.availabilities
            );

            continue;
        }

        const rawPassword = row.role === "ADMIN" ? adminPassword : defaultPassword;
        const hashedPassword = await bcrypt.hash(rawPassword, 12);
        const displayId = await resolveDisplayId(db, row.displayId);

        const createdUser = await db.user.create({
            data: {
                displayId,
                name: row.name,
                email: row.email,
                password: hashedPassword,
                mustChangePassword: row.role !== "ADMIN",
                role: row.role,
                classification: row.classification ?? "FULL_TIME",
                department: row.department ?? null,
                programId: resolvedProgramId,
                ...(row.createdAt ? { createdAt: new Date(row.createdAt) } : {}),
                ...(row.updatedAt ? { updatedAt: new Date(row.updatedAt) } : {})
            }
        });

        availabilitiesCreated += await seedAvailabilitiesForUser(
            db,
            createdUser.id,
            row.availabilities
        );

        createdCount += 1;
    }

    return {
        createdCount,
        updatedCount,
        skippedCount,
        availabilitiesCreated,
        total: users.length
    };
}

async function main() {
    const result = await prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(724893507)`;
        return seedUsers(tx);
    }, { timeout: 120000 });

    console.log(
        `Users seed complete: ${result.createdCount} created, ${result.updatedCount} updated, ${result.skippedCount} skipped, ${result.availabilitiesCreated} availabilities created (total: ${result.total}).`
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

module.exports = { seedUsers };
