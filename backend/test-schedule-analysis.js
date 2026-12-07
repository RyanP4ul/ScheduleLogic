
const { analyzeSchedules } = require("./src/services/scheduleAnalysisService.js");

const schedules = [
    // Pair 1: Faculty overlap
    {
        id: "schedule-1",
        day: "MONDAY",
        startTime: "08:00",
        endTime: "09:30",
        facultyId: "faculty-1",
        roomId: "room-1",
        sectionId: "section-1",
        faculty: { id: "faculty-1", name: "Faculty A" },
        room: { id: "room-1", name: "Room 101" },
        section: { id: "section-1", name: "BSIT-1A" },
    },
    {
        id: "schedule-2",
        day: "MONDAY",
        startTime: "09:00",
        endTime: "10:00",
        facultyId: "faculty-1",
        roomId: "room-2",
        sectionId: "section-2",
        faculty: { id: "faculty-1", name: "Faculty A" },
        room: { id: "room-2", name: "Room 102" },
        section: { id: "section-2", name: "BSIT-1B" },
    },

    // Pair 2: Room overlap
    {
        id: "schedule-3",
        day: "MONDAY",
        startTime: "10:30",
        endTime: "11:30",
        facultyId: "faculty-2",
        roomId: "room-3",
        sectionId: "section-3",
        faculty: { id: "faculty-2", name: "Faculty B" },
        room: { id: "room-3", name: "Room 103" },
        section: { id: "section-3", name: "BSCS-1A" },
    },
    {
        id: "schedule-4",
        day: "MONDAY",
        startTime: "11:00",
        endTime: "12:00",
        facultyId: "faculty-3",
        roomId: "room-3",
        sectionId: "section-4",
        faculty: { id: "faculty-3", name: "Faculty C" },
        room: { id: "room-3", name: "Room 103" },
        section: { id: "section-4", name: "BSCS-1B" },
    },

    // Pair 3: Section overlap
    {
        id: "schedule-5",
        day: "MONDAY",
        startTime: "13:00",
        endTime: "14:00",
        facultyId: "faculty-4",
        roomId: "room-4",
        sectionId: "section-5",
        faculty: { id: "faculty-4", name: "Faculty D" },
        room: { id: "room-4", name: "Room 104" },
        section: { id: "section-5", name: "BSIT-2A" },
    },
    {
        id: "schedule-6",
        day: "MONDAY",
        startTime: "13:30",
        endTime: "14:30",
        facultyId: "faculty-5",
        roomId: "room-5",
        sectionId: "section-5",
        faculty: { id: "faculty-5", name: "Faculty E" },
        room: { id: "room-5", name: "Room 105" },
        section: { id: "section-5", name: "BSIT-2A" },
    },
];

const users = [
    { id: "faculty-1", name: "Faculty A", role: "FACULTY", classification: "FULL_TIME" },
    { id: "faculty-2", name: "Faculty B", role: "FACULTY", classification: "FULL_TIME" },
    { id: "faculty-3", name: "Faculty C", role: "FACULTY", classification: "PART_TIME" },
    { id: "faculty-4", name: "Faculty D", role: "FACULTY", classification: "FULL_TIME" },
    { id: "faculty-5", name: "Faculty E", role: "FACULTY", classification: "PART_TIME" },
];

const sections = [
    { id: "section-1", name: "BSIT-1A", status: "ACTIVE" },
    { id: "section-2", name: "BSIT-1B", status: "ACTIVE" },
    { id: "section-3", name: "BSCS-1A", status: "ACTIVE" },
    { id: "section-4", name: "BSCS-1B", status: "ACTIVE" },
    { id: "section-5", name: "BSIT-2A", status: "ACTIVE" },
];

const rooms = [
    { id: "room-1", name: "Room 101", status: "AVAILABLE" },
    { id: "room-2", name: "Room 102", status: "AVAILABLE" },
    { id: "room-3", name: "Room 103", status: "AVAILABLE" },
    { id: "room-4", name: "Room 104", status: "AVAILABLE" },
    { id: "room-5", name: "Room 105", status: "AVAILABLE" },
];

const result = analyzeSchedules({
    schedules,
    rooms,
    users,
    sections,
});

console.log(JSON.stringify(result, null, 2));

const expectedTypes = [
    "FACULTY_OVERLAP",
    "ROOM_OVERLAP",
    "SECTION_OVERLAP",
];

let failed = false;

for (const type of expectedTypes) {
    const found = result.conflicts.some(
        (conflict) => conflict.type === type
    );

    console.log(
        `${found ? "PASS" : "FAIL"}: ${type}`
    );

    if (!found) {
        failed = true;
    }
}

if (failed) {
    console.error("Some conflict detection tests failed.");
    process.exitCode = 1;
} else {
    console.log("All three conflict detection tests passed!");
}