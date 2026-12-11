const path = require("node:path");
const { PrismaClient } = require("@prisma/client");
const { seedCurricula } = require("./seed-curricula");

try {
    require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
} catch {
    // dotenv is optional when environment variables are already provided.
}

const prisma = new PrismaClient();

// Full 4-year STI BSIT Curriculum (CUR-0001 / BSIT 24-01)
const BSIT_COURSES = [
    // ============================================================
    // YEAR 1 — FIRST SEMESTER
    // ============================================================
    {
        code: "CITE1004",
        name: "Introduction to Computing",
        department: "ICT AND ENGINEERING",
        category: "MAJOR",
        units: 3,
        lectureHours: 2,
        laboratoryHours: 3,
        yearLevel: 1,
        semester: "FIRST",
        prerequisites: []
    },
    {
        code: "CITE1003",
        name: "Computer Programming 1",
        department: "ICT AND ENGINEERING",
        category: "MAJOR",
        units: 3,
        lectureHours: 2,
        laboratoryHours: 3,
        yearLevel: 1,
        semester: "FIRST",
        prerequisites: []
    },
    {
        code: "GEDC1002",
        name: "The Contemporary World",
        department: "GENERAL EDUCATION",
        category: "GE",
        units: 3,
        lectureHours: 3,
        laboratoryHours: 0,
        yearLevel: 1,
        semester: "FIRST",
        prerequisites: []
    },
    {
        code: "GEDC1008",
        name: "Understanding the Self",
        department: "GENERAL EDUCATION",
        category: "GE",
        units: 3,
        lectureHours: 3,
        laboratoryHours: 0,
        yearLevel: 1,
        semester: "FIRST",
        prerequisites: []
    },
    {
        code: "GEDC1016",
        name: "Purposive Communication",
        department: "GENERAL EDUCATION",
        category: "GE",
        units: 3,
        lectureHours: 3,
        laboratoryHours: 0,
        yearLevel: 1,
        semester: "FIRST",
        prerequisites: []
    },
    {
        code: "GEDC1041",
        name: "Philippine Popular Culture",
        department: "GENERAL EDUCATION",
        category: "GE",
        units: 3,
        lectureHours: 3,
        laboratoryHours: 0,
        yearLevel: 1,
        semester: "FIRST",
        prerequisites: []
    },
    {
        code: "NSTP1008",
        name: "National Service Training Program 1",
        department: "GENERAL EDUCATION",
        category: "GE",
        units: 3,
        lectureHours: 3,
        laboratoryHours: 0,
        yearLevel: 1,
        semester: "FIRST",
        prerequisites: []
    },
    {
        code: "PHED1005",
        name: "P.E./PATHFIT 1: Movement Competency Training",
        department: "GENERAL EDUCATION",
        category: "GE",
        units: 2,
        lectureHours: 2,
        laboratoryHours: 0,
        yearLevel: 1,
        semester: "FIRST",
        prerequisites: []
    },
    {
        code: "STIC1002",
        name: "Euthenics 1",
        department: "GENERAL EDUCATION",
        category: "GE",
        units: 1,
        lectureHours: 1,
        laboratoryHours: 0,
        yearLevel: 1,
        semester: "FIRST",
        prerequisites: []
    },

    // ============================================================
    // YEAR 1 — SECOND SEMESTER
    // ============================================================
    {
        code: "CITE1006",
        name: "Computer Programming 2",
        department: "ICT AND ENGINEERING",
        category: "MAJOR",
        units: 3,
        lectureHours: 2,
        laboratoryHours: 3,
        yearLevel: 1,
        semester: "SECOND",
        prerequisites: ["CITE1003"]
    },
    {
        code: "INTE1006",
        name: "Discrete Mathematics for IT",
        department: "ICT AND ENGINEERING",
        category: "MAJOR",
        units: 3,
        lectureHours: 3,
        laboratoryHours: 0,
        yearLevel: 1,
        semester: "SECOND",
        prerequisites: []
    },
    {
        code: "INTE1008",
        name: "Introduction to Human-Computer Interaction",
        department: "ICT AND ENGINEERING",
        category: "MAJOR",
        units: 3,
        lectureHours: 2,
        laboratoryHours: 3,
        yearLevel: 1,
        semester: "SECOND",
        prerequisites: ["CITE1004"]
    },
    {
        code: "GEDC1005",
        name: "Mathematics in the Modern World",
        department: "GENERAL EDUCATION",
        category: "GE",
        units: 3,
        lectureHours: 3,
        laboratoryHours: 0,
        yearLevel: 1,
        semester: "SECOND",
        prerequisites: []
    },
    {
        code: "GEDC1010",
        name: "Art Appreciation",
        department: "GENERAL EDUCATION",
        category: "GE",
        units: 3,
        lectureHours: 3,
        laboratoryHours: 0,
        yearLevel: 1,
        semester: "SECOND",
        prerequisites: []
    },
    {
        code: "GEDC1013",
        name: "Science, Technology, and Society",
        department: "GENERAL EDUCATION",
        category: "GE",
        units: 3,
        lectureHours: 3,
        laboratoryHours: 0,
        yearLevel: 1,
        semester: "SECOND",
        prerequisites: []
    },
    {
        code: "NSTP1010",
        name: "National Service Training Program 2",
        department: "GENERAL EDUCATION",
        category: "GE",
        units: 3,
        lectureHours: 3,
        laboratoryHours: 0,
        yearLevel: 1,
        semester: "SECOND",
        prerequisites: ["NSTP1008"]
    },
    {
        code: "PHED1006",
        name: "P.E./PATHFIT 2: Exercise-based Fitness Activities",
        department: "GENERAL EDUCATION",
        category: "GE",
        units: 2,
        lectureHours: 2,
        laboratoryHours: 0,
        yearLevel: 1,
        semester: "SECOND",
        prerequisites: ["PHED1005"]
    },

    // ============================================================
    // YEAR 2 — FIRST SEMESTER
    // ============================================================
    {
        code: "COSC1003",
        name: "Data Structures and Algorithms",
        department: "ICT AND ENGINEERING",
        category: "MAJOR",
        units: 3,
        lectureHours: 2,
        laboratoryHours: 3,
        yearLevel: 2,
        semester: "FIRST",
        prerequisites: ["CITE1006"]
    },
    {
        code: "CITE1010",
        name: "Computer Programming 3",
        department: "ICT AND ENGINEERING",
        category: "MAJOR",
        units: 3,
        lectureHours: 2,
        laboratoryHours: 3,
        yearLevel: 2,
        semester: "FIRST",
        prerequisites: ["CITE1006"]
    },
    {
        code: "INTE1009",
        name: "Platform Technologies",
        department: "ICT AND ENGINEERING",
        category: "MAJOR",
        units: 3,
        lectureHours: 2,
        laboratoryHours: 3,
        yearLevel: 2,
        semester: "FIRST",
        prerequisites: ["CITE1004"]
    },
    {
        code: "INTE1010",
        name: "Object-Oriented Programming",
        department: "ICT AND ENGINEERING",
        category: "MAJOR",
        units: 3,
        lectureHours: 2,
        laboratoryHours: 3,
        yearLevel: 2,
        semester: "FIRST",
        prerequisites: ["CITE1006"]
    },
    {
        code: "GEDC1006",
        name: "Readings in Philippine History",
        department: "GENERAL EDUCATION",
        category: "GE",
        units: 3,
        lectureHours: 3,
        laboratoryHours: 0,
        yearLevel: 2,
        semester: "FIRST",
        prerequisites: []
    },
    {
        code: "GEDC1009",
        name: "Ethics",
        department: "GENERAL EDUCATION",
        category: "GE",
        units: 3,
        lectureHours: 3,
        laboratoryHours: 0,
        yearLevel: 2,
        semester: "FIRST",
        prerequisites: []
    },
    {
        code: "GEDC1014",
        name: "Rizal's Life and Works",
        department: "GENERAL EDUCATION",
        category: "GE",
        units: 3,
        lectureHours: 3,
        laboratoryHours: 0,
        yearLevel: 2,
        semester: "FIRST",
        prerequisites: []
    },
    {
        code: "PHED1007",
        name: "P.E./PATHFIT 3: Individual-Dual Sports",
        department: "GENERAL EDUCATION",
        category: "GE",
        units: 2,
        lectureHours: 2,
        laboratoryHours: 0,
        yearLevel: 2,
        semester: "FIRST",
        prerequisites: ["PHED1005", "PHED1006"]
    },

    // ============================================================
    // YEAR 2 — SECOND SEMESTER
    // ============================================================
    {
        code: "CITE1011",
        name: "Information Management",
        department: "ICT AND ENGINEERING",
        category: "MAJOR",
        units: 3,
        lectureHours: 2,
        laboratoryHours: 3,
        yearLevel: 2,
        semester: "SECOND",
        prerequisites: ["COSC1003"]
    },
    {
        code: "INTE1011",
        name: "Web Systems and Technologies",
        department: "ICT AND ENGINEERING",
        category: "MAJOR",
        units: 3,
        lectureHours: 2,
        laboratoryHours: 3,
        yearLevel: 2,
        semester: "SECOND",
        prerequisites: ["CITE1010"]
    },
    {
        code: "INTE1012",
        name: "Networking 1",
        department: "ICT AND ENGINEERING",
        category: "MAJOR",
        units: 3,
        lectureHours: 2,
        laboratoryHours: 3,
        yearLevel: 2,
        semester: "SECOND",
        prerequisites: ["INTE1009"]
    },
    {
        code: "INTE1013",
        name: "Quantitative Methods",
        department: "ICT AND ENGINEERING",
        category: "MAJOR",
        units: 3,
        lectureHours: 3,
        laboratoryHours: 0,
        yearLevel: 2,
        semester: "SECOND",
        prerequisites: ["INTE1006"]
    },
    {
        code: "INTE1014",
        name: "Integrative Programming and Technologies 1",
        department: "ICT AND ENGINEERING",
        category: "MAJOR",
        units: 3,
        lectureHours: 2,
        laboratoryHours: 3,
        yearLevel: 2,
        semester: "SECOND",
        prerequisites: ["INTE1010"]
    },
    {
        code: "GEDC1003",
        name: "The Entrepreneurial Mind",
        department: "GENERAL EDUCATION",
        category: "GE",
        units: 3,
        lectureHours: 3,
        laboratoryHours: 0,
        yearLevel: 2,
        semester: "SECOND",
        prerequisites: []
    },
    {
        code: "GEDC1045",
        name: "Great Books",
        department: "GENERAL EDUCATION",
        category: "GE",
        units: 3,
        lectureHours: 3,
        laboratoryHours: 0,
        yearLevel: 2,
        semester: "SECOND",
        prerequisites: []
    },
    {
        code: "PHED1008",
        name: "P.E./PATHFIT 4: Team Sports",
        department: "GENERAL EDUCATION",
        category: "GE",
        units: 2,
        lectureHours: 2,
        laboratoryHours: 0,
        yearLevel: 2,
        semester: "SECOND",
        prerequisites: ["PHED1005", "PHED1006"]
    },

    // ============================================================
    // YEAR 3 — FIRST SEMESTER
    // ============================================================
    {
        code: "CITE1008",
        name: "Application Development and Emerging Technologies",
        department: "ICT AND ENGINEERING",
        category: "MAJOR",
        units: 3,
        lectureHours: 2,
        laboratoryHours: 3,
        yearLevel: 3,
        semester: "FIRST",
        prerequisites: ["CITE1011"]
    },
    {
        code: "INTE1015",
        name: "Advanced Database Systems",
        department: "ICT AND ENGINEERING",
        category: "MAJOR",
        units: 3,
        lectureHours: 2,
        laboratoryHours: 3,
        yearLevel: 3,
        semester: "FIRST",
        prerequisites: ["CITE1011"]
    },
    {
        code: "INTE1016",
        name: "Networking 2",
        department: "ICT AND ENGINEERING",
        category: "MAJOR",
        units: 3,
        lectureHours: 2,
        laboratoryHours: 3,
        yearLevel: 3,
        semester: "FIRST",
        prerequisites: ["INTE1012"]
    },
    {
        code: "INTE1017",
        name: "Event-Driven Programming",
        department: "ICT AND ENGINEERING",
        category: "MAJOR",
        units: 3,
        lectureHours: 2,
        laboratoryHours: 3,
        yearLevel: 3,
        semester: "FIRST",
        prerequisites: ["INTE1010"]
    },
    {
        code: "INTE1018",
        name: "Systems Integration and Architecture 1",
        department: "ICT AND ENGINEERING",
        category: "MAJOR",
        units: 3,
        lectureHours: 2,
        laboratoryHours: 3,
        yearLevel: 3,
        semester: "FIRST",
        prerequisites: ["INTE1014"]
    },
    {
        code: "INTE1019",
        name: "IT Elective 1",
        department: "ICT AND ENGINEERING",
        category: "ELECTIVE",
        units: 3,
        lectureHours: 2,
        laboratoryHours: 3,
        yearLevel: 3,
        semester: "FIRST",
        isElectiveSlot: true,
        prerequisites: []
    },
    {
        code: "INSY1010",
        name: "Information Assurance and Security 1",
        department: "ICT AND ENGINEERING",
        category: "MAJOR",
        units: 3,
        lectureHours: 2,
        laboratoryHours: 3,
        yearLevel: 3,
        semester: "FIRST",
        prerequisites: ["CITE1011"]
    },

    // ============================================================
    // YEAR 3 — SECOND SEMESTER
    // ============================================================
    {
        code: "INTE1020",
        name: "Mobile Systems and Technologies",
        department: "ICT AND ENGINEERING",
        category: "MAJOR",
        units: 3,
        lectureHours: 2,
        laboratoryHours: 3,
        yearLevel: 3,
        semester: "SECOND",
        prerequisites: ["CITE1008"]
    },
    {
        code: "INTE1021",
        name: "Systems Administration and Maintenance",
        department: "ICT AND ENGINEERING",
        category: "MAJOR",
        units: 3,
        lectureHours: 2,
        laboratoryHours: 3,
        yearLevel: 3,
        semester: "SECOND",
        prerequisites: ["INTE1016"]
    },
    {
        code: "INTE1022",
        name: "Information Assurance and Security 2",
        department: "ICT AND ENGINEERING",
        category: "MAJOR",
        units: 3,
        lectureHours: 2,
        laboratoryHours: 3,
        yearLevel: 3,
        semester: "SECOND",
        prerequisites: ["INSY1010"]
    },
    {
        code: "INTE1024",
        name: "Management Information Systems",
        department: "ICT AND ENGINEERING",
        category: "MAJOR",
        units: 3,
        lectureHours: 3,
        laboratoryHours: 0,
        yearLevel: 3,
        semester: "SECOND",
        prerequisites: ["CITE1011"]
    },
    {
        code: "INTE1025",
        name: "IT Capstone Project 1",
        department: "ICT AND ENGINEERING",
        category: "MAJOR",
        units: 3,
        lectureHours: 3,
        laboratoryHours: 0,
        yearLevel: 3,
        semester: "SECOND",
        prerequisites: ["CITE1008", "INTE1018"]
    },
    {
        code: "INTE1027",
        name: "IT Elective 2",
        department: "ICT AND ENGINEERING",
        category: "ELECTIVE",
        units: 3,
        lectureHours: 2,
        laboratoryHours: 3,
        yearLevel: 3,
        semester: "SECOND",
        isElectiveSlot: true,
        prerequisites: []
    },
    {
        code: "INTE1028",
        name: "Cloud Computing and Virtualization",
        department: "ICT AND ENGINEERING",
        category: "MAJOR",
        units: 3,
        lectureHours: 2,
        laboratoryHours: 3,
        yearLevel: 3,
        semester: "SECOND",
        prerequisites: ["INTE1016"]
    },

    // ============================================================
    // YEAR 4 — FIRST SEMESTER
    // ============================================================
    {
        code: "INTE1029",
        name: "IT Capstone Project 2",
        department: "ICT AND ENGINEERING",
        category: "MAJOR",
        units: 3,
        lectureHours: 3,
        laboratoryHours: 0,
        yearLevel: 4,
        semester: "FIRST",
        prerequisites: ["INTE1025"]
    },
    {
        code: "INTE1030",
        name: "IT Elective 3",
        department: "ICT AND ENGINEERING",
        category: "ELECTIVE",
        units: 3,
        lectureHours: 2,
        laboratoryHours: 3,
        yearLevel: 4,
        semester: "FIRST",
        isElectiveSlot: true,
        prerequisites: []
    },
    {
        code: "INTE1031",
        name: "IT Elective 4",
        department: "ICT AND ENGINEERING",
        category: "ELECTIVE",
        units: 3,
        lectureHours: 2,
        laboratoryHours: 3,
        yearLevel: 4,
        semester: "FIRST",
        isElectiveSlot: true,
        prerequisites: []
    },
    {
        code: "INSY1003",
        name: "Social and Professional Issues in IT",
        department: "ICT AND ENGINEERING",
        category: "MAJOR",
        units: 3,
        lectureHours: 3,
        laboratoryHours: 0,
        yearLevel: 4,
        semester: "FIRST",
        prerequisites: []
    },
    {
        code: "BUSS1013",
        name: "Technopreneurship",
        department: "ICT AND ENGINEERING",
        category: "MAJOR",
        units: 3,
        lectureHours: 3,
        laboratoryHours: 0,
        yearLevel: 4,
        semester: "FIRST",
        prerequisites: []
    },
    {
        code: "STIC1007",
        name: "Euthenics 2",
        department: "GENERAL EDUCATION",
        category: "GE",
        units: 1,
        lectureHours: 1,
        laboratoryHours: 0,
        yearLevel: 4,
        semester: "FIRST",
        prerequisites: ["STIC1002"]
    },

    // ============================================================
    // YEAR 4 — SECOND SEMESTER
    // ============================================================
    {
        code: "INTE1032",
        name: "IT Practicum (486 Hours)",
        department: "ICT AND ENGINEERING",
        category: "MAJOR",
        units: 6,
        lectureHours: 0,
        laboratoryHours: 6,
        yearLevel: 4,
        semester: "SECOND",
        prerequisites: ["INTE1029"]
    },

    // ============================================================
    // BSIT TRACK ELECTIVES (UNPLACED — ELIGIBLE FOR IT ELECTIVE 1–4)
    // ============================================================
    {
        code: "INTE1040",
        name: "Full-Stack Web Development",
        department: "ICT AND ENGINEERING",
        category: "ELECTIVE",
        units: 3,
        lectureHours: 2,
        laboratoryHours: 3,
        yearLevel: null,
        semester: null,
        track: "WEB_DEV",
        isTrackElective: true,
        prerequisites: ["INTE1011"]
    },
    {
        code: "INTE1041",
        name: "Modern Frontend Frameworks",
        department: "ICT AND ENGINEERING",
        category: "ELECTIVE",
        units: 3,
        lectureHours: 2,
        laboratoryHours: 3,
        yearLevel: null,
        semester: null,
        track: "WEB_DEV",
        isTrackElective: true,
        prerequisites: ["INTE1040"]
    },
    {
        code: "INTE1042",
        name: "Enterprise API Development",
        department: "ICT AND ENGINEERING",
        category: "ELECTIVE",
        units: 3,
        lectureHours: 2,
        laboratoryHours: 3,
        yearLevel: null,
        semester: null,
        track: "WEB_DEV",
        isTrackElective: true,
        prerequisites: ["INTE1040"]
    },
    {
        code: "INTE1043",
        name: "Ethical Hacking and Penetration Testing",
        department: "ICT AND ENGINEERING",
        category: "ELECTIVE",
        units: 3,
        lectureHours: 2,
        laboratoryHours: 3,
        yearLevel: null,
        semester: null,
        track: "NET_SEC",
        isTrackElective: true,
        prerequisites: ["INTE1016"]
    },
    {
        code: "INTE1044",
        name: "Network Defense and Countermeasures",
        department: "ICT AND ENGINEERING",
        category: "ELECTIVE",
        units: 3,
        lectureHours: 2,
        laboratoryHours: 3,
        yearLevel: null,
        semester: null,
        track: "NET_SEC",
        isTrackElective: true,
        prerequisites: ["INTE1043"]
    },
    {
        code: "INTE1047",
        name: "Digital Forensics",
        department: "ICT AND ENGINEERING",
        category: "ELECTIVE",
        units: 3,
        lectureHours: 2,
        laboratoryHours: 3,
        yearLevel: null,
        semester: null,
        track: "NET_SEC",
        isTrackElective: true,
        prerequisites: ["INTE1043"]
    }
];

async function resolveBsitCurriculum(db) {
    const byDisplayId = await db.curriculum.findUnique({
        where: { displayId: "CUR-0001" },
        include: { program: { select: { code: true } } }
    });

    if (byDisplayId && byDisplayId.program?.code === "BSIT") {
        return byDisplayId;
    }

    const activeBsit = await db.curriculum.findFirst({
        where: {
            program: { code: "BSIT" },
            OR: [
                { academicPeriodId: null },
                { academicPeriod: { status: "ACTIVE" } }
            ]
        },
        include: { program: { select: { code: true } } },
        orderBy: { id: "asc" }
    });

    return activeBsit;
}

async function seedBsitCurriculum(db) {
    // Ensure programs, active academic periods, and BSIT curriculum exist first.
    await seedCurricula(db);

    const bsitCurriculum = await resolveBsitCurriculum(db);
    if (!bsitCurriculum) {
        throw new Error("Active BSIT curriculum was not found.");
    }

    const existingCourses = await db.course.findMany({
        select: {
            id: true,
            code: true,
            curriculumCourses: {
                where: { curriculumId: bsitCurriculum.id },
                select: { id: true }
            }
        }
    });

    const courseIdByCode = new Map();
    const alreadyInBsitCourseIds = new Set();

    for (const c of existingCourses) {
        const code = c.code.trim().toUpperCase();
        courseIdByCode.set(code, c.id);
        if (c.curriculumCourses.length > 0) {
            alreadyInBsitCourseIds.add(c.id);
        }
    }

    let createdCoursesCount = 0;
    let skippedCoursesCount = 0;
    let addedAssignmentsCount = 0;
    let electiveRequirementsCount = 0;

    const newlyCreatedWithPrereqs = [];

    // 1. Create missing courses and attach missing BSIT curriculum assignments.
    for (const item of BSIT_COURSES) {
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
        } else {
            skippedCoursesCount += 1;
        }

        if (!alreadyInBsitCourseIds.has(courseId)) {
            await db.curriculumCourse.create({
                data: {
                    curriculumId: bsitCurriculum.id,
                    courseId,
                    yearLevel: item.yearLevel ?? null,
                    semester: item.semester ?? null,
                    track: item.track ?? null,
                    isTrackElective: Boolean(item.isTrackElective),
                    isElectiveSlot: Boolean(item.isElectiveSlot)
                }
            });
            alreadyInBsitCourseIds.add(courseId);
            addedAssignmentsCount += 1;
        }

        if (item.isElectiveSlot && item.yearLevel != null && item.semester) {
            await db.curriculumElectiveRequirement.upsert({
                where: {
                    curriculumId_code: {
                        curriculumId: bsitCurriculum.id,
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
                    curriculumId: bsitCurriculum.id,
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
            electiveRequirementsCount += 1;
        }

        if (isNew && Array.isArray(item.prerequisites) && item.prerequisites.length > 0) {
            newlyCreatedWithPrereqs.push({
                courseId,
                prerequisites: item.prerequisites
            });
        }
    }

    // 2. Connect prerequisites for newly created courses.
    for (const entry of newlyCreatedWithPrereqs) {
        const prereqIds = entry.prerequisites
            .map((prereqCode) => courseIdByCode.get(prereqCode.trim().toUpperCase()))
            .filter(Boolean);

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

    // 3. Link BSIT track electives as eligible options for BSIT elective slots.
    const [requirements, trackElectives] = await Promise.all([
        db.curriculumElectiveRequirement.findMany({
            where: { curriculumId: bsitCurriculum.id },
            select: { id: true, track: true }
        }),
        db.curriculumCourse.findMany({
            where: {
                curriculumId: bsitCurriculum.id,
                isTrackElective: true
            },
            select: {
                courseId: true,
                track: true
            }
        })
    ]);

    if (requirements.length > 0 && trackElectives.length > 0) {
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
        curriculumDisplayId: bsitCurriculum.displayId,
        curriculumVersion: bsitCurriculum.versionName,
        createdCoursesCount,
        skippedCoursesCount,
        addedAssignmentsCount,
        electiveRequirementsCount,
        totalCatalogCourses: BSIT_COURSES.length
    };
}

async function main() {
    const result = await prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(724893513)`;
        return seedBsitCurriculum(tx);
    }, { maxWait: 15000, timeout: 120000 });

    console.log(
        `BSIT curriculum (${result.curriculumDisplayId} / ${result.curriculumVersion}) seed complete: ${result.createdCoursesCount} course(s) created, ${result.skippedCoursesCount} existing, ${result.addedAssignmentsCount} assignment(s) added, ${result.electiveRequirementsCount} elective slot(s) synced (catalog total: ${result.totalCatalogCourses}).`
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

module.exports = { seedBsitCurriculum, BSIT_COURSES };
