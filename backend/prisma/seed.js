const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function seedAdmin(db) {
    const adminEmail = process.env.ADMIN_EMAIL || "admin@edu.com";
    const adminPassword = process.env.ADMIN_PASSWORD || "123456";

    if (!adminEmail || !adminPassword) {
        throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD must be configured.");
    }

    await db.user.upsert({
        where: {
            email: adminEmail
        },
        update: {},
        create: {
            name: "System Administrator",
            email: adminEmail,
            password: await bcrypt.hash(adminPassword, 12),
            role: "ADMIN"
        }
    });

}

async function main() {
    if (process.argv.includes("--admin-only")) {
        await seedAdmin(prisma);
        console.log("Admin account ready.");
        return;
    }

    const { seedSnapshot } = require("./seed-snapshot");
    await prisma.$transaction(async (tx) => {
        // Serialize snapshot imports, including schedules without a unique business key.
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(724893506)`;
        await seedAdmin(tx);
        await seedSnapshot(tx);
    }, { timeout: 120000 });
    console.log("Database snapshot seeded.");
}

main()
    .catch((error) => {
        console.error(error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
