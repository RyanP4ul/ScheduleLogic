// ============================================================
// SCHEDULE ANALYSIS SERVICE
// ============================================================

const timeToMinutes = (time) => {
    if (!time || typeof time !== "string") {
        return 0;
    }

    const [hours, minutes] = time.split(":").map(Number);

    return hours * 60 + minutes;
};

const timesOverlap = (startA, endA, startB, endB) => {
    return (
        timeToMinutes(startA) < timeToMinutes(endB) &&
        timeToMinutes(endA) > timeToMinutes(startB)
    );
};

// ============================================================
// ANALYZE SCHEDULES
// ============================================================

const analyzeSchedules = ({
    schedules = [],
    rooms = [],
    users = [],
    sections = [],
}) => {
    const conflicts = [];
    const roomWarnings = [];

    // ========================================================
    // SCHEDULE CONFLICTS
    // ========================================================

    for (let i = 0; i < schedules.length; i++) {
        for (let j = i + 1; j < schedules.length; j++) {
            const first = schedules[i];
            const second = schedules[j];

            if (first.day !== second.day) {
                continue;
            }

            if (
                !timesOverlap(
                    first.startTime,
                    first.endTime,
                    second.startTime,
                    second.endTime
                )
            ) {
                continue;
            }

            // ------------------------------------------------
            // FACULTY CONFLICT
            // ------------------------------------------------

            if (
                first.facultyId &&
                second.facultyId &&
                first.facultyId === second.facultyId
            ) {
                conflicts.push({
                    type: "FACULTY_OVERLAP",
                    scheduleIds: [first.id, second.id],
                    day: first.day,
                    startTime:
                        first.startTime < second.startTime
                            ? first.startTime
                            : second.startTime,
                    endTime:
                        first.endTime > second.endTime
                            ? first.endTime
                            : second.endTime,
                    faculty:
                        first.faculty?.name ||
                        second.faculty?.name ||
                        "Unknown Faculty",
                    message:
                        "A faculty member is assigned to overlapping schedules.",
                });
            }

            // ------------------------------------------------
            // ROOM CONFLICT
            // ------------------------------------------------

            if (
                first.roomId &&
                second.roomId &&
                first.roomId === second.roomId
            ) {
                conflicts.push({
                    type: "ROOM_OVERLAP",
                    scheduleIds: [first.id, second.id],
                    day: first.day,
                    startTime:
                        first.startTime < second.startTime
                            ? first.startTime
                            : second.startTime,
                    endTime:
                        first.endTime > second.endTime
                            ? first.endTime
                            : second.endTime,
                    room:
                        first.room?.code ||
                        first.room?.name ||
                        "Unknown Room",
                    message:
                        "A room is assigned to overlapping schedules.",
                });
            }

            // ------------------------------------------------
            // SECTION CONFLICT
            // ------------------------------------------------

            if (
                first.sectionId &&
                second.sectionId &&
                first.sectionId === second.sectionId
            ) {
                conflicts.push({
                    type: "SECTION_OVERLAP",
                    scheduleIds: [first.id, second.id],
                    day: first.day,
                    startTime:
                        first.startTime < second.startTime
                            ? first.startTime
                            : second.startTime,
                    endTime:
                        first.endTime > second.endTime
                            ? first.endTime
                            : second.endTime,
                    section:
                        first.section?.name ||
                        "Unknown Section",
                    message:
                        "A section is assigned to overlapping schedules.",
                });
            }
        }
    }

    // ========================================================
    // ROOM WARNINGS
    // ========================================================

    const maintenanceRooms = rooms.filter(
        (room) => room.status === "MAINTENANCE"
    );

    maintenanceRooms.forEach((room) => {
        roomWarnings.push({
            type: "ROOM_MAINTENANCE",
            roomId: room.id,
            room:
                room.name ||
                "Unknown Room",
            message: "This room is currently under maintenance.",
        });
    });

    // ========================================================
    // FACULTY WORKLOAD
    // ========================================================

    const faculty = users.filter(
        (user) => user.role === "FACULTY"
    );

    const facultyWorkload = faculty.map((member) => {
        const assignedSchedules = schedules.filter(
            (schedule) =>
                schedule.facultyId === member.id
        );

        const totalMinutes = assignedSchedules.reduce(
            (total, schedule) => {
                const duration =
                    timeToMinutes(schedule.endTime) -
                    timeToMinutes(schedule.startTime);

                return total + Math.max(duration, 0);
            },
            0
        );

        return {
            facultyId: member.id,
            name: member.name,
            classification: member.classification,
            scheduleCount: assignedSchedules.length,
            totalMinutes,
            totalHours: totalMinutes / 60,
        };
    });

    // ========================================================
    // SUMMARY
    // ========================================================

    return {
        summary: {
            totalSchedules: schedules.length,
            facultyCount: faculty.length,
            activeSections: sections.filter(
                (section) =>
                    !section.status ||
                    section.status === "ACTIVE"
            ).length,
            roomCount: rooms.length,
            conflictCount: conflicts.length,
            roomWarningCount: roomWarnings.length,
        },

        // Include actual schedule records for AI context.
        schedules,

        conflicts,

        roomWarnings,

        facultyWorkload,
    };
};

module.exports = {
    analyzeSchedules,
};