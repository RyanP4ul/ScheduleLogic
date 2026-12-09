const prisma = require("../src/config/prisma");

const PROGRAMS_TO_ENSURE = [
    {
        code: "BSCPE",
        name: "BS in Computer Engineering",
        department: "ICT and Engineering"
    },
    {
        code: "BSCS",
        name: "BS in Computer Science",
        department: "ICT and Engineering"
    },
    {
        code: "BSTM",
        name: "Bachelor of Science in Tourism Management",
        department: "TMHM"
    },
    {
        code: "BSHM",
        name: "Bachelor of Science in Hospitality Management",
        department: "TMHM"
    },
    {
        code: "BSBA",
        name: "Bachelor of Science in Business Administration",
        department: "Business Management"
    }
];

const CURRICULA_TO_ENSURE = [
    { programCode: "BSCPE", versionName: "22-01" },
    { programCode: "BSCS", versionName: "24-01" },
    { programCode: "BSTM", versionName: "22-01" },
    { programCode: "BSHM", versionName: "22-01" },
    { programCode: "BSBA", versionName: "24-01" }
];

const getNextCurriculumDisplayId = async () => {
    const all = await prisma.curriculum.findMany({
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
};

async function main() {
    const activePeriod = await prisma.academicPeriod.findFirst({
        where: { status: "ACTIVE" },
        orderBy: { id: "asc" }
    });

    if (!activePeriod) {
        throw new Error("No ACTIVE academic period found. Create an active academic period first.");
    }

    const programMap = new Map();

    for (const prog of PROGRAMS_TO_ENSURE) {
        const existing = await prisma.program.findUnique({
            where: { code: prog.code }
        });

        if (existing) {
            programMap.set(prog.code, existing);
            console.log(`Program exists: ${existing.code} (${existing.name})`);
        } else {
            const created = await prisma.program.create({
                data: {
                    code: prog.code,
                    name: prog.name,
                    department: prog.department,
                    status: "ACTIVE"
                }
            });
            programMap.set(prog.code, created);
            console.log(`Created program: ${created.code} (${created.name})`);
        }
    }

    for (const item of CURRICULA_TO_ENSURE) {
        const program = programMap.get(item.programCode);

        const existing = await prisma.curriculum.findFirst({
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
            console.log(
                `Curriculum exists: ${existing.displayId} -> ${item.programCode}-${existing.versionName}`
            );
            continue;
        }

        const displayId = await getNextCurriculumDisplayId();

        const created = await prisma.curriculum.create({
            data: {
                displayId,
                versionName: item.versionName,
                schoolYear: activePeriod.schoolYear,
                programId: program.id,
                academicPeriodId: activePeriod.id
            }
        });

        console.log(
            `Created curriculum: ${created.displayId} -> ${item.programCode}-${created.versionName} (${activePeriod.schoolYear})`
        );
    }
}

main()
    .catch((err) => {
        console.error("Failed to seed programs and curricula:", err);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
