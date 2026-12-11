const prisma = require("../config/prisma");


// ============================================================
// CONSTANTS
// ============================================================

const DAYS = [
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY"
];

const START_TIME = 7 * 60;
const END_TIME = 21 * 60;

// ============================================================
// TIME HELPERS
// ============================================================

const timeToMinutes = (time) => {

    if (!time || typeof time !== "string") {
        return 0;
    }

    const [hours, minutes] =
        time.split(":").map(Number);

    return (
        (hours || 0) * 60 +
        (minutes || 0)
    );
};


const minutesToTime = (minutes) => {

    const hours =
        Math.floor(minutes / 60)
            .toString()
            .padStart(2, "0");

    const mins =
        (minutes % 60)
            .toString()
            .padStart(2, "0");

    return `${hours}:${mins}`;
};


const timesOverlap = (
    startA,
    endA,
    startB,
    endB
) => {

    return (
        timeToMinutes(startA) <
        timeToMinutes(endB) &&
        timeToMinutes(endA) >
        timeToMinutes(startB)
    );
};

const SLOT_INTERVAL = 30;

// ============================================================
// SCHEDULE SECTION HELPERS
// ============================================================

const getScheduleSectionIds = (schedule) => {
    if (
        Array.isArray(schedule.sectionIds) &&
        schedule.sectionIds.length > 0
    ) {
        return [...new Set(schedule.sectionIds.map(Number))];
    }

    return [
        ...new Set([
            Number(schedule.sectionId),
            ...(schedule.mergedSections || []).map(
                (item) => Number(item.sectionId)
            ),
        ]),
    ];
};

const sharesSection = (schedule, sectionIds) => {
    const linkedSectionIds = getScheduleSectionIds(schedule);

    return sectionIds.some((id) =>
        linkedSectionIds.includes(Number(id))
    );
};

// ============================================================
// ACADEMIC PERIOD
// ============================================================

const getActiveAcademicPeriod = async (
    semester
) => {

    const academicPeriod =
        await prisma.academicPeriod.findFirst({

            where: {
                semester,
                status: "ACTIVE"
            },

            orderBy: [
                {
                    schoolYear: "desc"
                },
                {
                    id: "desc"
                }
            ]

        });


    if (!academicPeriod) {

        throw new Error(
            `No active academic period found for ${semester}. Create or activate an academic period first.`
        );

    }


    return academicPeriod;
};


// ============================================================
// FACULTY AVAILABILITY
// ============================================================

const isFacultyAvailable = (
    faculty,
    day,
    startTime,
    endTime
) => {

    const availability =
        faculty.availabilities?.find(
            (item) =>
                item.day === day
        );


    if (!availability) {
        return false;
    }


    return (
        timeToMinutes(startTime) >=
        timeToMinutes(
            availability.startTime
        ) &&

        timeToMinutes(endTime) <=
        timeToMinutes(
            availability.endTime
        )
    );
};


// ============================================================
// EXISTING SCHEDULE CONFLICT
// ============================================================

const hasScheduleConflict = ({
    schedules,
    facultyId,
    sectionIds,
    roomId,
    day,
    startTime,
    endTime
}) => {
    return schedules.some((schedule) => {
        if (schedule.day !== day) {
            return false;
        }

        if (
            !timesOverlap(
                startTime,
                endTime,
                schedule.startTime,
                schedule.endTime
            )
        ) {
            return false;
        }

        return (
            Number(schedule.facultyId) === Number(facultyId) ||
            sharesSection(schedule, sectionIds) ||
            Number(schedule.roomId) === Number(roomId)
        );
    });
};


// ============================================================
// GENERATED PROPOSAL CONFLICT
// ============================================================

const hasProposalConflict = ({
    proposals,
    facultyId,
    sectionIds,
    roomId,
    day,
    startTime,
    endTime
}) => {
    return proposals.some((schedule) => {
        if (schedule.day !== day) {
            return false;
        }

        if (
            !timesOverlap(
                startTime,
                endTime,
                schedule.startTime,
                schedule.endTime
            )
        ) {
            return false;
        }

        return (
            Number(schedule.facultyId) === Number(facultyId) ||
            sharesSection(schedule, sectionIds) ||
            Number(schedule.roomId) === Number(roomId)
        );
    });
};

// ============================================================
// COURSE ALREADY SCHEDULED
// ============================================================

/*
 * A subject/course may only appear ONCE per week
 * for the same section.
 *
 * This checks both:
 *
 * 1. Existing schedules already in the database
 * 2. Newly generated schedules during this generation
 *
 * Lecture and laboratory components are handled separately,
 * so a course with both lecture and laboratory hours can still
 * have both components scheduled.
 */
const hasCourseAlreadyScheduled = ({
    schedules,
    courseId,
    sectionIds,
    component
}) => {
    return schedules.some((schedule) => {
        return (
            Number(schedule.courseId) === Number(courseId) &&
            schedule.component === component &&
            sharesSection(schedule, sectionIds)
        );
    });
};

// ============================================================
// COURSE COMPONENTS
// ============================================================

const getCourseComponents = (
    course
) => {

    const components = [];


    if (
        Number(course.lectureHours) > 0
    ) {

        components.push({

            type: "LECTURE",

            hours:
                Number(course.lectureHours)

        });

    }


    if (
        Number(course.laboratoryHours) > 0
    ) {

        components.push({

            type: "LABORATORY",

            hours:
                Number(course.laboratoryHours)

        });

    }


    return components;
};


// ============================================================
// REQUIRED MINUTES
// ============================================================

const getRequiredMinutes = (
    hours
) => {

    return Number(hours) * 60;

};


// ============================================================
// ROOM ELIGIBILITY
// ============================================================

const isRoomEligible = (
    room,
    componentType
) => {

    if (room.status !== "READY") {
        return false;
    }


    if (
        componentType ===
        "LABORATORY"
    ) {

        return [
            "COMPUTER_LAB",
            "PHYSICS_ROOM"
        ].includes(room.classification);

    }


    return (
        room.classification ===
        "LECTURE_ROOM"
    );
};

const normalizeDepartment = (department) => {
    const normalized = department?.trim().toUpperCase() || "";

    const aliases = {
        "GEN ED": "GENERAL EDUCATION",
        "ICT": "ICT AND ENGINEERING",
    };

    return aliases[normalized] || normalized;
};

const isFacultyEligible = (faculty, course, section) => {
    // FACULTY ROLE
    if (faculty.role !== "FACULTY") {
        return false;
    }

    // DEPARTMENT MATCH
    if (!course.department || !faculty.department) {
        return false;
    }

    if (
        normalizeDepartment(faculty.department) !==
        normalizeDepartment(course.department)
    ) {
        return false;
    }

    // MAJOR SUBJECT PROGRAM RESTRICTION
    if (
        course.category === "MAJOR" &&
        Number(faculty.programId) !== Number(section.programId)
    ) {
        return false;
    }

    return true;
};

const isFacultyEligibleForSections = (
    faculty,
    course,
    sections
) => {
    if (faculty.role !== "FACULTY") {
        return false;
    }

    if (
        !normalizeDepartment(course.department) ||
        normalizeDepartment(faculty.department) !==
        normalizeDepartment(course.department)
    ) {
        return false;
    }

    if (course.category === "MAJOR") {
        return sections.some(
            (section) =>
                Number(faculty.programId) ===
                Number(section.programId)
        );
    }

    return true;
};

// ============================================================
// FACULTY WORKLOAD
// ============================================================

/*
 * Calculates how many minutes a faculty member is already
 * assigned.
 *
 * Both existing database schedules and newly generated
 * schedules are included.
 *
 * This allows faculty workload to change dynamically while
 * the generator is running.
 */
const getFacultyAssignedMinutes = (
    facultyId,
    existingSchedules,
    generatedSchedules
) => {

    const schedules = [
        ...existingSchedules,
        ...generatedSchedules
    ];


    return schedules.reduce(
        (total, schedule) => {

            if (
                schedule.facultyId !==
                facultyId
            ) {

                return total;

            }


            const duration =
                timeToMinutes(
                    schedule.endTime
                ) -
                timeToMinutes(
                    schedule.startTime
                );


            return total + Math.max(
                duration,
                0
            );

        },
        0
    );

};


// ============================================================
// FACULTY PRIORITY
// ============================================================

/*
 * Faculty are ordered using two priorities:
 *
 * 1. PART_TIME faculty before FULL_TIME faculty
 * 2. Within the same classification, faculty with fewer
 *    assigned minutes are considered first.
 *
 * This prevents the generator from repeatedly assigning
 * courses to the same faculty member while other eligible
 * faculty still have available capacity.
 *
 * Example:
 *
 *     PART_TIME A = 6 hours
 *     PART_TIME B = 2 hours
 *     FULL_TIME A = 4 hours
 *
 * Priority:
 *
 *     PART_TIME B
 *     PART_TIME A
 *     FULL_TIME A
 */
const sortFacultyBySchedulingPriority = (
    facultyCandidates,
    existingSchedules,
    generatedSchedules
) => {

    return [...facultyCandidates].sort(
        (a, b) => {

            const aIsPartTime =
                a.classification ===
                "PART_TIME";

            const bIsPartTime =
                b.classification ===
                "PART_TIME";


            // ------------------------------------------------
            // PART-TIME PRIORITY
            // ------------------------------------------------

            if (
                aIsPartTime &&
                !bIsPartTime
            ) {

                return -1;

            }


            if (
                !aIsPartTime &&
                bIsPartTime
            ) {

                return 1;

            }


            // ------------------------------------------------
            // WORKLOAD PRIORITY
            // ------------------------------------------------

            const aWorkload =
                getFacultyAssignedMinutes(
                    a.id,
                    existingSchedules,
                    generatedSchedules
                );

            const bWorkload =
                getFacultyAssignedMinutes(
                    b.id,
                    existingSchedules,
                    generatedSchedules
                );


            if (
                aWorkload !==
                bWorkload
            ) {

                return (
                    aWorkload -
                    bWorkload
                );

            }


            // ------------------------------------------------
            // STABLE TIE BREAKER
            // ------------------------------------------------

            return a.id - b.id;

        }
    );
};


// ============================================================
// FIND AVAILABLE SLOT
// ============================================================

const findAvailableSlot = ({
    faculty,
    section,
    room,
    day,
    durationMinutes,
    existingSchedules,
    generatedSchedules
}) => {

    const occupiedSchedules = [
        ...existingSchedules,
        ...generatedSchedules
    ];


    const periods = [
        {
            start: START_TIME,
            end: END_TIME
        }
    ];


    for (
        const period of periods
    ) {

        for (
            let start = period.start;

            start + durationMinutes <=
            period.end;

            start += SLOT_INTERVAL
        ) {

            const end =
                start + durationMinutes;


            const startTime =
                minutesToTime(start);

            const endTime =
                minutesToTime(end);


            // ------------------------------------------------
            // FACULTY AVAILABILITY
            // ------------------------------------------------

            if (
                !isFacultyAvailable(
                    faculty,
                    day,
                    startTime,
                    endTime
                )
            ) {

                continue;

            }


            // ------------------------------------------------
            // FACULTY / SECTION / ROOM CONFLICT
            // ------------------------------------------------

            if (
                hasScheduleConflict({

                    schedules:
                        occupiedSchedules,

                    facultyId:
                        faculty.id,

                    sectionIds: [section.id],

                    roomId:
                        room.id,

                    day,

                    startTime,

                    endTime

                })
            ) {

                continue;

            }


            return {

                startTime,
                endTime

            };

        }

    }


    return null;
};


// ============================================================
// FIND EARLIEST AVAILABLE COMPONENT SLOT
// ============================================================

/*
 * Searches for the earliest available slot using:
 *
 *     DAY -> TIME -> ROOM
 *
 * The generator checks every eligible room at the current
 * day/time before moving to the next time.
 *
 * Example:
 *
 *     Monday 8:00
 *         Room A -> occupied
 *         Room B -> available
 *
 * Result:
 *
 *     Monday 8:00 -> Room B
 */
const findEarliestAvailableComponentSlot = ({
    faculty,
    sections,
    roomCandidates,
    durationMinutes,
    existingSchedules,
    generatedSchedules,
    blockWednesdayEvent = true
}) => {

    const sectionIds = sections.map(
        (section) => Number(section.id)
    );

    const occupiedSchedules = [
        ...existingSchedules,
        ...generatedSchedules
    ];

    const periods = [
        {
            start: START_TIME,
            end: END_TIME
        }
    ];

    for (const day of DAYS) {

        for (const period of periods) {

            for (
                let start = period.start;
                start + durationMinutes <= period.end;
                start += SLOT_INTERVAL
            ) {

                const end = start + durationMinutes;

                const startTime = minutesToTime(start);
                const endTime = minutesToTime(end);

                if (
                    blockWednesdayEvent &&
                    day === "WEDNESDAY" &&
                    timesOverlap(
                        startTime,
                        endTime,
                        "13:00",
                        "15:00"
                    )
                ) {
                    continue;
                }

                if (
                    !isFacultyAvailable(
                        faculty,
                        day,
                        startTime,
                        endTime
                    )
                ) {
                    continue;
                }

                for (const room of roomCandidates) {

                    if (
                        hasScheduleConflict({
                            schedules: occupiedSchedules,
                            facultyId: faculty.id,
                            sectionIds,
                            roomId: room.id,
                            day,
                            startTime,
                            endTime
                        })
                    ) {
                        continue;
                    }

                    if (
                        hasProposalConflict({
                            proposals: generatedSchedules,
                            facultyId: faculty.id,
                            sectionIds,
                            roomId: room.id,
                            day,
                            startTime,
                            endTime
                        })
                    ) {
                        continue;
                    }

                    return {
                        room,
                        day,
                        startTime,
                        endTime
                    };
                }
            }
        }
    }

    return null;
};


// ============================================================
// FIND ELIGIBLE FACULTY
// ============================================================

const findEligibleFaculty = (
    faculties,
    course,
    sections,
    existingSchedules,
    generatedSchedules
) => {
    let eligibleFaculty = faculties.filter(
        (faculty) =>
            isFacultyEligibleForSections(
                faculty,
                course,
                sections
            )
    );

    // Fallback for MAJOR courses when no faculty is assigned to the section's
    // specific program: allow any FACULTY in the same department.
    if (eligibleFaculty.length === 0 && course.category === "MAJOR") {
        eligibleFaculty = faculties.filter(
            (faculty) =>
                faculty.role === "FACULTY" &&
                normalizeDepartment(course.department) &&
                normalizeDepartment(faculty.department) ===
                normalizeDepartment(course.department)
        );
    }

    return sortFacultyBySchedulingPriority(
        eligibleFaculty,
        existingSchedules,
        generatedSchedules
    );
};


// ============================================================
// CHECK PART-TIME FACULTY
// ============================================================

/*
 * Determines whether a course has at least one
 * eligible PART_TIME faculty member.
 *
 * This is used to prioritize the COURSE itself,
 * not just the faculty member.
 */

const hasPartTimeFaculty = (
    faculties,
    course,
    section
) => {
    return faculties.some(
        (faculty) =>
            faculty.classification === "PART_TIME" &&
            isFacultyEligible(faculty, course, section)
    );
};



// ============================================================
// COURSE SCHEDULING PRIORITY
// ============================================================

/*
 * PART_TIME-CONSTRAINED courses are scheduled first.
 *
 * Priority:
 *
 *     1. Courses with PART_TIME faculty
 *     2. Courses without PART_TIME faculty
 *
 * Original order is preserved when both courses have
 * the same priority.
 */
const sortCoursesBySchedulingPriority = (
    courseEntries,
    faculties
) => {

    return courseEntries
        .map(
            (entry, index) => ({

                ...entry,

                hasPartTimeFaculty:
                    hasPartTimeFaculty(
                        faculties,
                        entry.course,
                        entry.section
                    ),

                originalIndex:
                    index

            })
        )
        .sort(
            (a, b) => {

                if (
                    a.hasPartTimeFaculty &&
                    !b.hasPartTimeFaculty
                ) {

                    return -1;

                }


                if (
                    !a.hasPartTimeFaculty &&
                    b.hasPartTimeFaculty
                ) {

                    return 1;

                }


                return (
                    a.originalIndex -
                    b.originalIndex
                );

            }
        );

};


// ============================================================
// FIND ELIGIBLE ROOMS
// ============================================================

const findEligibleRooms = (
    rooms,
    componentType
) => {

    return rooms.filter(
        (room) =>
            isRoomEligible(
                room,
                componentType
            )
    );

};


// ============================================================
// GENERATE COMPONENT
// ============================================================

const generateComponentSchedule = ({
    sections,
    course,
    component,
    faculties,
    rooms,
    existingSchedules,
    generatedSchedules,
    assignedFacultyId = null,
    blockWednesdayEvent = true
}) => {

    const durationMinutes = getRequiredMinutes(
        component.hours
    );

    const primarySection = sections[0];

    const sectionIds = sections.map(
        (section) => Number(section.id)
    );

    // --------------------------------------------------------
    // FACULTY
    // --------------------------------------------------------

    let facultyCandidates = findEligibleFaculty(
        faculties,
        course,
        sections,
        existingSchedules,
        generatedSchedules
    );

    if (assignedFacultyId !== null) {
        facultyCandidates = facultyCandidates.filter(
            (faculty) =>
                Number(faculty.id) === Number(assignedFacultyId)
        );

        if (facultyCandidates.length === 0) {
            return {
                success: false,
                reason:
                    "The faculty member assigned to the other component is not eligible for this subject and section group."
            };
        }
    }

    // --------------------------------------------------------
    // ROOMS
    // --------------------------------------------------------

    const roomCandidates = findEligibleRooms(
        rooms,
        component.type
    );

    // --------------------------------------------------------
    // NO FACULTY
    // --------------------------------------------------------

    if (facultyCandidates.length === 0) {
        return {
            success: false,
            reason: course.department
                ? `No eligible ${course.department} faculty is available for this subject.`
                : "Course has no department assigned, so no faculty can be assigned."
        };
    }

    // --------------------------------------------------------
    // NO ROOM
    // --------------------------------------------------------

    if (roomCandidates.length === 0) {
        return {
            success: false,
            reason: component.type === "LABORATORY"
                ? "No READY laboratory room is available."
                : "No READY lecture room is available."
        };
    }

    // --------------------------------------------------------
    // SEARCH FOR FACULTY AND AVAILABLE SLOT
    // --------------------------------------------------------

    for (const faculty of facultyCandidates) {

        const slot = findEarliestAvailableComponentSlot({
            faculty,
            sections,
            roomCandidates,
            durationMinutes,
            existingSchedules,
            generatedSchedules,
            blockWednesdayEvent
        });

        if (!slot) {
            continue;
        }

        return {
            success: true,

            schedule: {
                courseId: course.id,
                facultyId: faculty.id,

                // First section is the primary section.
                sectionId: primarySection.id,

                // Includes the primary section and all merged sections.
                sectionIds,

                roomId: slot.room.id,

                semester:
                    primarySection.curriculum
                        .academicPeriod.semester,

                component: component.type,

                academicPeriodId:
                    primarySection.curriculum
                        .academicPeriod.id,

                day: slot.day,
                startTime: slot.startTime,
                endTime: slot.endTime,

                course: {
                    id: course.id,
                    code: course.code,
                    name: course.name
                },

                section: {
                    id: primarySection.id,
                    name: primarySection.name,
                    yearLevel: primarySection.yearLevel
                },

                sections: sections.map((section) => ({
                    id: section.id,
                    name: section.name,
                    yearLevel: section.yearLevel
                })),

                faculty: {
                    id: faculty.id,
                    name: faculty.name
                },

                room: {
                    id: slot.room.id,
                    name: slot.room.name,
                    classification: slot.room.classification
                }
            }
        };
    }

    return {
        success: false,
        reason:
            "No available time slot satisfies the faculty availability and room/section conflict requirements."
    };
};

// ============================================================
// GENERATE SECTION COURSE
// ============================================================

/*
 * Generates all components for one course.
 *
 * This is separated from generateSectionSchedules()
 * because courses are now processed globally by priority.
 */
const generateCourseSchedule = ({
    section,
    course,
    faculties,
    rooms,
    existingSchedules,
    generatedSchedules,
    allSections = [section],
    blockWednesdayEvent = true
}) => {

    const components = getCourseComponents(course);

    if (components.length === 0) {
        return [{
            courseId: course.id,
            courseCode: course.code,
            sectionId: section.id,
            success: false,
            reason: "Subject has no lecture or laboratory hours."
        }];
    }

    // --------------------------------------------------------
    // MANUAL LECTURE & LAB CHECK
    // --------------------------------------------------------

    // If a manual Lecture & Lab schedule already covers this
    // course and section, skip both generated components.
    //
    // getScheduleSectionIds() includes the primary section
    // and all merged sections.
    const hasManualCombinedSchedule = existingSchedules.some(
        (schedule) =>
            Number(schedule.courseId) === Number(course.id) &&
            schedule.component === "LECTURE_AND_LAB" &&
            sharesSection(schedule, [section.id])
    );

    if (hasManualCombinedSchedule) {
        return [];
    }

    const results = [];
    let assignedFacultyId = null;
    let componentGenerationFailed = false;

    const initialGeneratedCount = generatedSchedules.length;

    for (const component of components) {
        if (componentGenerationFailed) {
            results.push({
                courseId: course.id,
                courseCode: course.code,
                sectionId: section.id,
                component: component.type,
                success: false,
                reason:
                    "The other component could not be scheduled. Both Lecture and Laboratory must use the same faculty member."
            });

            continue;
        }
        const schedules = [...existingSchedules, ...generatedSchedules];

        const oppositeComponent =
            component.type === "LECTURE"
                ? "LABORATORY"
                : "LECTURE";

        // Find an existing merged schedule for the opposite component.
        const mergedSource = existingSchedules.find((schedule) => {
            const linkedSectionIds = getScheduleSectionIds(schedule);

            return (
                Number(schedule.courseId) === Number(course.id) &&
                schedule.component === oppositeComponent &&
                linkedSectionIds.length > 1 &&
                linkedSectionIds.includes(Number(section.id))
            );
        });

        let targetSections = [section];

        if (mergedSource) {
            const groupIds = getScheduleSectionIds(mergedSource);

            const groupSections = groupIds.map((sectionId) =>
                allSections.find(
                    (item) => Number(item.id) === Number(sectionId)
                )
            );

            if (groupSections.every(Boolean)) {
                const primarySection = groupSections.find(
                    (item) =>
                        Number(item.id) === Number(mergedSource.sectionId)
                );

                if (primarySection) {
                    targetSections = [
                        primarySection,
                        ...groupSections.filter(
                            (item) =>
                                Number(item.id) !== Number(primarySection.id)
                        ),
                    ];
                }
            }
        }

        const targetSectionIds = targetSections.map((item) =>
            Number(item.id)
        );

        // --------------------------------------------------------
        // ENFORCE THE SAME FACULTY FOR LECTURE AND LABORATORY
        // --------------------------------------------------------

        const componentFacultyIds = [
            ...new Set(
                schedules
                    .filter(
                        (schedule) =>
                            Number(schedule.courseId) === Number(course.id) &&
                            ["LECTURE", "LABORATORY"].includes(schedule.component) &&
                            sharesSection(schedule, targetSectionIds)
                    )
                    .map((schedule) => Number(schedule.facultyId))
            )
        ];

        if (componentFacultyIds.length > 1) {
            componentGenerationFailed = true;

            results.push({
                courseId: course.id,
                courseCode: course.code,
                sectionId: targetSections[0].id,
                sectionIds: targetSectionIds,
                component: component.type,
                success: false,
                reason:
                    "Lecture and Laboratory schedules for this subject are assigned to different faculty members. Resolve the existing assignments before generating."
            });

            continue;
        }

        if (componentFacultyIds.length === 1) {
            assignedFacultyId = componentFacultyIds[0];
        }

        // Check whether the component already exists for this group.
        const matchingSchedules = schedules.filter((schedule) => {
            if (
                Number(schedule.courseId) !== Number(course.id) ||
                schedule.component !== component.type
            ) {
                return false;
            }

            return sharesSection(schedule, targetSectionIds);
        });

        // No schedule exists for this component and group.
        if (matchingSchedules.length === 0) {
            const result = generateComponentSchedule({
                sections: targetSections,
                course,
                component,
                faculties,
                rooms,
                existingSchedules,
                generatedSchedules,
                assignedFacultyId,
                blockWednesdayEvent,
            });

            if (!result.success) {
                componentGenerationFailed = true;

                results.push({
                    courseId: course.id,
                    courseCode: course.code,
                    sectionId: targetSections[0].id,
                    sectionIds: targetSectionIds,
                    component: component.type,
                    success: false,
                    reason: result.reason,
                });

                continue;
            }

            assignedFacultyId = Number(result.schedule.facultyId);

            generatedSchedules.push(result.schedule);

            results.push({
                courseId: course.id,
                courseCode: course.code,
                sectionId: result.schedule.sectionId,
                sectionIds: result.schedule.sectionIds,
                component: component.type,
                success: true,
            });

            continue;
        }

        // Check whether an existing schedule already covers the entire group.
        const completeSchedule = matchingSchedules.find((schedule) => {
            const linkedIds = getScheduleSectionIds(schedule);

            return targetSectionIds.every((id) => linkedIds.includes(id));
        });

        if (completeSchedule) {
            assignedFacultyId = Number(completeSchedule.facultyId);
            continue;
        }

        // Find a single existing schedule that can be extended.
        if (matchingSchedules.length === 1) {
            const existingSchedule = matchingSchedules[0];
            const existingSectionIds = getScheduleSectionIds(existingSchedule);

            const canExtend = existingSectionIds.every((id) =>
                targetSectionIds.includes(id)
            );

            if (canExtend) {
                const sectionIdsToAdd = targetSectionIds.filter(
                    (id) => !existingSectionIds.includes(id)
                );

                const primaryTargetSection =
                    targetSections.find(
                        (item) =>
                            Number(item.id) === Number(existingSchedule.sectionId)
                    ) || targetSections[0];

                const matchedFaculty = faculties.find(
                    (item) =>
                        Number(item.id) === Number(existingSchedule.facultyId)
                );

                const matchedRoom = rooms.find(
                    (item) =>
                        Number(item.id) === Number(existingSchedule.roomId)
                );

                const extensionProposal = {
                    action: "EXTEND_EXISTING",
                    existingScheduleId: existingSchedule.id,
                    courseId: course.id,
                    facultyId: existingSchedule.facultyId,
                    sectionId: existingSchedule.sectionId,
                    sectionIds: targetSectionIds,
                    sectionIdsToAdd,
                    roomId: existingSchedule.roomId,
                    semester: existingSchedule.semester,
                    component: component.type,
                    day: existingSchedule.day,
                    startTime: existingSchedule.startTime,
                    endTime: existingSchedule.endTime,
                    academicPeriodId: existingSchedule.academicPeriodId,
                    course: {
                        id: course.id,
                        code: course.code,
                        name: course.name
                    },
                    section: primaryTargetSection
                        ? {
                            id: primaryTargetSection.id,
                            name: primaryTargetSection.name,
                            yearLevel: primaryTargetSection.yearLevel
                        }
                        : null,
                    sections: targetSections.map((item) => ({
                        id: item.id,
                        name: item.name,
                        yearLevel: item.yearLevel
                    })),
                    faculty: matchedFaculty
                        ? {
                            id: matchedFaculty.id,
                            name: matchedFaculty.name
                        }
                        : null,
                    room: matchedRoom
                        ? {
                            id: matchedRoom.id,
                            name: matchedRoom.name,
                            classification: matchedRoom.classification
                        }
                        : null,
                };

                assignedFacultyId = Number(existingSchedule.facultyId);

                generatedSchedules.push(extensionProposal);

                results.push({
                    courseId: course.id,
                    courseCode: course.code,
                    sectionId: existingSchedule.sectionId,
                    sectionIds: targetSectionIds,
                    component: component.type,
                    success: true,
                    action: "EXTEND_EXISTING",
                    existingScheduleId: existingSchedule.id,
                });

                continue;
            }
        }

        componentGenerationFailed = true;

        results.push({
            courseId: course.id,
            courseCode: course.code,
            sectionId: targetSections[0].id,
            sectionIds: targetSectionIds,
            component: component.type,
            success: false,
            reason:
                "Multiple or incompatible existing schedules prevent merging this component.",
        });
    }

    if (componentGenerationFailed) {
        const failureReason =
            results.find((result) => !result.success)?.reason;

        generatedSchedules.splice(initialGeneratedCount);

        const multiComponentSuffix =
            components.length > 1
                ? " Both Lecture and Laboratory must use the same faculty member. Any partial generated proposals have been discarded."
                : "";

        return [
            {
                courseId: course.id,
                courseCode: course.code,
                sectionId: section.id,
                success: false,
                reason:
                    `${failureReason || "The subject could not be fully scheduled."}${multiComponentSuffix}`
            }
        ];
    }

    return results;
};


// ============================================================
// BUILD COURSE ENTRIES
// ============================================================

/*
 * Converts all curriculum subjects from all sections into
 * one scheduling queue.
 *
 * PART_TIME-constrained courses are processed first.
 */
const buildCourseEntries = (
    sections,
    semester
) => {

    const courseEntries = [];


    for (
        const section
        of sections
    ) {

        const allCurriculumCourses =
            Array.isArray(
                section.curriculum
                    ?.curriculumCourses
            )

                ? section.curriculum
                    .curriculumCourses

                : [];


        const curriculumCourses =
            allCurriculumCourses.filter(
                (item) => {

                    return (

                        item.semester ===
                        semester &&

                        Number(item.yearLevel) ===
                        Number(
                            section.yearLevel
                        )

                    );

                }
            );


        for (
            const curriculumCourse
            of curriculumCourses
        ) {

            courseEntries.push({

                section,

                curriculumCourse,

                course:
                    curriculumCourse.course

            });

        }

    }


    return courseEntries;

};


// ============================================================
// GENERATE SECTION SCHEDULES
// ============================================================

/*
 * Kept as a helper for compatibility.
 *
 * Courses are now globally prioritized by
 * generateSchedules(), so this function is no longer
 * responsible for deciding the overall course order.
 */
const generateSectionSchedules = ({
    section,
    faculties,
    rooms,
    existingSchedules,
    generatedSchedules,
    semester
}) => {

    const allCurriculumCourses =
        Array.isArray(
            section.curriculum
                ?.curriculumCourses
        )

            ? section.curriculum
                .curriculumCourses

            : [];


    const curriculumCourses =
        allCurriculumCourses.filter(
            (item) => {

                return (

                    item.semester ===
                    semester &&

                    Number(item.yearLevel) ===
                    Number(
                        section.yearLevel
                    )

                );

            }
        );


    if (
        curriculumCourses.length === 0
    ) {

        return [

            {

                courseId: null,

                courseCode: null,

                sectionId:
                    section.id,

                success: false,

                reason:
                    `No curriculum subjects are assigned to ${section.name} for ${semester} semester at year level ${section.yearLevel}.`

            }

        ];

    }


    const results = [];


    for (
        const curriculumCourse
        of curriculumCourses
    ) {

        const course =
            curriculumCourse.course;


        if (!course) {

            results.push({

                courseId:
                    curriculumCourse.courseId,

                courseCode:
                    null,

                sectionId:
                    section.id,

                success: false,

                reason:
                    "Curriculum subject references a missing course."

            });

            continue;

        }


        // ====================================================
        // COURSE STATUS
        // ====================================================

        if (
            course.status !== "ACTIVE"
        ) {

            results.push({

                courseId:
                    course.id,

                courseCode:
                    course.code,

                sectionId:
                    section.id,

                success: false,

                reason:
                    `Course ${course.code} is archived or inactive.`

            });

            continue;

        }


        // ====================================================
        // COURSE DEPARTMENT
        // ====================================================

        if (
            !course.department
        ) {

            results.push({

                courseId:
                    course.id,

                courseCode:
                    course.code,

                sectionId:
                    section.id,

                success: false,

                reason:
                    `Course ${course.code} has no department assigned. Faculty cannot be automatically assigned.`

            });

            continue;

        }


        const courseResults =
            generateCourseSchedule({

                section,

                course,

                faculties,

                rooms,

                existingSchedules,

                generatedSchedules

            });


        results.push(
            ...courseResults
        );

    }


    return results;

};


// ============================================================
// LOAD FACULTY
// ============================================================

const loadFaculty = async () => {

    return prisma.user.findMany({

        where: {

            role: "FACULTY"

        },

        include: {

            availabilities: true

        }

    });

};


// ============================================================
// LOAD ROOMS
// ============================================================

const loadRooms = async () => {

    return prisma.room.findMany({

        where: {

            status: "READY"

        },

        include: {

            building: true

        }

    });

};


// ============================================================
// LOAD EXISTING SCHEDULES
// ============================================================

const loadExistingSchedules = async (
    academicPeriodId
) => {
    return prisma.schedule.findMany({
        where: {
            academicPeriodId
        },
        include: {
            mergedSections: {
                select: {
                    sectionId: true,
                },
            },
        },
    });
};


// ============================================================
// MAIN GENERATOR
// ============================================================

/*
 * IMPORTANT:
 *
 * Keep the original function signature:
 *
 * generateSchedules(programId, semester)
 *
 * The controller already calls the generator this way.
 */

const generateSchedules = async (
    programId,
    semester
) => {

    const numericProgramId =
        Number(programId);


    // ========================================================
    // PROGRAM
    // ========================================================

    const program =
        await prisma.program.findUnique({

            where: {

                id:
                    numericProgramId

            }

        });


    if (!program) {

        throw new Error(
            "Program not found."
        );

    }


    if (
        program.status !== "ACTIVE"
    ) {

        throw new Error(
            "The selected program is archived."
        );

    }


    // ========================================================
    // ACADEMIC PERIOD
    // ========================================================

    const academicPeriod =
        await getActiveAcademicPeriod(
            semester
        );


    // ========================================================
    // CHECK ACTIVE SECTIONS
    // ========================================================

    const activeSectionCount =
        await prisma.section.count({

            where: {

                programId:
                    numericProgramId,

                status:
                    "ACTIVE"

            }

        });


    if (
        activeSectionCount === 0
    ) {

        throw new Error(
            "No active sections found for the selected program."
        );

    }


    // ========================================================
    // LOAD SECTIONS
    // ========================================================

    // Load the selected program's active sections first.
    const sections = await prisma.section.findMany({
        where: {
            programId: numericProgramId,
            status: "ACTIVE",
            curriculum: {
                academicPeriodId: academicPeriod.id,
                academicPeriod: {
                    status: "ACTIVE"
                }
            }
        },
        include: {
            program: true,
            curriculum: {
                include: {
                    academicPeriod: true,
                    curriculumCourses: {
                        include: {
                            course: true
                        }
                    }
                }
            }
        },
        orderBy: [
            { yearLevel: "asc" },
            { name: "asc" }
        ]
    });


    if (
        sections.length === 0
    ) {

        throw new Error(
            `No active sections for this program are linked to the active ${academicPeriod.schoolYear} ${semester} academic period.`
        );

    }

    // Load all active sections in the same academic period.
    // This allows merged schedules to include sections from
    // other programs without generating their unrelated courses.
    const allSections = await prisma.section.findMany({
        where: {
            status: "ACTIVE",
            curriculum: {
                academicPeriodId: academicPeriod.id,
                academicPeriod: {
                    status: "ACTIVE"
                }
            }
        },
        include: {
            program: true,
            curriculum: {
                include: {
                    academicPeriod: true,
                    curriculumCourses: {
                        include: {
                            course: true
                        }
                    }
                }
            }
        }
    });


    // ========================================================
    // LOAD RESOURCES
    // ========================================================

    const faculties =
        await loadFaculty();

    console.table(
        faculties.map((faculty) => ({
            name: faculty.name,
            role: faculty.role,
            department: faculty.department,
            programId: faculty.programId,
            classification: faculty.classification
        }))
    );


    const rooms =
        await loadRooms();


    const existingSchedules =
        await loadExistingSchedules(
            academicPeriod.id
        );

    const systemSettings = await prisma.systemSettings.findUnique({
        where: {
            id: 1,
        },
        select: {
            blockWednesdayEvent: true,
        },
    });

    const blockWednesdayEvent =
        systemSettings?.blockWednesdayEvent ?? true;


    // ========================================================
    // GENERATION STATE
    // ========================================================

    const generatedSchedules = [];

    const failed = [];


    // ========================================================
    // BUILD GLOBAL COURSE QUEUE
    // ========================================================

    /*
     * The generator builds ONE queue containing every
     * subject from every section.
     *
     * PART_TIME-constrained subjects are processed first.
     */

    const courseEntries =
        buildCourseEntries(
            sections,
            semester
        );

    console.table(
        courseEntries.map(({ course }) => ({
            code: course?.code,
            category: course?.category,
            department: course?.department
        }))
    );


    const prioritizedCourseEntries =
        sortCoursesBySchedulingPriority(
            courseEntries,
            faculties
        );


    // ========================================================
    // PROCESS GLOBAL COURSE QUEUE
    // ========================================================

    for (
        const entry
        of prioritizedCourseEntries
    ) {

        const {
            section,
            course
        } = entry;


        // ====================================================
        // MISSING COURSE
        // ====================================================

        if (!course) {

            failed.push({

                courseId:
                    entry.curriculumCourse
                        .courseId,

                courseCode:
                    null,

                sectionId:
                    section.id,

                success: false,

                reason:
                    "Curriculum subject references a missing course."

            });

            continue;

        }


        // ====================================================
        // COURSE STATUS
        // ====================================================

        if (
            course.status !== "ACTIVE"
        ) {

            failed.push({

                courseId:
                    course.id,

                courseCode:
                    course.code,

                sectionId:
                    section.id,

                success: false,

                reason:
                    `Course ${course.code} is archived or inactive.`

            });

            continue;

        }


        // ====================================================
        // COURSE DEPARTMENT
        // ====================================================

        if (
            !course.department
        ) {

            failed.push({

                courseId:
                    course.id,

                courseCode:
                    course.code,

                sectionId:
                    section.id,

                success: false,

                reason:
                    `Course ${course.code} has no department assigned. Faculty cannot be automatically assigned.`

            });

            continue;

        }


        // ====================================================
        // GENERATE COURSE
        // ====================================================

        const results =
            generateCourseSchedule({

                section,

                course,

                faculties,

                rooms,

                existingSchedules,

                generatedSchedules,

                allSections,

                blockWednesdayEvent


            });

        for (
            const result of results
        ) {

            if (
                !result.success
            ) {

                failed.push(
                    result
                );

            }

        }

    }


    // ========================================================
    // RETURN RESULT
    // ========================================================

    return {

        programId:
            numericProgramId,

        semester,

        academicPeriod: {

            id:
                academicPeriod.id,

            schoolYear:
                academicPeriod.schoolYear,

            semester:
                academicPeriod.semester,

            remarks:
                academicPeriod.remarks,

            status:
                academicPeriod.status

        },

        summary: {

            sectionsProcessed:
                sections.length,

            schedulesGenerated:
                generatedSchedules.length,

            failed:
                failed.length

        },

        generated:
            generatedSchedules,

        failed

    };

};


// ============================================================
// EXPORT
// ============================================================

module.exports = {

    generateSchedules

};