const fs = require("node:fs");
const path = require("node:path");
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

try {
    require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
} catch {
    // dotenv is optional when environment variables are already provided.
}

const prisma = new PrismaClient();
const usersFilePath = path.resolve(__dirname, "../../database/users.json");

function readUsers() {
    return JSON.parse(fs.readFileSync(usersFilePath, "utf8"));
}

async function seedUsers(db) {
    const users = readUsers();
    const defaultPassword = process.env.SEED_USER_PASSWORD || "123456";
    const adminPassword = process.env.ADMIN_PASSWORD || defaultPassword;

    let createdCount = 0;
    let skippedCount = 0;

    for (const row of users) {
        const existing = await db.user.findUnique({
            where: { email: row.email }
        });

        if (existing) {
            skippedCount += 1;
            continue;
        }

        const rawPassword = row.role === "ADMIN" ? adminPassword : defaultPassword;
        const hashedPassword = await bcrypt.hash(rawPassword, 12);

        await db.user.create({
            data: {
                displayId: row.displayId ?? null,
                name: row.name,
                email: row.email,
                password: hashedPassword,
                mustChangePassword: row.role !== "ADMIN",
                role: row.role,
                classification: row.classification ?? "FULL_TIME",
                department: row.department ?? null,
                programId: null,
                ...(row.createdAt ? { createdAt: new Date(row.createdAt) } : {}),
                ...(row.updatedAt ? { updatedAt: new Date(row.updatedAt) } : {})
            }
        });

        createdCount += 1;
    }

    return { createdCount, skippedCount, total: users.length };
}

async function main() {
    const result = await prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(724893507)`;
        return seedUsers(tx);
    }, { timeout: 120000 });

    console.log(
        `Users seed complete: ${result.createdCount} created, ${result.skippedCount} skipped (total in export: ${result.total}).`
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
