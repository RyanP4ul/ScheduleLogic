const prisma = require("../config/prisma");
const { Prisma } = require("@prisma/client");


// ============================================================
// VALID DEPARTMENTS
// ============================================================

const normalizeCourseName = (value) =>
    typeof value === "string"
        ? value.trim().replace(/\s+/g, " ")
        : "";

const VALID_DEPARTMENTS = [
    "ICT AND ENGINEERING",
    "BUSINESS MANAGEMENT",
    "GENERAL EDUCATION",
    "CRIMINOLOGY",
    "TMHM"
];


// ============================================================
// COURSE INCLUDE
// ============================================================

const courseInclude = {

    curriculumCourses: {

        include: {

            curriculum: {

                select: {

                    id: true,
                    displayId: true,
                    versionName: true,
                    schoolYear: true,

                    program: {

                        select: {

                            id: true,
                            name: true,
                            code: true,
                            status: true

                        }

                    }

                }

            }

        }

    },

    prerequisites: {

        select: {

            id: true,
            code: true,
            name: true

        }

    },

    prerequisiteFor: {

        select: {

            id: true,
            code: true,
            name: true

        }

    }

};


// ============================================================
// GET ALL COURSES
// ============================================================

const getCourses = async (req, res) => {

    try {

        const where =
            req.user?.role === "PROGRAM_HEAD"
                ? {
                    curriculumCourses: {
                        some: {
                            curriculum: {
                                programId:
                                    req.user.programId
                            }
                        }
                    }
                }
                : {};


        const courses =
            await prisma.course.findMany({

                where,

                include:
                    courseInclude,

                orderBy: {

                    code: "asc"

                }

            });


        res.status(200).json(courses);

    } catch (error) {

        console.error(
            "Get courses error:",
            error
        );

        res.status(500).json({

            message:
                "Failed to get courses"

        });

    }

};


// ============================================================
// GET COURSE BY ID
// ============================================================

const getCourseById = async (req, res) => {

    try {

        const id =
            Number(req.params.id);


        if (Number.isNaN(id)) {

            return res.status(400).json({

                message:
                    "Invalid course ID"

            });

        }


        const where =
            req.user?.role === "PROGRAM_HEAD"
                ? {
                    id,

                    curriculumCourses: {
                        some: {
                            curriculum: {
                                programId:
                                    req.user.programId
                            }
                        }
                    }
                }
                : {
                    id
                };


        const course =
            await prisma.course.findFirst({

                where,

                include: {

                    ...courseInclude,

                    schedules: true

                }

            });


        if (!course) {

            return res.status(404).json({

                message:
                    "Course not found"

            });

        }


        res.status(200).json(course);

    } catch (error) {

        console.error(
            "Get course error:",
            error
        );

        res.status(500).json({

            message:
                "Failed to get course"

        });

    }

};


// ============================================================
// CREATE COURSE
// ADMIN ONLY
// ============================================================

const createCourse = async (req, res) => {

    try {

        const {

            code,
            name,
            department,
            curriculumAssignments,
            category,
            lectureHours,
            laboratoryHours,
            units,
            prerequisiteIds = []

        } = req.body;


        // ====================================================
        // REQUIRED DEPARTMENT
        // ====================================================

        if (!department) {

            return res.status(400).json({

                message:
                    "Department is required"

            });

        }


        // ====================================================
        // VALID DEPARTMENT
        // ====================================================

        if (
            !VALID_DEPARTMENTS.includes(
                department
            )
        ) {

            return res.status(400).json({

                message:
                    "Invalid department"

            });

        }


        // ====================================================
        // COURSE CODE
        // ====================================================

        const normalizedCode =
            code.trim().toUpperCase();

        const normalizedName =
            normalizeCourseName(name);


        // ====================================================
        // CHECK DUPLICATE COURSE CODE
        // ====================================================

        const existingCourse =
            await prisma.course.findUnique({

                where: {

                    code:
                        normalizedCode

                }

            });


        if (existingCourse) {

            return res.status(409).json({

                message:
                    existingCourse.status === "ARCHIVED"
                        ? "Course code is already registered (currently archived)"
                        : "Course code is already registered"

            });

        }


        // ====================================================
        // CHECK CURRICULUM ASSIGNMENTS
        // ====================================================

        const curriculumIds =
            curriculumAssignments.map(
                assignment => assignment.curriculumId
            );


        const duplicateNameInCurriculum =
            await prisma.curriculumCourse.findFirst({

                where: {

                    curriculumId: {
                        in: curriculumIds
                    },

                    course: {
                        name: {
                            equals: normalizedName,
                            mode: "insensitive"
                        }
                    }

                },

                include: {

                    course: {
                        select: {
                            code: true,
                            name: true
                        }
                    },

                    curriculum: {
                        select: {
                            displayId: true,
                            versionName: true
                        }
                    }

                }

            });


        if (duplicateNameInCurriculum) {

            return res.status(409).json({

                message:
                    `A subject named "${normalizedName}" is already registered in curriculum ${duplicateNameInCurriculum.curriculum?.displayId || ""} (${duplicateNameInCurriculum.course?.code || ""}).`

            });

        }


        const existingCurriculums =
            await prisma.curriculum.findMany({

                where: {

                    id: {
                        in: curriculumIds
                    }

                },

                select: {

                    id: true

                }

            });


        if (
            existingCurriculums.length !==
            curriculumIds.length
        ) {

            return res.status(404).json({

                message:
                    "One or more curriculums were not found"

            });

        }


        // ====================================================
        // CHECK PREREQUISITES
        // ====================================================

        if (

            new Set(prerequisiteIds).size !==
            prerequisiteIds.length

        ) {

            return res.status(400).json({

                message:
                    "Duplicate prerequisites are not allowed"

            });

        }


        const prerequisites =
            prerequisiteIds.length > 0

                ? await prisma.course.findMany({

                    where: {

                        id: {

                            in:
                                prerequisiteIds

                        }

                    },

                    select: {

                        id: true

                    }

                })

                : [];


        if (

            prerequisites.length !==
            prerequisiteIds.length

        ) {

            return res.status(400).json({

                message:
                    "One or more prerequisites were not found"

            });

        }


        // ====================================================
        // CREATE COURSE
        // ====================================================

        const course =
            await prisma.$transaction(
                async (tx) => {

                    const createdCourse =
                        await tx.course.create({

                            data: {

                                code:
                                    normalizedCode,

                                name:
                                    normalizedName,

                                department,

                                category:
                                    category ||
                                    "MAJOR",

                                lectureHours:
                                    lectureHours ??
                                    0,

                                laboratoryHours:
                                    laboratoryHours ??
                                    0,

                                units,

                                prerequisites:
                                    prerequisiteIds.length > 0
                                        ? {

                                            connect:
                                                prerequisiteIds.map(
                                                    (prerequisiteId) => ({

                                                        id:
                                                            prerequisiteId

                                                    })
                                                )

                                        }
                                        : undefined,

                                curriculumCourses: {

                                    create: curriculumAssignments.map(
                                        assignment => {
                                            const normalizedTrack = assignment.track
                                                ? assignment.track.trim().toUpperCase()
                                                : null;

                                            return {
                                                curriculumId:
                                                    assignment.curriculumId,

                                                yearLevel:
                                                    assignment.yearLevel ?? null,

                                                semester:
                                                    assignment.semester ?? null,

                                                track:
                                                    normalizedTrack,

                                                isTrackElective:
                                                    Boolean(assignment.isTrackElective ?? normalizedTrack),

                                                isElectiveSlot:
                                                    Boolean(
                                                        assignment.isElectiveSlot ??
                                                        (category === "ELECTIVE" && !normalizedTrack && assignment.yearLevel != null && assignment.semester != null)
                                                    )
                                            };
                                        }
                                    )

                                }

                            }

                        });


                    return createdCourse;

                }

            );


        // ====================================================
        // GET COMPLETE CREATED COURSE
        // ====================================================

        const completeCourse =
            await prisma.course.findUnique({

                where: {

                    id:
                        course.id

                },

                include:
                    courseInclude

            });


        res.status(201).json(
            completeCourse
        );

    } catch (error) {

        console.error(error);


        if (

            error instanceof
            Prisma.PrismaClientKnownRequestError &&

            error.code === "P2002"

        ) {

            return res.status(409).json({

                message:
                    "Course code is already registered"

            });

        }


        res.status(500).json({

            message:
                "Failed to create course"

        });

    }

};


// ============================================================
// BULK IMPORT HELPERS
// ============================================================

const DEPARTMENT_ALIASES = {
    "TOURISM AND HOSPITALITY MANAGEMENT": "TMHM",
    "BUSINESS AND MANAGEMENT": "BUSINESS MANAGEMENT"
};

const CATEGORY_ALIASES = {
    "GENERAL EDUCATION": "GE"
};

const normalizeDepartmentValue = (value) => {
    const normalized = String(value || "").trim().toUpperCase();
    return DEPARTMENT_ALIASES[normalized] || normalized;
};

const normalizeCategoryValue = (value) => {
    const normalized = String(value || "MAJOR").trim().toUpperCase();
    return CATEGORY_ALIASES[normalized] || normalized;
};

const VALID_CATEGORIES = [
    "MAJOR",
    "GE",
    "ELECTIVE",
    "OTHER"
];

const VALID_SEMESTERS = [
    "FIRST",
    "SECOND",
    "SUMMER"
];

const formatAssignmentSummary = (assignment) => {
    const parts = [];

    if (assignment.yearLevel != null) {
        parts.push(`Year ${assignment.yearLevel}`);
    }

    if (assignment.semester) {
        parts.push(assignment.semester);
    }

    if (assignment.track) {
        parts.push(`Track: ${assignment.track}`);
    }

    if (assignment.yearLevel == null && !assignment.semester) {
        return parts.length > 0 ? `Unplaced, ${parts.join(", ")}` : "Unplaced";
    }

    return parts.length > 0 ? parts.join(", ") : "Unplaced";
};

const formatCurriculumLabel = (curriculum) => {
    if (!curriculum) {
        return "";
    }

    const displayId = (curriculum.displayId || "").trim();
    const programCode = (curriculum.program?.code || "").trim().toUpperCase();
    const versionName = (curriculum.versionName || "").trim();

    if (!programCode || !versionName) {
        return displayId || versionName || programCode;
    }

    const composite = versionName.toUpperCase().startsWith(`${programCode}-`)
        ? versionName
        : `${programCode}-${versionName}`;

    return displayId ? `${displayId} (${composite})` : composite;
};

const parseCurriculumAssignmentToken = (rawAssignment, category) => {
    const parts = rawAssignment.split(":").map(value => value.trim());

    if (parts.length !== 3 && parts.length !== 4) {
        return {
            error: `Invalid curriculum assignment format: ${rawAssignment}`
        };
    }

    const rawRef = parts[0];
    const ref = rawRef.toUpperCase();

    if (!ref) {
        return {
            error: `Missing curriculum identifier in assignment: ${rawAssignment}`
        };
    }

    // Track elective without fixed year/semester placement:
    // <CURRICULUM_REF>:ELECTIVE:<TRACK>
    if (parts.length === 3 && parts[1].toUpperCase() === "ELECTIVE") {
        const track = parts[2].toUpperCase();

        if (!track) {
            return {
                error: `Missing elective track in assignment: ${rawAssignment}`
            };
        }

        return {
            assignment: {
                rawAssignment,
                rawRef,
                ref,
                yearLevel: null,
                semester: null,
                track,
                isTrackElective: true,
                isElectiveSlot: false
            }
        };
    }

    const yearLevel = Number(parts[1]);
    const semester = parts[2].toUpperCase();

    if (!Number.isInteger(yearLevel) || yearLevel < 1 || yearLevel > 4) {
        return {
            error: `Invalid year level in assignment: ${rawAssignment}`
        };
    }

    if (!VALID_SEMESTERS.includes(semester)) {
        return {
            error: `Invalid semester in assignment: ${rawAssignment}`
        };
    }

    // Placed track elective:
    // <CURRICULUM_REF>:<YEAR>:<SEMESTER>:<TRACK>
    if (parts.length === 4) {
        const track = parts[3].toUpperCase();

        if (!track) {
            return {
                error: `Missing elective track in assignment: ${rawAssignment}`
            };
        }

        return {
            assignment: {
                rawAssignment,
                rawRef,
                ref,
                yearLevel,
                semester,
                track,
                isTrackElective: true,
                isElectiveSlot: false
            }
        };
    }

    // Standard placed assignment:
    // <CURRICULUM_REF>:<YEAR>:<SEMESTER>
    return {
        assignment: {
            rawAssignment,
            rawRef,
            ref,
            yearLevel,
            semester,
            track: null,
            isTrackElective: false,
            isElectiveSlot: category === "ELECTIVE"
        }
    };
};

const PROGRAM_DEFAULTS = {
    BSCPE: {
        name: "BS in Computer Engineering",
        department: "ICT and Engineering"
    },
    BSCS: {
        name: "BS in Computer Science",
        department: "ICT and Engineering"
    },
    BSIT: {
        name: "Bachelor of Science in Information Technology",
        department: "ICT and Engineering"
    },
    BMMA: {
        name: "Bachelor of Multimedia Arts",
        department: "ICT and Engineering"
    },
    BSTM: {
        name: "Bachelor of Science in Tourism Management",
        department: "TMHM"
    },
    BSHM: {
        name: "Bachelor of Science in Hospitality Management",
        department: "TMHM"
    },
    BSBA: {
        name: "Bachelor of Science in Business Administration",
        department: "Business Management"
    },
    BSPSYCH: {
        name: "Bachelor of Science in Psychology",
        department: "General Education"
    },
    BSCRIM: {
        name: "Bachelor of Science in Criminology",
        department: "Criminology"
    }
};

const COURSE_TO_PROGRAM_DEPARTMENT = {
    "ICT AND ENGINEERING": "ICT and Engineering",
    "BUSINESS MANAGEMENT": "Business Management",
    "GENERAL EDUCATION": "General Education",
    CRIMINOLOGY: "Criminology",
    TMHM: "TMHM"
};

const parseProgramVersionCurriculumRef = (rawRef) => {
    const ref = String(rawRef || "").trim().toUpperCase();

    if (/^CUR-\d+$/.test(ref)) {
        return null;
    }

    const dashIndex = ref.indexOf("-");
    if (dashIndex <= 0 || dashIndex >= ref.length - 1) {
        return null;
    }

    const programCode = ref.slice(0, dashIndex).trim();
    const versionName = ref.slice(dashIndex + 1).trim();

    if (!programCode || !versionName) {
        return null;
    }

    return {
        key: `${programCode}-${versionName}`,
        programCode,
        versionName
    };
};

const matchesCompositeCurriculumRef = (curriculum, normalizedRef) => {
    const programCode = (curriculum.program?.code || "").trim().toUpperCase();
    const versionName = (curriculum.versionName || "").trim().toUpperCase();

    if (!programCode || !versionName) {
        return false;
    }

    if (`${programCode}-${versionName}` === normalizedRef) {
        return true;
    }

    if (
        versionName === normalizedRef &&
        versionName.startsWith(`${programCode}-`)
    ) {
        return true;
    }

    return false;
};

const resolveCurriculumReference = (ref, allCurriculums, activeCurriculums) => {
    const normalizedRef = ref.trim().toUpperCase();

    // 1. Exact displayId match (e.g. CUR-0008)
    const displayIdMatches = allCurriculums.filter(
        (curriculum) =>
            curriculum.displayId.trim().toUpperCase() === normalizedRef
    );

    if (displayIdMatches.length === 1) {
        return { status: "matched", curriculum: displayIdMatches[0] };
    }

    if (displayIdMatches.length > 1) {
        return { status: "ambiguous", matches: displayIdMatches };
    }

    // 2. Program code + versionName match (e.g. BSCPE-22-01)
    const compositeMatches = activeCurriculums.filter((curriculum) =>
        matchesCompositeCurriculumRef(curriculum, normalizedRef)
    );

    if (compositeMatches.length === 1) {
        return { status: "matched", curriculum: compositeMatches[0] };
    }

    if (compositeMatches.length > 1) {
        return { status: "ambiguous", matches: compositeMatches };
    }

    return { status: "missing", matches: [] };
};

const describeMissingCurriculumReference = (rawRef, allCurriculums, existingProgramMap) => {
    const normalizedRef = String(rawRef || "").trim().toUpperCase();

    if (/^CUR-\d+$/.test(normalizedRef)) {
        return {
            issueType: "MISSING_CURRICULUM",
            reason: `Curriculum "${rawRef}" was not found.`
        };
    }

    const parsedRef = parseProgramVersionCurriculumRef(rawRef);

    if (!parsedRef) {
        return {
            issueType: "MISSING_CURRICULUM",
            reason: `Curriculum "${rawRef}" was not found.`
        };
    }

    const program = existingProgramMap.get(parsedRef.programCode);

    if (!program) {
        return {
            issueType: "MISSING_PROGRAM",
            reason: `Program "${parsedRef.programCode}" was not found for curriculum reference "${rawRef}".`
        };
    }

    if (program.status && program.status !== "ACTIVE") {
        return {
            issueType: "MISSING_PROGRAM",
            reason: `Program "${parsedRef.programCode}" is archived for curriculum reference "${rawRef}".`
        };
    }

    const archivedMatch = allCurriculums.find((curriculum) =>
        matchesCompositeCurriculumRef(curriculum, normalizedRef)
    );

    if (archivedMatch) {
        return {
            issueType: "MISSING_CURRICULUM",
            reason: `Curriculum "${rawRef}" (${archivedMatch.displayId}) for program "${parsedRef.programCode}" is archived and not active.`
        };
    }

    return {
        issueType: "MISSING_CURRICULUM",
        reason: `Curriculum "${rawRef}" (version "${parsedRef.versionName}") was not found for program "${parsedRef.programCode}".`
    };
};

const buildCurriculumReferenceIndex = (curriculum) => {
    const refCourses = curriculum.curriculumCourses || [];
    const refElectiveRequirements = curriculum.electiveRequirements || [];

    const approvedCoursesByCode = new Map();
    const approvedElectiveReqByCode = new Map();
    const approvedElectiveTracksByCode = new Map();
    const allApprovedTracks = new Set();

    const addApprovedTrack = (courseCode, trackValue) => {
        const normalizedCode = String(courseCode || "").trim().toUpperCase();
        const normalizedTrack = trackValue ? String(trackValue).trim().toUpperCase() : "";

        if (!normalizedCode || !normalizedTrack) {
            return;
        }

        if (!approvedElectiveTracksByCode.has(normalizedCode)) {
            approvedElectiveTracksByCode.set(normalizedCode, new Set());
        }

        approvedElectiveTracksByCode.get(normalizedCode).add(normalizedTrack);
        allApprovedTracks.add(normalizedTrack);
    };

    for (const cc of refCourses) {
        const courseCode = String(cc.course?.code || "").trim().toUpperCase();
        if (!courseCode) {
            continue;
        }

        approvedCoursesByCode.set(courseCode, cc);

        if (cc.isTrackElective && cc.track) {
            addApprovedTrack(courseCode, cc.track);
        }
    }

    for (const req of refElectiveRequirements) {
        const reqCode = String(req.code || "").trim().toUpperCase();
        if (reqCode) {
            approvedElectiveReqByCode.set(reqCode, req);
        }

        const slotCode = String(req.slotCourse?.code || "").trim().toUpperCase();
        if (slotCode) {
            approvedElectiveReqByCode.set(slotCode, req);
        }

        if (req.track) {
            allApprovedTracks.add(String(req.track).trim().toUpperCase());
        }

        for (const option of req.eligibleCourses || []) {
            const optionCode = option.course?.code;
            const optionTrack = option.track || req.track;
            if (optionCode && optionTrack) {
                addApprovedTrack(optionCode, optionTrack);
            }
        }
    }

    const hasRegularReference = refCourses.length > 0;
    const hasElectiveSlotReference =
        refElectiveRequirements.length > 0 ||
        refCourses.some((cc) => cc.isElectiveSlot);
    const hasTrackElectiveReference =
        approvedElectiveTracksByCode.size > 0 ||
        refElectiveRequirements.some(
            (req) => (req.eligibleCourses || []).length > 0
        );

    return {
        curriculum,
        label: formatCurriculumLabel(curriculum),
        approvedCoursesByCode,
        approvedElectiveReqByCode,
        approvedElectiveTracksByCode,
        allApprovedTracks,
        hasRegularReference,
        hasElectiveSlotReference,
        hasTrackElectiveReference,
        hasAnyReference:
            hasRegularReference ||
            hasElectiveSlotReference ||
            hasTrackElectiveReference
    };
};

const validateAssignmentAgainstApprovedReference = ({
    course,
    assignment,
    referenceIndex
}) => {
    const curriculumLabel = referenceIndex.label;
    const submittedPlacement = formatAssignmentSummary(assignment);
    const code = course.code;

    const isUnplacedTrackElective =
        assignment.isTrackElective &&
        assignment.yearLevel == null &&
        !assignment.semester;

    const approvedReq = referenceIndex.approvedElectiveReqByCode.get(code) || null;
    const approvedCourse = referenceIndex.approvedCoursesByCode.get(code) || null;
    const approvedTracksSet = referenceIndex.approvedElectiveTracksByCode.get(code) || null;

    // 1. Unplaced track elective (<CUR_REF>:ELECTIVE:<TRACK>)
    if (isUnplacedTrackElective) {
        if (!referenceIndex.hasAnyReference) {
            return {
                valid: false,
                issueType: "MISSING_REFERENCE",
                expectedPlacement: null,
                reason: `Approved curriculum reference for ${curriculumLabel} is missing; track elective assignment could not be verified.`
            };
        }

        if (!referenceIndex.hasTrackElectiveReference) {
            return {
                valid: false,
                issueType: "MISSING_REFERENCE",
                expectedPlacement: null,
                reason: `Approved elective track reference for ${curriculumLabel} is missing; track elective assignment could not be verified.`
            };
        }

        if (approvedTracksSet && approvedTracksSet.has(assignment.track)) {
            return { valid: true };
        }

        if (approvedTracksSet && approvedTracksSet.size > 0) {
            const approvedTracks = Array.from(approvedTracksSet).sort();
            const expectedPlacement = approvedTracks
                .map((track) => `Unplaced, Track: ${track}`)
                .join(" / ");

            return {
                valid: false,
                issueType: "TRACK_MISMATCH",
                expectedPlacement,
                reason: `Subject "${code}" is not approved for track "${assignment.track}" in ${curriculumLabel}.`
            };
        }

        if (approvedReq) {
            const expectedPlacement = formatAssignmentSummary({
                yearLevel: approvedReq.yearLevel,
                semester: approvedReq.semester,
                track: approvedReq.track ? approvedReq.track.trim().toUpperCase() : null
            });

            return {
                valid: false,
                issueType: "PLACEMENT_MISMATCH",
                expectedPlacement,
                reason: `Subject "${code}" is approved as a placed elective slot in ${curriculumLabel}, not as an unplaced track elective.`
            };
        }

        if (approvedCourse) {
            const expectedPlacement = formatAssignmentSummary({
                yearLevel: approvedCourse.yearLevel,
                semester: approvedCourse.semester,
                track: approvedCourse.track ? approvedCourse.track.trim().toUpperCase() : null
            });

            return {
                valid: false,
                issueType: "PLACEMENT_MISMATCH",
                expectedPlacement,
                reason: `Subject "${code}" is approved as a placed subject in ${curriculumLabel}, not as an unplaced track elective.`
            };
        }

        if (!referenceIndex.allApprovedTracks.has(assignment.track)) {
            return {
                valid: false,
                issueType: "NOT_APPROVED",
                expectedPlacement: null,
                reason: `Track "${assignment.track}" and subject "${code}" are not approved in ${curriculumLabel}.`
            };
        }

        return {
            valid: false,
            issueType: "NOT_APPROVED",
            expectedPlacement: null,
            reason: `Subject "${code}" is not an approved eligible elective for track "${assignment.track}" in ${curriculumLabel}.`
        };
    }

    // 2. Placed elective slot (category === "ELECTIVE" without track OR matches an approved elective requirement)
    const isPlacedElectiveSlot =
        assignment.isElectiveSlot ||
        Boolean(approvedReq) ||
        Boolean(approvedCourse?.isElectiveSlot);

    if (isPlacedElectiveSlot) {
        if (!referenceIndex.hasAnyReference) {
            return {
                valid: false,
                issueType: "MISSING_REFERENCE",
                expectedPlacement: null,
                reason: `Approved curriculum reference for ${curriculumLabel} is missing; elective slot assignment could not be verified.`
            };
        }

        if (!referenceIndex.hasElectiveSlotReference) {
            if (approvedCourse && !approvedCourse.isElectiveSlot) {
                const expectedPlacement = formatAssignmentSummary({
                    yearLevel: approvedCourse.yearLevel,
                    semester: approvedCourse.semester,
                    track: approvedCourse.track ? approvedCourse.track.trim().toUpperCase() : null
                });

                return {
                    valid: false,
                    issueType: "PLACEMENT_MISMATCH",
                    expectedPlacement,
                    reason: `Subject "${code}" is approved as a regular subject in ${curriculumLabel}, not as an elective slot.`
                };
            }

            return {
                valid: false,
                issueType: "MISSING_REFERENCE",
                expectedPlacement: null,
                reason: `Approved elective requirement reference for ${curriculumLabel} is missing; elective slot assignment could not be verified.`
            };
        }

        const slotRef = approvedReq || (approvedCourse?.isElectiveSlot ? approvedCourse : null);

        if (!slotRef) {
            if (approvedTracksSet && approvedTracksSet.size > 0) {
                const expectedPlacement = Array.from(approvedTracksSet)
                    .sort()
                    .map((track) => `Unplaced, Track: ${track}`)
                    .join(" / ");

                return {
                    valid: false,
                    issueType: "PLACEMENT_MISMATCH",
                    expectedPlacement,
                    reason: `Subject "${code}" is approved as an unplaced track elective in ${curriculumLabel}, not as a placed elective slot.`
                };
            }

            if (approvedCourse) {
                const expectedPlacement = formatAssignmentSummary({
                    yearLevel: approvedCourse.yearLevel,
                    semester: approvedCourse.semester,
                    track: approvedCourse.track ? approvedCourse.track.trim().toUpperCase() : null
                });

                return {
                    valid: false,
                    issueType: "PLACEMENT_MISMATCH",
                    expectedPlacement,
                    reason: `Subject "${code}" is approved as a regular subject in ${curriculumLabel}, not as an elective slot.`
                };
            }

            return {
                valid: false,
                issueType: "NOT_APPROVED",
                expectedPlacement: null,
                reason: `Elective slot "${code}" is not approved in ${curriculumLabel}.`
            };
        }

        const expectedYear = slotRef.yearLevel ?? null;
        const expectedSemester = slotRef.semester ?? null;
        const expectedTrack = slotRef.track ? slotRef.track.trim().toUpperCase() : null;

        const submittedYear = assignment.yearLevel ?? null;
        const submittedSemester = assignment.semester ?? null;
        const submittedTrack = assignment.track ? assignment.track.trim().toUpperCase() : null;

        if (
            expectedYear !== submittedYear ||
            expectedSemester !== submittedSemester ||
            expectedTrack !== submittedTrack
        ) {
            const expectedPlacement = formatAssignmentSummary({
                yearLevel: expectedYear,
                semester: expectedSemester,
                track: expectedTrack
            });

            return {
                valid: false,
                issueType: "PLACEMENT_MISMATCH",
                expectedPlacement,
                reason: `Elective slot "${code}" in ${curriculumLabel} does not match the approved elective requirement (${submittedPlacement} submitted).`
            };
        }

        return {
            valid: true,
            isElectiveSlot: true
        };
    }

    // 3. Regular placed subject or placed track elective (<CUR_REF>:<YEAR>:<SEMESTER>[:<TRACK>])
    if (!referenceIndex.hasAnyReference) {
        return {
            valid: false,
            issueType: "MISSING_REFERENCE",
            expectedPlacement: null,
            reason: `Approved curriculum reference for ${curriculumLabel} is missing; assignment could not be verified.`
        };
    }

    if (!approvedCourse) {
        if (approvedTracksSet && approvedTracksSet.size > 0) {
            const expectedPlacement = Array.from(approvedTracksSet)
                .sort()
                .map((track) => `Unplaced, Track: ${track}`)
                .join(" / ");

            return {
                valid: false,
                issueType: "PLACEMENT_MISMATCH",
                expectedPlacement,
                reason: `Subject "${code}" is approved as an unplaced track elective in ${curriculumLabel}, not at ${submittedPlacement}.`
            };
        }

        return {
            valid: false,
            issueType: "NOT_APPROVED",
            expectedPlacement: null,
            reason: `Subject "${code}" is not approved in ${curriculumLabel}.`
        };
    }

    const expectedYear = approvedCourse.yearLevel ?? null;
    const expectedSemester = approvedCourse.semester ?? null;
    const expectedTrack = approvedCourse.track
        ? approvedCourse.track.trim().toUpperCase()
        : null;

    const submittedYear = assignment.yearLevel ?? null;
    const submittedSemester = assignment.semester ?? null;
    const submittedTrack = assignment.track
        ? assignment.track.trim().toUpperCase()
        : null;

    if (
        expectedYear !== submittedYear ||
        expectedSemester !== submittedSemester ||
        expectedTrack !== submittedTrack
    ) {
        const expectedPlacement = formatAssignmentSummary({
            yearLevel: expectedYear,
            semester: expectedSemester,
            track: expectedTrack
        });

        return {
            valid: false,
            issueType: "PLACEMENT_MISMATCH",
            expectedPlacement,
            reason: `Subject "${code}" is approved for a different placement in ${curriculumLabel} (${submittedPlacement} submitted).`
        };
    }

    return { valid: true };
};

// ============================================================
// SHARED BULK IMPORT VALIDATOR (READ-ONLY — ZERO DB WRITES)
// ============================================================

const validateBulkImportCourses = async (courses, options = {}) => {
    const autoCreateMissing = Boolean(options.autoCreateMissing);

    const autoCreateRowsSet = Array.isArray(options.autoCreateRows)
        ? new Set(
            options.autoCreateRows
                .map((value) => Number(value))
                .filter((value) => Number.isInteger(value))
        )
        : null;

    const rawItems =
        options.autoCreateItems && typeof options.autoCreateItems === "object"
            ? options.autoCreateItems
            : null;

    const toUpperSetOrNull = (arr) =>
        Array.isArray(arr)
            ? new Set(arr.map((value) => String(value || "").trim().toUpperCase()).filter(Boolean))
            : null;

    const allowedProgramsSet = toUpperSetOrNull(rawItems?.programs);
    const allowedCurriculumsSet = toUpperSetOrNull(rawItems?.curriculums);
    const allowedUnreferencedSet = toUpperSetOrNull(rawItems?.unreferencedCurriculums);
    const allowedPrerequisitesSet = toUpperSetOrNull(rawItems?.prerequisites);

    const isRowAutoCreateAllowed = (row) => {
        if (!autoCreateMissing) return false;
        if (autoCreateRowsSet !== null) {
            return autoCreateRowsSet.has(row);
        }
        return true;
    };

    const isProgramAutoCreateAllowed = (programCode) =>
        allowedProgramsSet === null || allowedProgramsSet.has(programCode.toUpperCase());

    const isCurriculumAutoCreateAllowed = (curriculumKey) =>
        allowedCurriculumsSet === null || allowedCurriculumsSet.has(curriculumKey.toUpperCase());

    const isUnreferencedAutoCreateAllowed = (label) =>
        allowedUnreferencedSet === null || allowedUnreferencedSet.has(label.trim().toUpperCase());

    const isPrerequisiteAutoCreateAllowed = (prereqCode) =>
        allowedPrerequisitesSet === null || allowedPrerequisitesSet.has(prereqCode.toUpperCase());

    const rowIssuesMap = new Map();

    const addRowIssue = (row, code, reason, meta = {}) => {
        if (!rowIssuesMap.has(row)) {
            rowIssuesMap.set(row, {
                row,
                code: code || null,
                issues: [],
                details: []
            });
        }

        const entry = rowIssuesMap.get(row);

        const curriculumRef = meta.curriculumRef || null;
        const resolvedCurriculum = meta.resolvedCurriculum || null;
        const submittedPlacement = meta.submittedPlacement || null;
        const expectedPlacement = meta.expectedPlacement || null;
        const issueType = meta.issueType || "VALIDATION_ERROR";

        const prefixParts = [];
        if (curriculumRef) {
            prefixParts.push(curriculumRef);
        }
        if (submittedPlacement) {
            prefixParts.push(`[${submittedPlacement}]`);
        }

        const expectedSuffix = expectedPlacement
            ? ` Expected: ${expectedPlacement}.`
            : "";

        const formattedIssue = prefixParts.length > 0
            ? `${prefixParts.join(" ")}: ${reason}${expectedSuffix}`
            : `${reason}${expectedSuffix}`;

        entry.issues.push(formattedIssue);
        entry.details.push({
            row,
            code: code || null,
            curriculumRef,
            resolvedCurriculum,
            submittedPlacement,
            expectedPlacement,
            reason,
            issueType
        });
    };

    const normalizedCourses = courses.map((course, index) => {
        const parsedCsvRow = Number(course.csvRow ?? course.row);
        const row =
            Number.isInteger(parsedCsvRow) && parsedCsvRow >= 2
                ? parsedCsvRow
                : index + 2;

        const code = String(course.code || "").trim().toUpperCase();
        const name = String(course.name || "").trim();
        const department = normalizeDepartmentValue(course.department);
        const category = normalizeCategoryValue(course.category);

        const parseInteger = (value) => {
            if (value === undefined || value === null || String(value).trim() === "") {
                return NaN;
            }

            const parsed = Number(value);

            return Number.isInteger(parsed) ? parsed : NaN;
        };

        const units = parseInteger(course.units);
        const lectureHours = parseInteger(course.lectureHours);
        const laboratoryHours = parseInteger(course.laboratoryHours);

        if (!code) addRowIssue(row, code, "Course code is required.");
        if (!name) addRowIssue(row, code, "Course name is required.");

        if (!VALID_DEPARTMENTS.includes(department)) {
            addRowIssue(row, code, `Invalid department "${department || ""}".`);
        }

        if (!VALID_CATEGORIES.includes(category)) {
            addRowIssue(row, code, `Invalid category "${category || ""}".`);
        }

        if (!Number.isInteger(units) || units <= 0) {
            addRowIssue(row, code, "Units must be a positive integer.");
        }

        if (!Number.isInteger(lectureHours) || lectureHours < 0) {
            addRowIssue(row, code, "Lecture hours must be a non-negative integer.");
        }

        if (!Number.isInteger(laboratoryHours) || laboratoryHours < 0) {
            addRowIssue(row, code, "Laboratory hours must be a non-negative integer.");
        }

        // ------------------------------------------------
        // CURRICULUM ASSIGNMENTS
        // Formats:
        //   CUR-0008:1:FIRST
        //   BSCPE-22-01:1:FIRST
        //   BSCPE-22-01:ELECTIVE:ROBOTICS
        //   BSCPE-22-01:3:FIRST:ROBOTICS
        // ------------------------------------------------

        const rawAssignments = String(
            course.curriculumAssignments || ""
        ).trim();

        const assignments = rawAssignments
            ? rawAssignments.split(";").map(value => value.trim())
            : [];

        const parsedAssignments = [];

        if (assignments.length === 0 || assignments.some(value => !value)) {
            addRowIssue(row, code, "At least one valid curriculum assignment is required.");
        }

        assignments.forEach((assignment) => {
            if (!assignment) {
                return;
            }

            const parsed = parseCurriculumAssignmentToken(
                assignment,
                category
            );

            if (parsed.error) {
                const rawParts = assignment.split(":").map(value => value.trim());
                addRowIssue(row, code, parsed.error, {
                    curriculumRef: rawParts[0] || assignment,
                    submittedPlacement: rawParts.slice(1).join(":") || assignment,
                    issueType: "INVALID_FORMAT"
                });
                return;
            }

            parsedAssignments.push(parsed.assignment);
        });

        // ------------------------------------------------
        // PREREQUISITE COURSE CODES
        // ------------------------------------------------

        const prerequisiteCodes = String(
            course.prerequisiteCodes || ""
        )
            .split(";")
            .map(value => value.trim().toUpperCase())
            .filter(Boolean);

        if (new Set(prerequisiteCodes).size !== prerequisiteCodes.length) {
            addRowIssue(row, code, "Duplicate prerequisite codes are not allowed.");
        }

        if (prerequisiteCodes.includes(code)) {
            addRowIssue(row, code, "A course cannot be its own prerequisite.");
        }

        return {
            row,
            code,
            name,
            department,
            category,
            units,
            lectureHours,
            laboratoryHours,
            assignments: parsedAssignments,
            prerequisiteCodes
        };
    });

    // ----------------------------------------------------
    // DUPLICATE COURSE CODES WITHIN THE CSV
    // ----------------------------------------------------

    const csvCodeCounts = new Map();

    normalizedCourses.forEach((course) => {
        if (!course.code) return;

        csvCodeCounts.set(
            course.code,
            (csvCodeCounts.get(course.code) || 0) + 1
        );
    });

    normalizedCourses.forEach((course) => {
        if (course.code && csvCodeCounts.get(course.code) > 1) {
            addRowIssue(
                course.row,
                course.code,
                "Duplicate course code in the uploaded file.",
                { issueType: "DUPLICATE_COURSE" }
            );
        }
    });

    // ----------------------------------------------------
    // LOAD EXISTING COURSES, CURRICULA (WITH APPROVED REFS), PROGRAMS, AND ACTIVE PERIOD
    // ----------------------------------------------------

    const [existingCourses, allCurriculums, existingPrograms, activePeriod] = await Promise.all([
        prisma.course.findMany({
            select: {
                id: true,
                code: true,
                name: true,
                curriculumCourses: {
                    select: {
                        id: true,
                        curriculumId: true,
                        yearLevel: true,
                        semester: true,
                        track: true,
                        isTrackElective: true,
                        isElectiveSlot: true
                    }
                }
            }
        }),

        prisma.curriculum.findMany({
            select: {
                id: true,
                displayId: true,
                versionName: true,
                academicPeriodId: true,
                academicPeriod: {
                    select: {
                        status: true
                    }
                },
                program: {
                    select: {
                        id: true,
                        code: true,
                        name: true,
                        status: true
                    }
                },
                curriculumCourses: {
                    select: {
                        id: true,
                        courseId: true,
                        yearLevel: true,
                        semester: true,
                        track: true,
                        isTrackElective: true,
                        isElectiveSlot: true,
                        course: {
                            select: {
                                id: true,
                                code: true,
                                name: true,
                                category: true
                            }
                        }
                    }
                },
                electiveRequirements: {
                    select: {
                        id: true,
                        code: true,
                        name: true,
                        slotCourseId: true,
                        yearLevel: true,
                        semester: true,
                        track: true,
                        slotCourse: {
                            select: {
                                id: true,
                                code: true
                            }
                        },
                        eligibleCourses: {
                            select: {
                                id: true,
                                courseId: true,
                                track: true,
                                course: {
                                    select: {
                                        id: true,
                                        code: true
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }),

        prisma.program.findMany({
            select: {
                id: true,
                code: true,
                name: true,
                status: true
            }
        }),

        prisma.academicPeriod.findFirst({
            where: {
                status: "ACTIVE"
            },
            orderBy: {
                id: "asc"
            }
        })
    ]);

    const activeCurriculums = allCurriculums.filter(
        (curriculum) =>
            curriculum.academicPeriodId === null ||
            curriculum.academicPeriod?.status === "ACTIVE"
    );

    const existingCourseMap = new Map(
        existingCourses.map(course => [
            course.code.trim().toUpperCase(),
            course
        ])
    );

    const existingProgramMap = new Map(
        existingPrograms.map(program => [
            program.code.trim().toUpperCase(),
            program
        ])
    );

    const curriculumReferenceIndexMap = new Map(
        allCurriculums.map((curriculum) => [
            curriculum.id,
            buildCurriculumReferenceIndex(curriculum)
        ])
    );

    // ----------------------------------------------------
    // RESOLVE CURRICULUM REFERENCES & VALIDATE AGAINST APPROVED REFERENCES
    // ----------------------------------------------------

    const detectedMissingPrograms = new Set();
    const detectedMissingCurriculums = new Set();
    const detectedUnreferencedCurriculums = new Set();
    const curriculaToAutoCreate = new Map();

    normalizedCourses.forEach((course) => {
        const seenCurriculumKeys = new Set();
        const existingCourse = course.code
            ? existingCourseMap.get(course.code)
            : null;

        course.isExisting = Boolean(existingCourse);
        course.existingCourseId = existingCourse ? existingCourse.id : null;
        course.resolvedAssignments = [];
        course.needsAutoCreate = false;
        course.autoCreateApplied = false;

        const rowAllowsAutoCreate = isRowAutoCreateAllowed(course.row);

        const existingAssignmentByCurriculum = new Map(
            (existingCourse?.curriculumCourses || []).map((item) => [
                item.curriculumId,
                item
            ])
        );

        course.assignments.forEach((assignment) => {
            const submittedPlacement = formatAssignmentSummary(assignment);
            const resolution = resolveCurriculumReference(
                assignment.ref,
                allCurriculums,
                activeCurriculums
            );

            if (resolution.status === "missing") {
                const parsedRef = parseProgramVersionCurriculumRef(assignment.rawRef);
                const existingProgram = parsedRef
                    ? existingProgramMap.get(parsedRef.programCode)
                    : null;
                const isArchivedProgram = Boolean(
                    existingProgram &&
                    existingProgram.status &&
                    existingProgram.status !== "ACTIVE"
                );
                const archivedCurriculumMatch = parsedRef
                    ? allCurriculums.find((curriculum) =>
                        matchesCompositeCurriculumRef(
                            curriculum,
                            assignment.rawRef.trim().toUpperCase()
                        )
                    )
                    : null;

                const canAutoCreateCurriculum = Boolean(
                    parsedRef &&
                    !isArchivedProgram &&
                    !archivedCurriculumMatch
                );

                if (canAutoCreateCurriculum) {
                    course.needsAutoCreate = true;
                    detectedMissingCurriculums.add(parsedRef.key);

                    if (!existingProgram) {
                        detectedMissingPrograms.add(parsedRef.programCode);
                    }
                }

                const programPermitted = !canAutoCreateCurriculum
                    ? false
                    : existingProgram
                        ? true
                        : isProgramAutoCreateAllowed(parsedRef.programCode);

                const curriculumPermitted =
                    canAutoCreateCurriculum &&
                    programPermitted &&
                    isCurriculumAutoCreateAllowed(parsedRef.key);

                if (rowAllowsAutoCreate && curriculumPermitted) {
                    if (!activePeriod) {
                        addRowIssue(
                            course.row,
                            course.code,
                            `Cannot auto-create curriculum "${assignment.rawRef}" because no active academic period exists.`,
                            {
                                curriculumRef: assignment.rawRef,
                                submittedPlacement,
                                expectedPlacement: null,
                                issueType: "MISSING_ACADEMIC_PERIOD"
                            }
                        );
                        return;
                    }

                    const dedupeKey = `new:${parsedRef.key}`;
                    if (seenCurriculumKeys.has(dedupeKey)) {
                        addRowIssue(
                            course.row,
                            course.code,
                            `Duplicate curriculum assignment for ${parsedRef.key}.`,
                            {
                                curriculumRef: assignment.rawRef,
                                resolvedCurriculum: parsedRef.key,
                                submittedPlacement,
                                expectedPlacement: null,
                                issueType: "DUPLICATE_CURRICULUM"
                            }
                        );
                        return;
                    }

                    seenCurriculumKeys.add(dedupeKey);

                    if (!curriculaToAutoCreate.has(parsedRef.key)) {
                        curriculaToAutoCreate.set(parsedRef.key, {
                            ...parsedRef,
                            inferredDepartment:
                                course.department !== "GENERAL EDUCATION"
                                    ? course.department
                                    : null
                        });
                    } else if (
                        !curriculaToAutoCreate.get(parsedRef.key).inferredDepartment &&
                        course.department !== "GENERAL EDUCATION"
                    ) {
                        curriculaToAutoCreate.get(parsedRef.key).inferredDepartment =
                            course.department;
                    }

                    course.autoCreateApplied = true;

                    course.resolvedAssignments.push({
                        ...assignment,
                        curriculumId: null,
                        curriculumDisplayId: parsedRef.key,
                        autoCreateCurriculumKey: parsedRef.key,
                        alreadyExists: false
                    });
                    return;
                }

                const missingDetails = describeMissingCurriculumReference(
                    assignment.rawRef,
                    allCurriculums,
                    existingProgramMap
                );

                addRowIssue(
                    course.row,
                    course.code,
                    missingDetails.reason,
                    {
                        curriculumRef: assignment.rawRef,
                        submittedPlacement,
                        expectedPlacement: null,
                        issueType: missingDetails.issueType
                    }
                );
                return;
            }

            if (resolution.status === "ambiguous") {
                const matchedIds = resolution.matches
                    .map(item => item.displayId)
                    .join(", ");

                addRowIssue(
                    course.row,
                    course.code,
                    `Ambiguous curriculum reference "${assignment.rawRef}" (matches ${matchedIds}). Use a specific CUR-xxxx ID.`,
                    {
                        curriculumRef: assignment.rawRef,
                        submittedPlacement,
                        expectedPlacement: null,
                        issueType: "AMBIGUOUS_CURRICULUM"
                    }
                );
                return;
            }

            const resolvedCurriculum = resolution.curriculum;
            const resolvedLabel = formatCurriculumLabel(resolvedCurriculum);
            const dedupeKey = `id:${resolvedCurriculum.id}`;

            if (seenCurriculumKeys.has(dedupeKey)) {
                addRowIssue(
                    course.row,
                    course.code,
                    `Duplicate curriculum assignment for ${resolvedLabel}.`,
                    {
                        curriculumRef: assignment.rawRef,
                        resolvedCurriculum: resolvedLabel,
                        submittedPlacement,
                        expectedPlacement: null,
                        issueType: "DUPLICATE_CURRICULUM"
                    }
                );
                return;
            }

            seenCurriculumKeys.add(dedupeKey);

            // Validate full assignment against approved curriculum reference
            const referenceIndex = curriculumReferenceIndexMap.get(resolvedCurriculum.id);
            const referenceCheck = validateAssignmentAgainstApprovedReference({
                course,
                assignment,
                referenceIndex
            });

            if (!referenceCheck.valid) {
                const isMissingOrUnapprovedReference =
                    referenceCheck.issueType === "MISSING_REFERENCE" ||
                    referenceCheck.issueType === "NOT_APPROVED";

                if (isMissingOrUnapprovedReference) {
                    course.needsAutoCreate = true;
                    detectedUnreferencedCurriculums.add(resolvedLabel);
                }

                const unreferencedPermitted =
                    isMissingOrUnapprovedReference &&
                    rowAllowsAutoCreate &&
                    isUnreferencedAutoCreateAllowed(resolvedLabel);

                if (!unreferencedPermitted) {
                    addRowIssue(
                        course.row,
                        course.code,
                        referenceCheck.reason,
                        {
                            curriculumRef: assignment.rawRef,
                            resolvedCurriculum: resolvedLabel,
                            submittedPlacement,
                            expectedPlacement: referenceCheck.expectedPlacement,
                            issueType: referenceCheck.issueType
                        }
                    );
                    return;
                }

                course.autoCreateApplied = true;
            }

            const existingAssignment = existingAssignmentByCurriculum.get(
                resolvedCurriculum.id
            );

            let alreadyExists = false;

            if (existingAssignment) {
                const existingYear = existingAssignment.yearLevel ?? null;
                const existingSemester = existingAssignment.semester ?? null;
                const existingTrack = existingAssignment.track
                    ? existingAssignment.track.trim().toUpperCase()
                    : null;

                const incomingYear = assignment.yearLevel ?? null;
                const incomingSemester = assignment.semester ?? null;
                const incomingTrack = assignment.track
                    ? assignment.track.trim().toUpperCase()
                    : null;

                if (
                    existingYear !== incomingYear ||
                    existingSemester !== incomingSemester ||
                    existingTrack !== incomingTrack
                ) {
                    addRowIssue(
                        course.row,
                        course.code,
                        `Existing curriculum assignment disagrees with submitted placement in ${resolvedLabel}.`,
                        {
                            curriculumRef: assignment.rawRef,
                            resolvedCurriculum: resolvedLabel,
                            submittedPlacement,
                            expectedPlacement: formatAssignmentSummary(existingAssignment),
                            issueType: "EXISTING_CONFLICT"
                        }
                    );
                    return;
                }

                alreadyExists = true;
            }

            course.resolvedAssignments.push({
                ...assignment,
                isElectiveSlot: Boolean(
                    assignment.isElectiveSlot || referenceCheck.isElectiveSlot
                ),
                curriculumId: resolvedCurriculum.id,
                curriculumDisplayId: resolvedCurriculum.displayId,
                autoCreateCurriculumKey: null,
                alreadyExists
            });
        });
    });

    // ----------------------------------------------------
    // DUPLICATE SUBJECT NAMES WITHIN THE SAME CURRICULUM
    // ----------------------------------------------------

    const existingCurriculumNameMap = new Map();

    allCurriculums.forEach((curriculum) => {
        (curriculum.curriculumCourses || []).forEach((cc) => {
            const nameKey = normalizeCourseName(cc.course?.name).toUpperCase();
            if (!nameKey) return;

            const key = `id:${curriculum.id}::${nameKey}`;
            if (!existingCurriculumNameMap.has(key)) {
                existingCurriculumNameMap.set(key, {
                    code: cc.course.code.trim().toUpperCase(),
                    label: formatCurriculumLabel(curriculum)
                });
            }
        });
    });

    const csvCurriculumNameMap = new Map();

    normalizedCourses.forEach((course) => {
        const nameKey = normalizeCourseName(course.name).toUpperCase();
        if (!nameKey) return;

        (course.resolvedAssignments || []).forEach((assignment) => {
            const curriculumKey = assignment.curriculumId
                ? `id:${assignment.curriculumId}`
                : assignment.autoCreateCurriculumKey
                    ? `auto:${assignment.autoCreateCurriculumKey}`
                    : null;

            if (!curriculumKey) return;

            const compositeKey = `${curriculumKey}::${nameKey}`;

            const existingInDb = existingCurriculumNameMap.get(compositeKey);
            if (existingInDb && existingInDb.code !== course.code) {
                addRowIssue(
                    course.row,
                    course.code,
                    `A subject named "${normalizeCourseName(course.name)}" is already registered in ${existingInDb.label} (${existingInDb.code}).`,
                    { issueType: "DUPLICATE_COURSE" }
                );
                return;
            }

            const existingInCsv = csvCurriculumNameMap.get(compositeKey);
            if (existingInCsv && existingInCsv.code !== course.code) {
                addRowIssue(
                    course.row,
                    course.code,
                    `Duplicate subject name "${normalizeCourseName(course.name)}" within the same curriculum in the uploaded file (conflicts with ${existingInCsv.code}).`,
                    { issueType: "DUPLICATE_COURSE" }
                );
                return;
            }

            if (!existingInCsv) {
                csvCurriculumNameMap.set(compositeKey, {
                    code: course.code,
                    row: course.row
                });
            }
        });
    });

    // ----------------------------------------------------
    // CHECK / COLLECT MISSING PREREQUISITE COURSES
    // ----------------------------------------------------

    const csvCourseCodeSet = new Set(
        normalizedCourses.map(course => course.code)
    );

    const detectedMissingPrerequisites = new Set();
    const missingPrereqCoursesToAutoCreate = new Map();

    normalizedCourses.forEach((course) => {
        if (course.isExisting) {
            return;
        }

        const rowAllowsAutoCreate = isRowAutoCreateAllowed(course.row);

        course.prerequisiteCodes.forEach((prerequisiteCode) => {
            const existsInDatabase =
                existingCourseMap.has(prerequisiteCode);

            const existsInCSV =
                csvCourseCodeSet.has(prerequisiteCode);

            if (!existsInDatabase && !existsInCSV) {
                course.needsAutoCreate = true;
                detectedMissingPrerequisites.add(prerequisiteCode);

                const prereqPermitted =
                    rowAllowsAutoCreate &&
                    isPrerequisiteAutoCreateAllowed(prerequisiteCode);

                if (prereqPermitted) {
                    course.autoCreateApplied = true;
                    if (!missingPrereqCoursesToAutoCreate.has(prerequisiteCode)) {
                        missingPrereqCoursesToAutoCreate.set(prerequisiteCode, {
                            code: prerequisiteCode,
                            name: prerequisiteCode,
                            department: VALID_DEPARTMENTS.includes(course.department)
                                ? course.department
                                : "GENERAL EDUCATION",
                            category: "OTHER",
                            units: 3,
                            lectureHours: 3,
                            laboratoryHours: 0
                        });
                    }
                } else {
                    addRowIssue(
                        course.row,
                        course.code,
                        `Prerequisite course "${prerequisiteCode}" was not found. Check it for auto-create or include it in the CSV.`,
                        {
                            issueType: "MISSING_PREREQUISITE"
                        }
                    );
                }
            }
        });
    });

    const errors = Array.from(rowIssuesMap.values()).sort(
        (a, b) => a.row - b.row
    );

    const rowResults = normalizedCourses.map((course) => {
        const issueEntry = rowIssuesMap.get(course.row);
        return {
            row: course.row,
            code: course.code || null,
            isExisting: course.isExisting,
            needsAutoCreate: course.needsAutoCreate,
            autoCreateApplied: course.autoCreateApplied,
            status: issueEntry ? "blocked" : "valid",
            issues: issueEntry ? issueEntry.issues : [],
            details: issueEntry ? issueEntry.details : []
        };
    });

    const newCoursesCount = normalizedCourses.filter((course) => !course.isExisting).length;
    const existingCoursesCount = normalizedCourses.length - newCoursesCount;

    const autoCreate = {
        enabled: autoCreateMissing,
        hasMissingItems:
            detectedMissingCurriculums.size > 0 ||
            detectedMissingPrograms.size > 0 ||
            detectedUnreferencedCurriculums.size > 0 ||
            detectedMissingPrerequisites.size > 0,
        missingPrograms: Array.from(detectedMissingPrograms).sort(),
        missingCurriculums: Array.from(detectedMissingCurriculums).sort(),
        unreferencedCurriculums: Array.from(detectedUnreferencedCurriculums).sort(),
        missingPrerequisites: Array.from(detectedMissingPrerequisites).sort(),
        hasActiveAcademicPeriod: Boolean(activePeriod)
    };

    return {
        valid: errors.length === 0,
        errors,
        rowResults,
        autoCreate,
        summary: {
            totalRows: normalizedCourses.length,
            validRows: normalizedCourses.length - errors.length,
            blockedRows: errors.length,
            newCourses: newCoursesCount,
            existingCourses: existingCoursesCount
        },
        normalizedCourses,
        existingCourseMap,
        existingProgramMap,
        activePeriod,
        curriculaToAutoCreate,
        missingPrereqCoursesToAutoCreate
    };
};


// ============================================================
// VALIDATE BULK IMPORT COURSES (PREVIEW — ZERO DB WRITES)
// ADMIN ONLY
// ============================================================

const validateBulkImportCoursesHandler = async (req, res) => {

    try {

        const {
            courses,
            autoCreateMissing = false,
            autoCreateRows,
            autoCreateItems
        } = req.body;

        if (!Array.isArray(courses) || courses.length === 0) {
            return res.status(400).json({
                message: "Please provide at least one course to validate."
            });
        }

        const validation = await validateBulkImportCourses(courses, {
            autoCreateMissing: Boolean(autoCreateMissing),
            autoCreateRows,
            autoCreateItems
        });

        return res.status(200).json({
            valid: validation.valid,
            summary: validation.summary,
            autoCreate: validation.autoCreate,
            errors: validation.errors,
            rowResults: validation.rowResults
        });

    } catch (error) {

        console.error("Validate bulk import courses error:", error);

        return res.status(500).json({
            message: "Failed to validate courses."
        });

    }

};


// ============================================================
// BULK IMPORT COURSES
// ADMIN ONLY
// ============================================================

const bulkImportCourses = async (req, res) => {

    try {

        const {
            courses,
            autoCreateMissing = false,
            autoCreateRows,
            autoCreateItems
        } = req.body;

        if (!Array.isArray(courses) || courses.length === 0) {
            return res.status(400).json({
                message: "Please provide at least one course to import."
            });
        }

        const validation = await validateBulkImportCourses(courses, {
            autoCreateMissing: Boolean(autoCreateMissing),
            autoCreateRows,
            autoCreateItems
        });

        if (!validation.valid) {
            return res.status(400).json({
                message: "Course import validation failed.",
                errors: validation.errors,
                autoCreate: validation.autoCreate
            });
        }

        const {
            normalizedCourses,
            existingCourseMap,
            existingProgramMap,
            activePeriod,
            curriculaToAutoCreate,
            missingPrereqCoursesToAutoCreate
        } = validation;

        // ----------------------------------------------------
        // APPLY IMPORT IN A SINGLE TRANSACTION
        // ----------------------------------------------------

        const importSummary = await prisma.$transaction(async (tx) => {

            const createdCourseMap = new Map();
            const createdCurriculumMap = new Map();
            const touchedCourseIds = new Set();
            const affectedElectiveCurriculumIds = new Set();

            let createdProgramsCount = 0;
            let createdCurriculumsCount = 0;
            let createdCount = 0;
            let autoCreatedPrereqCoursesCount = 0;
            let updatedExistingCount = 0;
            let addedAssignmentsCount = 0;
            let electiveRequirementsCount = 0;

            // 0a. Optional auto-create for missing programs and curricula.
            if (autoCreateMissing && curriculaToAutoCreate.size > 0) {
                const existingCurIds = await tx.curriculum.findMany({
                    where: { displayId: { startsWith: "CUR-" } },
                    select: { displayId: true }
                });

                let maxCurNum = 0;
                for (const item of existingCurIds) {
                    const match = item.displayId.match(/^CUR-(\d+)$/);
                    if (match) {
                        const num = Number(match[1]);
                        if (num > maxCurNum) maxCurNum = num;
                    }
                }

                const programIdByCode = new Map(
                    Array.from(existingProgramMap.entries()).map(([code, prog]) => [
                        code,
                        prog.id
                    ])
                );

                for (const spec of curriculaToAutoCreate.values()) {
                    let programId = programIdByCode.get(spec.programCode);

                    if (!programId) {
                        const defaults = PROGRAM_DEFAULTS[spec.programCode];
                        const programDepartment =
                            defaults?.department ||
                            COURSE_TO_PROGRAM_DEPARTMENT[spec.inferredDepartment] ||
                            "General Education";

                        const createdProgram = await tx.program.create({
                            data: {
                                code: spec.programCode,
                                name: defaults?.name || spec.programCode,
                                department: programDepartment,
                                status: "ACTIVE"
                            },
                            select: { id: true, code: true }
                        });

                        programId = createdProgram.id;
                        programIdByCode.set(spec.programCode, programId);
                        createdProgramsCount += 1;
                    }

                    maxCurNum += 1;
                    const displayId = `CUR-${String(maxCurNum).padStart(4, "0")}`;

                    const createdCurriculum = await tx.curriculum.create({
                        data: {
                            displayId,
                            versionName: spec.versionName,
                            schoolYear: activePeriod.schoolYear,
                            programId,
                            academicPeriodId: activePeriod.id
                        },
                        select: { id: true, displayId: true }
                    });

                    createdCurriculumMap.set(spec.key, createdCurriculum);
                    createdCurriculumsCount += 1;
                }

                for (const course of normalizedCourses) {
                    for (const assignment of course.resolvedAssignments) {
                        if (assignment.autoCreateCurriculumKey) {
                            const created = createdCurriculumMap.get(
                                assignment.autoCreateCurriculumKey
                            );
                            assignment.curriculumId = created.id;
                            assignment.curriculumDisplayId = created.displayId;
                        }
                    }
                }
            }

            // 0b. Optional auto-create for missing prerequisite courses.
            if (autoCreateMissing && missingPrereqCoursesToAutoCreate.size > 0) {
                for (const prereqCourse of missingPrereqCoursesToAutoCreate.values()) {
                    const createdPrereq = await tx.course.create({
                        data: prereqCourse,
                        select: { id: true, code: true }
                    });

                    createdCourseMap.set(createdPrereq.code, createdPrereq.id);
                    touchedCourseIds.add(createdPrereq.id);
                    autoCreatedPrereqCoursesCount += 1;
                }
            }

            // 1. Create new courses and attach missing curriculum assignments to existing courses.
            for (const course of normalizedCourses) {

                if (course.isExisting) {
                    const missingAssignments = course.resolvedAssignments.filter(
                        assignment => !assignment.alreadyExists
                    );

                    if (missingAssignments.length > 0) {
                        await tx.curriculumCourse.createMany({
                            data: missingAssignments.map(assignment => ({
                                courseId: course.existingCourseId,
                                curriculumId: assignment.curriculumId,
                                yearLevel: assignment.yearLevel,
                                semester: assignment.semester,
                                track: assignment.track,
                                isTrackElective: assignment.isTrackElective,
                                isElectiveSlot: assignment.isElectiveSlot
                            })),
                            skipDuplicates: true
                        });

                        updatedExistingCount += 1;
                        addedAssignmentsCount += missingAssignments.length;
                        touchedCourseIds.add(course.existingCourseId);

                        for (const assignment of missingAssignments) {
                            if (assignment.isElectiveSlot || assignment.isTrackElective) {
                                affectedElectiveCurriculumIds.add(assignment.curriculumId);
                            }
                        }
                    }

                    continue;
                }

                const createdCourse = await tx.course.create({

                    data: {

                        code: course.code,
                        name: course.name,
                        department: course.department,
                        category: course.category,
                        units: course.units,
                        lectureHours: course.lectureHours,
                        laboratoryHours: course.laboratoryHours,

                        curriculumCourses: {
                            create: course.resolvedAssignments.map(assignment => ({
                                curriculumId: assignment.curriculumId,
                                yearLevel: assignment.yearLevel,
                                semester: assignment.semester,
                                track: assignment.track,
                                isTrackElective: assignment.isTrackElective,
                                isElectiveSlot: assignment.isElectiveSlot
                            }))
                        }

                    },

                    select: {
                        id: true,
                        code: true
                    }

                });

                createdCourseMap.set(
                    createdCourse.code,
                    createdCourse.id
                );

                createdCount += 1;
                addedAssignmentsCount += course.resolvedAssignments.length;
                touchedCourseIds.add(createdCourse.id);

                for (const assignment of course.resolvedAssignments) {
                    if (assignment.isElectiveSlot || assignment.isTrackElective) {
                        affectedElectiveCurriculumIds.add(assignment.curriculumId);
                    }
                }

            }

            // 2. Connect prerequisites for newly created courses.
            for (const course of normalizedCourses) {

                if (course.isExisting || course.prerequisiteCodes.length === 0) {
                    continue;
                }

                const prerequisiteIds = course.prerequisiteCodes.map(code => {

                    return (
                        createdCourseMap.get(code) ||
                        existingCourseMap.get(code)?.id
                    );

                }).filter(Boolean);

                if (prerequisiteIds.length === 0) {
                    continue;
                }

                await tx.course.update({

                    where: {
                        id: createdCourseMap.get(course.code)
                    },

                    data: {

                        prerequisites: {
                            connect: prerequisiteIds.map(id => ({ id }))
                        }

                    }

                });

            }

            // 3. Upsert curriculum elective slot requirements for placed ELECTIVE slot rows.
            for (const course of normalizedCourses) {

                const courseId = course.isExisting
                    ? course.existingCourseId
                    : createdCourseMap.get(course.code);

                for (const assignment of course.resolvedAssignments) {

                    if (
                        !assignment.isElectiveSlot ||
                        assignment.yearLevel == null ||
                        !assignment.semester
                    ) {
                        continue;
                    }

                    await tx.curriculumElectiveRequirement.upsert({
                        where: {
                            curriculumId_code: {
                                curriculumId: assignment.curriculumId,
                                code: course.code
                            }
                        },
                        update: {
                            slotCourseId: courseId,
                            name: course.name,
                            yearLevel: assignment.yearLevel,
                            semester: assignment.semester,
                            track: assignment.track,
                            units: course.units,
                            lectureHours: course.lectureHours,
                            laboratoryHours: course.laboratoryHours
                        },
                        create: {
                            curriculumId: assignment.curriculumId,
                            slotCourseId: courseId,
                            code: course.code,
                            name: course.name,
                            yearLevel: assignment.yearLevel,
                            semester: assignment.semester,
                            track: assignment.track,
                            units: course.units,
                            lectureHours: course.lectureHours,
                            laboratoryHours: course.laboratoryHours
                        }
                    });

                    electiveRequirementsCount += 1;
                    affectedElectiveCurriculumIds.add(assignment.curriculumId);

                }

            }

            // 4. Link eligible track elective courses to elective requirements per affected curriculum.
            for (const curriculumId of affectedElectiveCurriculumIds) {

                const [requirements, trackElectives] = await Promise.all([
                    tx.curriculumElectiveRequirement.findMany({
                        where: { curriculumId },
                        select: { id: true, track: true }
                    }),
                    tx.curriculumCourse.findMany({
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

                const optionsToCreate = [];

                for (const requirement of requirements) {
                    for (const elective of trackElectives) {
                        if (
                            requirement.track &&
                            elective.track &&
                            requirement.track !== elective.track
                        ) {
                            continue;
                        }

                        optionsToCreate.push({
                            requirementId: requirement.id,
                            courseId: elective.courseId,
                            track: elective.track
                        });
                    }
                }

                if (optionsToCreate.length > 0) {
                    await tx.curriculumElectiveOption.createMany({
                        data: optionsToCreate,
                        skipDuplicates: true
                    });
                }

            }

            return {
                touchedCourseIds: Array.from(touchedCourseIds),
                createdProgramsCount,
                createdCurriculumsCount,
                createdCount,
                autoCreatedPrereqCoursesCount,
                updatedExistingCount,
                addedAssignmentsCount,
                electiveRequirementsCount
            };

        }, {
            maxWait: 15000,
            timeout: 60000
        });

        // ----------------------------------------------------
        // RETURN COMPLETE CREATED / UPDATED COURSES
        // ----------------------------------------------------

        const importedCourses = await prisma.course.findMany({

            where: {
                id: {
                    in: importSummary.touchedCourseIds
                }
            },

            include: courseInclude,

            orderBy: {
                code: "asc"
            }

        });

        const messageParts = [];

        if (importSummary.createdProgramsCount > 0) {
            messageParts.push(
                `${importSummary.createdProgramsCount} program(s) auto-created`
            );
        }

        if (importSummary.createdCurriculumsCount > 0) {
            messageParts.push(
                `${importSummary.createdCurriculumsCount} curriculum(s) auto-created`
            );
        }

        if (importSummary.createdCount > 0) {
            messageParts.push(
                `${importSummary.createdCount} new course(s) created`
            );
        }

        if (importSummary.autoCreatedPrereqCoursesCount > 0) {
            messageParts.push(
                `${importSummary.autoCreatedPrereqCoursesCount} missing prerequisite course(s) auto-created`
            );
        }

        if (importSummary.updatedExistingCount > 0) {
            messageParts.push(
                `${importSummary.updatedExistingCount} existing course(s) linked with new curriculum assignments`
            );
        }

        const summaryMessage = messageParts.length > 0
            ? `Import complete: ${messageParts.join(", ")} (${importSummary.addedAssignmentsCount} curriculum assignment(s) added).`
            : "Import complete: all courses and curriculum assignments were already up to date.";

        return res.status(201).json({

            message: summaryMessage,
            importedCount: importedCourses.length,
            createdProgramsCount: importSummary.createdProgramsCount,
            createdCurriculumsCount: importSummary.createdCurriculumsCount,
            createdCount: importSummary.createdCount,
            autoCreatedPrereqCoursesCount: importSummary.autoCreatedPrereqCoursesCount,
            updatedExistingCount: importSummary.updatedExistingCount,
            addedAssignmentsCount: importSummary.addedAssignmentsCount,
            electiveRequirementsCount: importSummary.electiveRequirementsCount,
            courses: importedCourses

        });

    } catch (error) {

        console.error("Bulk import courses error:", error);

        if (
            error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === "P2002"
        ) {
            return res.status(409).json({
                message: "A duplicate course code or curriculum assignment was detected. No courses were imported."
            });
        }

        return res.status(500).json({
            message: "Failed to import courses. No courses were imported."
        });

    }

};


// ============================================================
// UPDATE COURSE
// ADMIN ONLY
// ============================================================

const updateCourse = async (req, res) => {

    try {

        const id =
            Number(req.params.id);


        if (Number.isNaN(id)) {

            return res.status(400).json({

                message:
                    "Invalid course ID"

            });

        }


        const existing =
            await prisma.course.findUnique({
                where: {
                    id
                },
                include: {
                    curriculumCourses: true
                }
            });


        if (!existing) {

            return res.status(404).json({

                message:
                    "Course not found"

            });

        }


        const {
            code,
            name,
            department,
            curriculumAssignments,
            category,
            lectureHours,
            laboratoryHours,
            units,
            prerequisiteIds
        } = req.body;


        const data = {};


        // ====================================================
        // COURSE CODE
        // ====================================================

        if (code !== undefined) {

            const normalizedCode =
                code.trim().toUpperCase();

            const duplicateCourseCode =
                await prisma.course.findFirst({
                    where: {
                        id: { not: id },
                        code: normalizedCode
                    }
                });

            if (duplicateCourseCode) {
                return res.status(409).json({
                    message:
                        duplicateCourseCode.status === "ARCHIVED"
                            ? "Course code is already registered (currently archived)"
                            : "Course code is already registered"
                });
            }

            data.code = normalizedCode;

        }


        // ====================================================
        // COURSE NAME
        // ====================================================

        if (name !== undefined) {

            data.name =
                normalizeCourseName(name);

        }


        // ====================================================
        // CHECK DUPLICATE SUBJECT NAME IN TARGET CURRICULA
        // ====================================================

        if (name !== undefined || curriculumAssignments !== undefined) {

            const targetName =
                data.name ?? normalizeCourseName(existing.name);

            const targetCurriculumIds =
                curriculumAssignments !== undefined
                    ? curriculumAssignments.map((assignment) => assignment.curriculumId)
                    : (existing.curriculumCourses || []).map((item) => item.curriculumId);

            if (targetName && targetCurriculumIds.length > 0) {

                const duplicateNameInCurriculum =
                    await prisma.curriculumCourse.findFirst({

                        where: {

                            curriculumId: {
                                in: targetCurriculumIds
                            },

                            courseId: {
                                not: id
                            },

                            course: {
                                name: {
                                    equals: targetName,
                                    mode: "insensitive"
                                }
                            }

                        },

                        include: {

                            course: {
                                select: {
                                    code: true,
                                    name: true
                                }
                            },

                            curriculum: {
                                select: {
                                    displayId: true,
                                    versionName: true
                                }
                            }

                        }

                    });

                if (duplicateNameInCurriculum) {
                    return res.status(409).json({
                        message:
                            `A subject named "${targetName}" is already registered in curriculum ${duplicateNameInCurriculum.curriculum?.displayId || ""} (${duplicateNameInCurriculum.course?.code || ""}).`
                    });
                }

            }

        }


        // ====================================================
        // DEPARTMENT
        // ====================================================

        if (department !== undefined) {

            if (
                !VALID_DEPARTMENTS.includes(
                    department
                )
            ) {

                return res.status(400).json({

                    message:
                        "Invalid department"

                });

            }


            data.department =
                department;

        }


        // ====================================================
        // CATEGORY
        // ====================================================

        if (category !== undefined) {

            data.category =
                category;

        }


        // ====================================================
        // LECTURE HOURS
        // ====================================================

        if (lectureHours !== undefined) {

            data.lectureHours =
                lectureHours;

        }


        // ====================================================
        // LABORATORY HOURS
        // ====================================================

        if (laboratoryHours !== undefined) {

            data.laboratoryHours =
                laboratoryHours;

        }


        // ====================================================
        // UNITS
        // ====================================================

        if (units !== undefined) {

            data.units =
                units;

        }


        // ====================================================
        // PREREQUISITES
        // ====================================================

        if (
            prerequisiteIds !== undefined
        ) {

            if (

                new Set(prerequisiteIds).size !==
                prerequisiteIds.length

            ) {

                return res.status(400).json({

                    message:
                        "Duplicate prerequisites are not allowed"

                });

            }


            if (
                prerequisiteIds.includes(id)
            ) {

                return res.status(400).json({

                    message:
                        "A course cannot be its own prerequisite"

                });

            }


            const prerequisites =
                await prisma.course.findMany({

                    where: {

                        id: {

                            in:
                                prerequisiteIds

                        }

                    },

                    select: {

                        id: true

                    }

                });


            if (

                prerequisites.length !==
                prerequisiteIds.length

            ) {

                return res.status(400).json({

                    message:
                        "One or more prerequisites were not found"

                });

            }


            data.prerequisites = {

                set:

                    prerequisiteIds.map(
                        (prerequisiteId) => ({

                            id:
                                prerequisiteId

                        })
                    )

            };

        }


        // ====================================================
        // VALIDATE CURRICULUM ASSIGNMENTS
        // ====================================================

        if (curriculumAssignments !== undefined) {

            const curriculumIds = curriculumAssignments.map(
                assignment => assignment.curriculumId
            );

            const existingCurriculums =
                await prisma.curriculum.findMany({

                    where: {
                        id: {
                            in: curriculumIds
                        }
                    },

                    select: {
                        id: true
                    }

                });

            if (existingCurriculums.length !== curriculumIds.length) {

                return res.status(404).json({

                    message:
                        "One or more curriculums were not found"

                });

            }

        }



        // ====================================================
        // UPDATE COURSE
        // ====================================================

        const course = await prisma.$transaction(async (tx) => {

            await tx.course.update({
                where: {
                    id
                },
                data
            });

            if (curriculumAssignments !== undefined) {

                await tx.curriculumCourse.deleteMany({
                    where: {
                        courseId: id
                    }
                });

                await tx.curriculumCourse.createMany({

                    data: curriculumAssignments.map(assignment => {
                        const normalizedTrack = assignment.track
                            ? assignment.track.trim().toUpperCase()
                            : null;
                        const effectiveCategory = category ?? existing.category;

                        return {
                            courseId: id,
                            curriculumId: assignment.curriculumId,
                            yearLevel: assignment.yearLevel ?? null,
                            semester: assignment.semester ?? null,
                            track: normalizedTrack,
                            isTrackElective: Boolean(assignment.isTrackElective ?? normalizedTrack),
                            isElectiveSlot: Boolean(
                                assignment.isElectiveSlot ??
                                (effectiveCategory === "ELECTIVE" && !normalizedTrack && assignment.yearLevel != null && assignment.semester != null)
                            )
                        };
                    })

                });

            }

            return tx.course.findUnique({
                where: {
                    id
                },
                include: courseInclude
            });

        });



        res.status(200).json(course);

    } catch (error) {

        console.error(error);


        if (
            error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === "P2002"
        ) {
            const target = error.meta?.target;

            if (
                (Array.isArray(target) && target.includes("code")) ||
                (typeof target === "string" && target.includes("code"))
            ) {
                return res.status(409).json({
                    message: "Course code is already registered"
                });
            }

            return res.status(409).json({
                message: "A duplicate course or curriculum assignment was detected."
            });
        }


        res.status(500).json({

            message:
                "Failed to update course"

        });

    }

};


// ============================================================
// ARCHIVE COURSE
// ADMIN ONLY
// ============================================================

const archiveCourse = async (req, res) => {

    try {

        const id =
            Number(req.params.id);


        if (!Number.isInteger(id) || id <= 0) {

            return res.status(400).json({

                message:
                    "Invalid course ID"

            });

        }


        const course =
            await prisma.course.findUnique({

                where: {

                    id

                }

            });


        if (!course) {

            return res.status(404).json({

                message:
                    "Course not found"

            });

        }


        if (
            course.status ===
            "ARCHIVED"
        ) {

            return res.status(400).json({

                message:
                    "Course is already archived"

            });

        }


        const updatedCourse =
            await prisma.course.update({

                where: {

                    id

                },

                data: {

                    status:
                        "ARCHIVED"

                },

                include:
                    courseInclude

            });


        res.status(200).json(
            updatedCourse
        );

    } catch (error) {

        console.error(error);

        res.status(500).json({

            message:
                "Failed to archive course"

        });

    }

};


// ============================================================
// RESTORE COURSE
// ADMIN ONLY
// ============================================================

const restoreCourse = async (req, res) => {

    try {

        const id =
            Number(req.params.id);


        if (Number.isNaN(id)) {

            return res.status(400).json({

                message:
                    "Invalid course ID"

            });

        }


        const course =
            await prisma.course.findUnique({

                where: {

                    id

                }

            });


        if (!course) {

            return res.status(404).json({

                message:
                    "Course not found"

            });

        }


        if (
            course.status ===
            "ACTIVE"
        ) {

            return res.status(400).json({

                message:
                    "Course is already active"

            });

        }


        const updatedCourse =
            await prisma.course.update({

                where: {

                    id

                },

                data: {

                    status:
                        "ACTIVE"

                },

                include:
                    courseInclude

            });


        res.status(200).json(
            updatedCourse
        );

    } catch (error) {

        console.error(error);

        res.status(500).json({

            message:
                "Failed to restore course"

        });

    }

};


// ============================================================
// EXPORTS
// ============================================================

module.exports = {

    getCourses,
    getCourseById,
    createCourse,
    validateBulkImportCourses: validateBulkImportCoursesHandler,
    bulkImportCourses,
    updateCourse,
    archiveCourse,
    restoreCourse

};