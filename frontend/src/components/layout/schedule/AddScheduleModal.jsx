import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

import {
    createSchedule,
    getSchedules
} from "../../../services/scheduleService";
import { getCourses } from "../../../services/courseService";
import { getFaculty } from "../../../services/facultyService";
import { getPrograms } from "../../../services/programService";
import { getSections } from "../../../services/sectionService";
import { getRooms } from "../../../services/roomService";
import { formatTime } from "../../../utils/timeFormatter";

// ============================================================
// DAYS
// ============================================================

const DAYS = [
    {
        value: "MONDAY",
        label: "Monday"
    },
    {
        value: "TUESDAY",
        label: "Tuesday"
    },
    {
        value: "WEDNESDAY",
        label: "Wednesday"
    },
    {
        value: "THURSDAY",
        label: "Thursday"
    },
    {
        value: "FRIDAY",
        label: "Friday"
    },
    {
        value: "SATURDAY",
        label: "Saturday"
    }
];

const SEMESTERS = [
    {
        value: "FIRST",
        label: "1st Semester"
    },
    {
        value: "SECOND",
        label: "2nd Semester"
    },
    {
        value: "SUMMER",
        label: "Summer"
    }
];

const formatSemester = (semester) => {
    if (semester === "FIRST") return "1st Semester";
    if (semester === "SECOND") return "2nd Semester";
    if (semester === "SUMMER") return "Summer";
    return semester || "";
};

// ============================================================
// HELPERS
// ============================================================

const timeToMinutes = (time) => {

    if (!time) {
        return null;
    }

    const [
        hours,
        minutes
    ] = time
        .split(":")
        .map(Number);

    return (
        hours * 60 +
        minutes
    );
};

const timesOverlap = (
    startA,
    endA,
    startB,
    endB
) => {

    const startAMinutes =
        timeToMinutes(startA);

    const endAMinutes =
        timeToMinutes(endA);

    const startBMinutes =
        timeToMinutes(startB);

    const endBMinutes =
        timeToMinutes(endB);

    return (
        startAMinutes < endBMinutes &&
        endAMinutes > startBMinutes
    );
};

const getFreeTimeSlots = (
    availability,
    existingSchedules,
    facultyId,
    day
) => {
    if (!availability) {
        return [];
    }

    const availabilityStart = timeToMinutes(availability.startTime);
    const availabilityEnd = timeToMinutes(availability.endTime);

    const occupiedSlots = existingSchedules
        .filter(
            (schedule) =>
                Number(schedule.facultyId ?? schedule.faculty?.id) === Number(facultyId) &&
                schedule.day === day
        )
        .map((schedule) => ({
            start: Math.max(
                availabilityStart,
                timeToMinutes(schedule.startTime)
            ),
            end: Math.min(
                availabilityEnd,
                timeToMinutes(schedule.endTime)
            )
        }))
        .filter((slot) => slot.start < slot.end)
        .sort((a, b) => a.start - b.start);

    // Merge overlapping occupied intervals.
    const mergedSlots = [];

    occupiedSlots.forEach((slot) => {
        const lastSlot = mergedSlots[mergedSlots.length - 1];

        if (lastSlot && slot.start <= lastSlot.end) {
            lastSlot.end = Math.max(lastSlot.end, slot.end);
        } else {
            mergedSlots.push({ ...slot });
        }
    });

    // Subtract occupied intervals from faculty availability.
    const freeSlots = [];
    let currentTime = availabilityStart;

    mergedSlots.forEach((slot) => {
        if (currentTime < slot.start) {
            freeSlots.push({
                start: currentTime,
                end: slot.start
            });
        }

        currentTime = Math.max(currentTime, slot.end);
    });

    if (currentTime < availabilityEnd) {
        freeSlots.push({
            start: currentTime,
            end: availabilityEnd
        });
    }

    return freeSlots;
};

const formatTimeSlot = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    return formatTime(
        `${String(hours).padStart(2, "0")}:${String(remainingMinutes).padStart(2, "0")}`,
        "12-hour"
    );
};

const formatDay = (day) => {

    if (!day) {
        return "";
    }

    return (
        day.charAt(0) +
        day.slice(1).toLowerCase()
    );
};


const getSectionAcademicPeriodId = (section) => {
    return Number(
        section.curriculum?.academicPeriod?.id ??
        section.academicPeriodId ??
        section.curriculum?.academicPeriodId
    );
};

const getSectionSemester = (section) => {
    return (
        section?.curriculum?.academicPeriod?.semester ??
        section?.academicPeriod?.semester ??
        ""
    );
};

const isSectionPeriodActive = (section) => {
    const periodStatus =
        section?.curriculum?.academicPeriod?.status ??
        section?.academicPeriod?.status;

    return !periodStatus || periodStatus === "ACTIVE";
};


// ============================================================
// COMPONENT
// ============================================================

function AddScheduleModal({
    onClose,
    onCreated,
    programHeadMode = false,
    assignedProgramId = null,
    initialSemester = ""
}) {

    // ========================================================
    // DATA
    // ========================================================

    const [programs, setPrograms] =
        useState([]);

    const [courses, setCourses] =
        useState([]);

    const [sections, setSections] =
        useState([]);

    const [schedules, setSchedules] =
        useState([]);

    const [faculty, setFaculty] =
        useState([]);

    const [rooms, setRooms] =
        useState([]);

    // ========================================================
    // LOADING
    // ========================================================

    const [loadingData, setLoadingData] =
        useState(true);

    const [loading, setLoading] =
        useState(false);

    const [subjectSearch, setSubjectSearch] = useState("");
    const [showSubjectDropdown, setShowSubjectDropdown] = useState(false);

    // ========================================================
    // FORM
    // ========================================================

    const [formData, setFormData] =
        useState({

            department: "",

            programId: "",

            semester: initialSemester || "",

            courseId: "",

            component: "LECTURE",

            sectionId: "",

            sectionIds: [],

            facultyId: "",

            roomId: "",

            day: "MONDAY",

            startTime: "",

            endTime: ""

        });

    const [facultySearch, setFacultySearch] = useState("");
    const [showFacultyDropdown, setShowFacultyDropdown] = useState(false);

    // ========================================================
    // ERROR
    // ========================================================

    const [error, setError] =
        useState("");

    // ========================================================
    // LOAD DATA
    // ========================================================

    useEffect(() => {

        const loadData = async () => {

            try {

                setLoadingData(true);

                const [
                    programData,
                    courseData,
                    sectionData,
                    facultyData,
                    roomData,
                    scheduleData
                ] = await Promise.all([
                    getPrograms(),
                    getCourses(),
                    getSections(),
                    getFaculty(),
                    getRooms(),
                    getSchedules()
                ]);

                setPrograms(
                    programData
                );

                setCourses(
                    courseData
                );

                setSections(
                    sectionData
                );

                setFaculty(
                    facultyData
                );

                setRooms(
                    roomData
                );

                setSchedules(
                    scheduleData
                );

                if (programHeadMode && assignedProgramId) {
                    const assignedProgram = programData.find(
                        (program) =>
                            Number(program.id) === Number(assignedProgramId)
                    );

                    setFormData((previous) => ({
                        ...previous,
                        department: assignedProgram?.department || "",
                        programId: String(assignedProgramId)
                    }));
                }

            } catch (error) {

                console.error(error);

                setError(
                    error.message ||
                    "Failed to load scheduling data."
                );

            } finally {

                setLoadingData(false);

            }

        };

        loadData();

    }, [
        programHeadMode,
        assignedProgramId
    ]);

    // ========================================================
    // HANDLE CHANGE
    // ========================================================

    const handleChange = (
        event
    ) => {

        const {
            name,
            value
        } = event.target;

        setFormData(
            (previous) => {

                const updated = {

                    ...previous,

                    [name]: value

                };

                // ------------------------------------------------
                // DEPARTMENT CHANGE
                // ------------------------------------------------

                if (name === "department") {
                    updated.programId = "";
                    updated.courseId = "";
                    updated.sectionId = "";
                    updated.sectionIds = [];
                    updated.facultyId = "";
                    updated.component = "";
                    updated.startTime = "";
                    updated.endTime = "";
                    updated.roomId = "";
                }

                // ------------------------------------------------
                // PROGRAM CHANGE
                // ------------------------------------------------

                if (name === "programId") {
                    updated.courseId = "";
                    updated.sectionId = "";
                    updated.sectionIds = [];
                    updated.facultyId = "";
                    updated.component = "";
                    updated.startTime = "";
                    updated.endTime = "";
                    updated.roomId = "";
                }

                // ------------------------------------------------
                // SEMESTER CHANGE
                // ------------------------------------------------

                if (name === "semester") {
                    updated.courseId = "";
                    updated.sectionId = "";
                    updated.sectionIds = [];
                    updated.facultyId = "";
                    updated.component = "";
                    updated.startTime = "";
                    updated.endTime = "";
                    updated.roomId = "";
                }

                // ------------------------------------------------
                // SUBJECT CHANGE
                // ------------------------------------------------

                if (name === "courseId") {
                    updated.facultyId = "";
                    updated.startTime = "";
                    updated.endTime = "";
                    updated.roomId = "";

                    const nextCourse = courses.find(
                        (course) => Number(course.id) === Number(value)
                    );

                    updated.component =
                        Number(nextCourse?.lectureHours) > 0
                            ? "LECTURE"
                            : Number(nextCourse?.laboratoryHours) > 0
                                ? "LABORATORY"
                                : "";
                }

                // ------------------------------------------------
                // COMPONENT CHANGE
                // ------------------------------------------------

                if (name === "component") {
                    updated.roomId = "";
                }

                // ------------------------------------------------
                // FACULTY CHANGE
                // ------------------------------------------------

                if (
                    name === "facultyId"
                ) {

                    updated.startTime =
                        "";

                    updated.endTime =
                        "";

                    updated.roomId =
                        "";

                }

                // ------------------------------------------------
                // DAY CHANGE
                // ------------------------------------------------

                if (
                    name === "day"
                ) {

                    updated.startTime =
                        "";

                    updated.endTime =
                        "";

                    updated.roomId =
                        "";

                }

                // ------------------------------------------------
                // TIME CHANGE
                // ------------------------------------------------
                //
                // We intentionally do NOT clear roomId here.
                //
                // The room dropdown will automatically update
                // and disable rooms that now conflict.
                // ------------------------------------------------

                return updated;

            }
        );

        if (
            name === "department" ||
            name === "programId" ||
            name === "semester"
        ) {
            setSubjectSearch("");
            setShowSubjectDropdown(false);
            setFacultySearch("");
            setShowFacultyDropdown(false);
        }

        setError("");

    };


    const handlePrimarySectionChange = (sectionId) => {
        const numericId = Number(sectionId);

        setFormData((previous) => ({
            ...previous,
            sectionId: sectionId,
            sectionIds: numericId ? [numericId] : [],
            courseId: "",
            facultyId: "",
            component: "",
            startTime: "",
            endTime: "",
            roomId: ""
        }));

        setSubjectSearch("");
        setShowSubjectDropdown(false);
        setFacultySearch("");
        setShowFacultyDropdown(false);
        setError("");
    };

    const handleAdditionalSectionToggle = (sectionId) => {
        const numericId = Number(sectionId);

        setFormData((previous) => {
            const isSelected =
                previous.sectionIds.includes(numericId);

            const updatedSectionIds = isSelected
                ? previous.sectionIds.filter(
                    (id) => id !== numericId
                )
                : [...previous.sectionIds, numericId];

            return {
                ...previous,
                sectionIds: updatedSectionIds,
                courseId: "",
                component: "",
                facultyId: "",
                startTime: "",
                endTime: "",
                roomId: ""
            };
        });

        setSubjectSearch("");
        setShowSubjectDropdown(false);
        setFacultySearch("");
        setShowFacultyDropdown(false);
        setError("");
    };


    // ============================================================
    // DEPARTMENTS
    // ============================================================

    const departments = [
        "Business Management",
        "Criminology",
        "General Education",
        "ICT and Engineering",
        "TMHM"
    ];


    // ============================================================
    // FILTER PROGRAMS BY DEPARTMENT
    // ============================================================

    const filteredPrograms = programs.filter(
        (program) =>
            program.department?.trim().toUpperCase() ===
            formData.department.trim().toUpperCase()
    );

    // ============================================================
    // SELECTED PROGRAM
    // ============================================================

    const selectedProgramId = Number(formData.programId);


    // ========================================================
    // PRIMARY SECTION OPTIONS
    // ========================================================

    const primarySections = sections.filter((section) => {
        if (section.status && section.status !== "ACTIVE") {
            return false;
        }

        if (!isSectionPeriodActive(section)) {
            return false;
        }

        if (
            formData.semester &&
            getSectionSemester(section) !== formData.semester
        ) {
            return false;
        }

        return (
            Number(section.programId) === selectedProgramId
        );
    });

    // ========================================================
    // SELECTED PRIMARY SECTION
    // ========================================================

    const selectedPrimarySection = sections.find(
        (section) =>
            Number(section.id) === Number(formData.sectionId)
    );

    // ========================================================
    // ADDITIONAL MERGE SECTION OPTIONS
    // ========================================================

    const mergeableSections = sections.filter((section) => {
        if (!selectedPrimarySection) {
            return false;
        }

        if (section.status && section.status !== "ACTIVE") {
            return false;
        }

        if (
            Number(section.id) ===
            Number(selectedPrimarySection.id)
        ) {
            return false;
        }

        // Program Heads cannot merge outside their program.
        if (
            programHeadMode &&
            Number(section.programId) !== Number(assignedProgramId)
        ) {
            return false;
        }

        const sameAcademicPeriod =
            getSectionAcademicPeriodId(section) ===
            getSectionAcademicPeriodId(selectedPrimarySection);

        const sameYearLevel =
            Number(section.yearLevel) ===
            Number(selectedPrimarySection.yearLevel);

        return sameAcademicPeriod && sameYearLevel;
    });

    // ========================================================
    // SELECTED SECTIONS
    // ========================================================

    const selectedSections = sections.filter((section) =>
        formData.sectionIds.includes(Number(section.id))
    );

    const activeAcademicPeriodId = selectedPrimarySection
        ? getSectionAcademicPeriodId(selectedPrimarySection)
        : null;

    const activeSemester =
        getSectionSemester(selectedPrimarySection) ||
        formData.semester ||
        "";

    const activePeriodSchedules = schedules.filter((schedule) => {
        if (activeAcademicPeriodId) {
            return (
                Number(schedule.academicPeriodId) ===
                activeAcademicPeriodId
            );
        }

        if (activeSemester) {
            return (
                (schedule.academicPeriod?.semester || schedule.semester) ===
                activeSemester
            );
        }

        return true;
    });

    // ========================================================
    // FILTER COURSES BY ALL SELECTED SECTIONS AND SEMESTER
    // ========================================================

    const filteredCourses = selectedSections.length > 0
        ? courses.filter((course) => {
            if (course.status && course.status !== "ACTIVE") {
                return false;
            }

            return selectedSections.every((section) => {
                const sectionCurriculumId = Number(
                    section.curriculum?.id ?? section.curriculumId
                );

                const targetSemester =
                    formData.semester ||
                    getSectionSemester(section);

                return course.curriculumCourses?.some((item) => {
                    const courseCurriculumId = Number(
                        item.curriculum?.id ?? item.curriculumId
                    );

                    const sameCurriculum =
                        courseCurriculumId === sectionCurriculumId;

                    const sameYearLevel =
                        item.yearLevel == null ||
                        Number(item.yearLevel) === Number(section.yearLevel);

                    const sameSemester =
                        !targetSemester ||
                        item.semester === targetSemester;

                    return sameCurriculum && sameYearLevel && sameSemester;
                });
            });
        })
        : [];

    // ========================================================
    // CHECK EXISTING COURSE COMPONENTS
    // ========================================================


    const isCourseFullyScheduled = (courseId) => {

        const course = courses.find(
            (item) => Number(item.id) === Number(courseId)
        );

        if (!course || selectedSections.length === 0) {
            return false;
        }

        const requiresLecture =
            Number(course.lectureHours) > 0;

        const requiresLaboratory =
            Number(course.laboratoryHours) > 0;

        return selectedSections.every((section) => {

            const sectionSchedules = schedules.filter((schedule) => {

                if (Number(schedule.courseId) !== Number(courseId)) {
                    return false;
                }

                if (
                    Number(schedule.academicPeriodId) !==
                    getSectionAcademicPeriodId(section)
                ) {
                    return false;
                }

                const coveredSectionIds = [
                    Number(schedule.sectionId),
                    ...(schedule.mergedSections || []).map(
                        (item) => Number(item.sectionId)
                    )
                ];

                return coveredSectionIds.includes(Number(section.id));

            });

            const hasLecture = sectionSchedules.some(
                (schedule) =>
                    schedule.component === "LECTURE" ||
                    schedule.component === "LECTURE_AND_LAB"
            );

            const hasLaboratory = sectionSchedules.some(
                (schedule) =>
                    schedule.component === "LABORATORY" ||
                    schedule.component === "LECTURE_AND_LAB"
            );

            const lectureComplete =
                !requiresLecture || hasLecture;

            const laboratoryComplete =
                !requiresLaboratory || hasLaboratory;

            return lectureComplete && laboratoryComplete;

        });

    };


    // ========================================================
    // SEARCH COURSES
    // ========================================================

    const searchedCourses = filteredCourses.filter((course) => {
        const searchValue = subjectSearch.toLowerCase().trim();

        return (
            course.code?.toLowerCase().includes(searchValue) ||
            course.name?.toLowerCase().includes(searchValue)
        );
    });

    // ========================================================
    // SELECTED COURSE
    // ========================================================

    const selectedCourse = courses.find(
        (course) =>
            Number(course.id) === Number(formData.courseId)
    );



    // ========================================================
    // ELIGIBLE FACULTY
    // ========================================================

    const selectedSectionProgramIds = sections
        .filter((section) =>
            formData.sectionIds.includes(Number(section.id))
        )
        .map((section) => Number(section.programId));

    const normalizeDepartment = (department) => {
        const normalized = department?.trim().toUpperCase();

        const aliases = {
            "GEN ED": "GENERAL EDUCATION",
            "ICT": "ICT AND ENGINEERING"
        };

        return aliases[normalized] || normalized;
    };

    const isFacultyEligible = (member) => {

        if (!selectedCourse?.department) {
            return false;
        }

        const departmentMatches =
            normalizeDepartment(member.department) ===
            normalizeDepartment(selectedCourse.department);

        if (!departmentMatches) {
            return false;
        }

        if (selectedCourse.category === "MAJOR") {
            return selectedSectionProgramIds.includes(
                Number(member.programId)
            );
        }

        return true;
    };

    const eligibleFaculty = faculty.filter(isFacultyEligible);

    const searchedFaculty = faculty.filter((member) => {
        const searchValue = facultySearch.toLowerCase().trim();

        return member.name?.toLowerCase().includes(searchValue);
    });

    const availableComponents = [
        ...(Number(selectedCourse?.lectureHours) > 0
            ? [{ value: "LECTURE", label: "Lecture" }]
            : []),

        ...(Number(selectedCourse?.laboratoryHours) > 0
            ? [{ value: "LABORATORY", label: "Laboratory" }]
            : []),

        ...(Number(selectedCourse?.lectureHours) > 0 &&
            Number(selectedCourse?.laboratoryHours) > 0
            ? [{
                value: "LECTURE_AND_LAB",
                label: "Lecture & Lab"
            }]
            : [])
    ];



    // ========================================================
    // SELECTED FACULTY
    // ========================================================

    const selectedFaculty =
        eligibleFaculty.find(
            (member) =>
                Number(member.id) ===
                Number(formData.facultyId)
        );

    // ========================================================
    // FACULTY AVAILABILITIES
    // ========================================================

    const facultyAvailabilities =
        selectedFaculty?.availabilities ||
        [];

    // ========================================================
    // SELECTED DAY AVAILABILITY
    // ========================================================

    const selectedAvailability =
        facultyAvailabilities.find(
            (availability) =>
                availability.day ===
                formData.day
        );

    const facultyFreeTimeSlots = selectedAvailability
        ? getFreeTimeSlots(
            selectedAvailability,
            activePeriodSchedules,
            formData.facultyId,
            formData.day
        )
        : [];

    // ========================================================
    // ROOM AVAILABILITY
    // ========================================================

    const isRoomUnavailable = (
        room
    ) => {

        if (
            !formData.day ||
            !formData.startTime ||
            !formData.endTime
        ) {

            return false;

        }

        if (
            !programHeadMode &&
            (activeAcademicPeriodId || activeSemester)
        ) {
            return activePeriodSchedules.some((schedule) => {
                if (
                    Number(schedule.roomId ?? schedule.room?.id) !==
                    Number(room.id)
                ) {
                    return false;
                }

                if (schedule.day !== formData.day) {
                    return false;
                }

                return timesOverlap(
                    formData.startTime,
                    formData.endTime,
                    schedule.startTime,
                    schedule.endTime
                );
            });
        }

        return room.schedules?.some(
            (schedule) => {

                if (
                    schedule.day !==
                    formData.day
                ) {

                    return false;

                }

                return timesOverlap(

                    formData.startTime,

                    formData.endTime,

                    schedule.startTime,

                    schedule.endTime

                );

            }
        );

    };

    // ========================================================
    // FILTER ROOMS BY COMPONENT
    // ========================================================


    const filteredRooms = rooms.filter((room) => {
        const expectedClassification =
            formData.component === "LABORATORY" ||
                formData.component === "LECTURE_AND_LAB"
                ? "COMPUTER_LAB"
                : "LECTURE_ROOM";

        return room.classification === expectedClassification;
    });


    // ========================================================
    // SELECTED ROOM
    // ========================================================

    const selectedRoom =
        rooms.find(
            (room) =>
                room.id ===
                Number(
                    formData.roomId
                )
        );

    // ========================================================
    // SELECTED ROOM AVAILABILITY
    // ========================================================

    const selectedRoomUnavailable =
        selectedRoom
            ? selectedRoom.status !== "READY" ||
            isRoomUnavailable(selectedRoom)
            : false;

    // ========================================================
    // CLEAR INVALID ROOM
    // ========================================================

    useEffect(() => {

        if (
            selectedRoomUnavailable
        ) {

            setFormData(
                (previous) => ({

                    ...previous,

                    roomId: ""

                })
            );

        }

    }, [
        selectedRoomUnavailable,
        formData.roomId
    ]);

    // ========================================================
    // SUBMIT
    // ========================================================

    const handleSubmit = async (
        event
    ) => {

        event.preventDefault();

        setError("");

        // ----------------------------------------------------
        // DEPARTMENT
        // ----------------------------------------------------

        if (!formData.department) {
            setError("Please select a department.");
            return;
        }

        // ----------------------------------------------------
        // PROGRAM
        // ----------------------------------------------------

        if (!formData.programId) {
            setError("Please select a program.");
            return;
        }

        // ----------------------------------------------------
        // COURSE
        // ----------------------------------------------------

        if (
            !formData.courseId
        ) {

            setError(
                "Please select a course."
            );

            return;

        }

        // ----------------------------------------------------
        // COURSE COMPONENT
        // ----------------------------------------------------

        if (
            !formData.component ||
            !availableComponents.some(
                (item) => item.value === formData.component
            )
        ) {
            setError(
                "Please select a valid course component."
            );

            return;
        }

        // ----------------------------------------------------
        // SECTION
        // ----------------------------------------------------

        if (
            !formData.sectionId ||
            formData.sectionIds.length === 0
        ) {
            setError(
                "Please select at least one section."
            );

            return;
        }

        // ----------------------------------------------------
        // FACULTY
        // ----------------------------------------------------

        if (
            !formData.facultyId
        ) {

            setError(
                "Please select a faculty member."
            );

            return;

        }

        // ----------------------------------------------------
        // FACULTY ELIGIBILITY
        // ----------------------------------------------------

        if (
            !eligibleFaculty.some(
                (member) =>
                    Number(member.id) ===
                    Number(formData.facultyId)
            )
        ) {
            setError(
                "Please select an eligible faculty member for this course and section."
            );

            return;
        }

        // ----------------------------------------------------
        // FACULTY AVAILABILITY
        // ----------------------------------------------------

        if (
            !selectedAvailability
        ) {

            setError(
                `Faculty is not available on ${formatDay(formData.day)}.`
            );

            return;

        }

        // ----------------------------------------------------
        // ROOM
        // ----------------------------------------------------

        if (
            !formData.roomId
        ) {

            setError(
                "Please select a room."
            );

            return;

        }

        // ----------------------------------------------------
        // TIME
        // ----------------------------------------------------

        if (
            !formData.startTime ||
            !formData.endTime
        ) {

            setError(
                "Please provide the schedule time."
            );

            return;

        }

        // ----------------------------------------------------
        // TIME ORDER
        // ----------------------------------------------------

        const requestedStart =
            timeToMinutes(
                formData.startTime
            );

        const requestedEnd =
            timeToMinutes(
                formData.endTime
            );

        if (
            requestedStart >=
            requestedEnd
        ) {

            setError(
                "End time must be later than start time."
            );

            return;

        }

        // ----------------------------------------------------
        // ROOM AVAILABILITY
        // ----------------------------------------------------

        if (
            selectedRoomUnavailable
        ) {

            setError(
                "The selected room is unavailable during this time."
            );

            return;

        }

        // ----------------------------------------------------
        // FACULTY AVAILABILITY TIME CHECK
        // ----------------------------------------------------

        const availableStart =
            timeToMinutes(
                selectedAvailability.startTime
            );

        const availableEnd =
            timeToMinutes(
                selectedAvailability.endTime
            );

        if (
            requestedStart <
            availableStart ||
            requestedEnd >
            availableEnd
        ) {

            setError(
                `Schedule must be within the faculty's availability (${formatTime(selectedAvailability.startTime, "12-hour")} - ${formatTime(selectedAvailability.endTime, "12-hour")}).`
            );

            return;

        }

        // ====================================================
        // CREATE SCHEDULE
        // ====================================================

        try {

            setLoading(true);

            const selectedSection = sections.find(
                (section) => Number(section.id) === Number(formData.sectionId)
            );

            const semester =
                selectedSection?.curriculum?.academicPeriod?.semester ??
                selectedSection?.academicPeriod?.semester;

            if (!semester) {
                throw new Error(
                    "Unable to determine the semester for the selected section."
                );
            }

            const schedulePayload = {
                courseId: Number(formData.courseId),
                component: formData.component,
                facultyId: Number(formData.facultyId),
                sectionId: Number(formData.sectionId),
                sectionIds: [...formData.sectionIds],
                roomId: Number(formData.roomId),
                semester,
                day: formData.day,
                startTime: formData.startTime,
                endTime: formData.endTime
            };

            const newSchedule = await createSchedule(schedulePayload);

            onCreated(newSchedule.schedule);

            onClose();

        } catch (error) {

            console.error(error);

            setError(
                error.message ||
                "Failed to create schedule."
            );

        } finally {

            setLoading(false);

        }

    };

    // ========================================================
    // MODAL
    // ========================================================

    const modal = (

        <div className="modal-overlay">

            <div className="schedule-modal">

                {/* =================================================
                    HEADER
                ================================================= */}

                <div className="modal-header">

                    <div>

                        <h2>
                            Add Schedule
                        </h2>

                        <p>
                            Create a new class schedule.
                        </p>

                    </div>

                    <button
                        type="button"
                        className="modal-close"
                        onClick={onClose}
                        disabled={loading}
                    >

                        <X size={24} />

                    </button>

                </div>

                {/* =================================================
                    FORM
                ================================================= */}

                <form
                    onSubmit={
                        handleSubmit
                    }
                >

                    <div className="modal-body">

                        {loadingData ? (

                            <div className="schedule-loading">

                                Loading scheduling data...

                            </div>

                        ) : (

                            <div className="schedule-form-grid">

                                {/* ---------------------------------
    DEPARTMENT
--------------------------------- */}

                                <div className="form-group">
                                    <label>DEPARTMENT</label>

                                    <select
                                        name="department"
                                        value={formData.department}
                                        onChange={handleChange}
                                        disabled={loading || programHeadMode}
                                    >
                                        <option value="">Select Department</option>

                                        {departments.map((department) => (
                                            <option key={department} value={department}>
                                                {department}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {/* ---------------------------------
                                    PROGRAM
                                --------------------------------- */}

                                <div className="form-group">
                                    <label>PROGRAM</label>

                                    <select
                                        name="programId"
                                        value={formData.programId}
                                        onChange={handleChange}
                                        disabled={
                                            loading ||
                                            !formData.department ||
                                            programHeadMode
                                        }
                                    >
                                        <option value="">Select Program</option>

                                        {filteredPrograms.map((program) => (
                                            <option key={program.id} value={program.id}>
                                                {program.code} - {program.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {/* ---------------------------------
                                    SEMESTER
                                --------------------------------- */}

                                <div className="form-group">

                                    <label htmlFor="add-schedule-semester">SEMESTER</label>

                                    <select
                                        id="add-schedule-semester"
                                        name="semester"
                                        value={formData.semester}
                                        onChange={handleChange}
                                        disabled={loading}
                                    >
                                        <option value="">All Active Semesters</option>

                                        {SEMESTERS.map((semesterOption) => (
                                            <option
                                                key={semesterOption.value}
                                                value={semesterOption.value}
                                            >
                                                {semesterOption.label}
                                            </option>
                                        ))}
                                    </select>

                                </div>

                                {/* ---------------------------------
                                    PRIMARY SECTION
                                --------------------------------- */}

                                <div className="form-group">

                                    <label htmlFor="add-schedule-primary-section">PRIMARY SECTION</label>

                                    <select
                                        id="add-schedule-primary-section"
                                        name="sectionId"
                                        value={formData.sectionId}
                                        onChange={(event) =>
                                            handlePrimarySectionChange(event.target.value)
                                        }
                                        disabled={loading || !formData.programId}
                                    >
                                        <option value="">Select Primary Section</option>

                                        {primarySections.map((section) => {
                                            const sectionSemesterLabel = formatSemester(
                                                getSectionSemester(section)
                                            );

                                            return (
                                                <option
                                                    key={section.id}
                                                    value={section.id}
                                                >
                                                    {section.name}
                                                    {sectionSemesterLabel
                                                        ? ` — ${sectionSemesterLabel}`
                                                        : ""}
                                                </option>
                                            );
                                        })}
                                    </select>

                                </div>

                                {/* ---------------------------------
                                    ADDITIONAL SECTIONS TO MERGE
                                --------------------------------- */}

                                {selectedPrimarySection && (

                                    <div className="form-group merged-section-group">

                                        <label>ADDITIONAL SECTIONS TO MERGE (OPTIONAL)</label>

                                        <p className="availability-hint">
                                            You can select compatible sections from other
                                            programs and departments.
                                        </p>

                                        <div className="section-selection-list">

                                            {mergeableSections.length === 0 ? (

                                                <div className="faculty-availability-empty">
                                                    No additional compatible sections found.
                                                </div>

                                            ) : (

                                                mergeableSections.map((section) => {

                                                    const sectionProgram = programs.find(
                                                        (program) =>
                                                            Number(program.id) ===
                                                            Number(section.programId)
                                                    );

                                                    return (

                                                        <label
                                                            key={section.id}
                                                            className="section-selection-item"
                                                        >

                                                            <input
                                                                type="checkbox"
                                                                checked={formData.sectionIds.includes(
                                                                    Number(section.id)
                                                                )}
                                                                onChange={() =>
                                                                    handleAdditionalSectionToggle(section.id)
                                                                }
                                                                disabled={loading}
                                                            />

                                                            <span>
                                                                <strong>{section.name}</strong>

                                                                <span className="availability-hint">
                                                                    {" "}• {sectionProgram?.code || "Unknown Program"}
                                                                    {" "}• {sectionProgram?.department || "Unknown Department"}
                                                                </span>
                                                            </span>

                                                        </label>

                                                    );

                                                })

                                            )}

                                        </div>

                                        <span className="availability-hint">
                                            {formData.sectionIds.length} section(s) selected,
                                            including the primary section.
                                        </span>

                                    </div>

                                )}

                                {/* ---------------------------------
                                    COURSE
                                --------------------------------- */}

                                <div className="form-group subject-search-group">

                                    <label>SUBJECT</label>

                                    <div className="subject-search-container">

                                        <input
                                            type="text"
                                            placeholder={
                                                !formData.programId
                                                    ? "Select Program First"
                                                    : formData.sectionIds.length === 0
                                                        ? "Select Section First"
                                                        : "Search subject code or name..."
                                            }
                                            value={subjectSearch}
                                            onChange={(event) => {
                                                setSubjectSearch(event.target.value);
                                                setShowSubjectDropdown(true);

                                                if (formData.courseId) {
                                                    handleChange({
                                                        target: {
                                                            name: "courseId",
                                                            value: ""
                                                        }
                                                    });
                                                }
                                            }}
                                            onFocus={() => {
                                                if (formData.sectionIds.length > 0) {
                                                    setShowSubjectDropdown(true);
                                                }
                                            }}
                                            disabled={
                                                loading ||
                                                !formData.programId ||
                                                formData.sectionIds.length === 0
                                            }
                                        />

                                        {showSubjectDropdown && formData.sectionIds.length > 0 && (

                                            <div className="subject-search-results">

                                                {searchedCourses.length === 0 ? (

                                                    <div className="subject-search-empty">
                                                        {activeSemester
                                                            ? `No ${formatSemester(activeSemester)} subjects found.`
                                                            : "No subjects found."}
                                                    </div>

                                                ) : (

                                                    searchedCourses.map((course) => {
                                                        const fullyScheduled = isCourseFullyScheduled(course.id);

                                                        return (
                                                            <button
                                                                key={course.id}
                                                                type="button"
                                                                className={`subject-search-option ${fullyScheduled ? "subject-unavailable" : ""}`}
                                                                onClick={() => {
                                                                    handleChange({
                                                                        target: {
                                                                            name: "courseId",
                                                                            value: String(course.id)
                                                                        }
                                                                    });

                                                                    setSubjectSearch(
                                                                        `${course.code} - ${course.name}`
                                                                    );

                                                                    setShowSubjectDropdown(false);
                                                                }}
                                                                disabled={loading || fullyScheduled}
                                                            >
                                                                <strong>{course.code}</strong>

                                                                <span>{course.name}</span>

                                                                {fullyScheduled && (
                                                                    <small>
                                                                        All required components already scheduled
                                                                    </small>
                                                                )}
                                                            </button>
                                                        );
                                                    })

                                                )}

                                            </div>

                                        )}

                                    </div>

                                    {selectedSections.length > 0 && activeSemester && (
                                        <span className="availability-hint">
                                            Showing {formatSemester(activeSemester)} subjects for the selected section(s).
                                        </span>
                                    )}

                                </div>

                                {/* ---------------------------------
    FACULTY
--------------------------------- */}

                                <div className="form-group faculty-search-group">

                                    <label>FACULTY</label>

                                    <div className="subject-search-container">

                                        <input
                                            type="text"
                                            placeholder={
                                                !selectedCourse
                                                    ? "Select Subject First"
                                                    : formData.sectionIds.length === 0
                                                        ? "Select Sections First"
                                                        : "Search faculty name..."
                                            }
                                            value={facultySearch}
                                            onChange={(event) => {
                                                setFacultySearch(event.target.value);
                                                setShowFacultyDropdown(true);

                                                if (formData.facultyId) {
                                                    handleChange({
                                                        target: {
                                                            name: "facultyId",
                                                            value: ""
                                                        }
                                                    });
                                                }
                                            }}
                                            onFocus={() => {
                                                if (selectedCourse && formData.sectionIds.length > 0) {
                                                    setShowFacultyDropdown(true);
                                                }
                                            }}
                                            disabled={
                                                loading ||
                                                !selectedCourse ||
                                                formData.sectionIds.length === 0
                                            }
                                        />

                                        {showFacultyDropdown &&
                                            selectedCourse &&
                                            formData.sectionIds.length > 0 && (

                                                <div className="subject-search-results">

                                                    {searchedFaculty.length === 0 ? (

                                                        <div className="subject-search-empty">
                                                            No faculty found.
                                                        </div>

                                                    ) : (

                                                        searchedFaculty.map((member) => {
                                                            const eligible = isFacultyEligible(member);

                                                            const content = (
                                                                <>
                                                                    <strong>{member.name}</strong>

                                                                    <span>
                                                                        {member.classification === "PART_TIME"
                                                                            ? "Part-Time"
                                                                            : "Full-Time"}
                                                                    </span>

                                                                    {!eligible && (
                                                                        <small>Not Eligible</small>
                                                                    )}
                                                                </>
                                                            );

                                                            return eligible ? (
                                                                <button
                                                                    key={member.id}
                                                                    type="button"
                                                                    className="subject-search-option"
                                                                    disabled={loading}
                                                                    onClick={() => {
                                                                        handleChange({
                                                                            target: {
                                                                                name: "facultyId",
                                                                                value: String(member.id)
                                                                            }
                                                                        });

                                                                        setFacultySearch(member.name);
                                                                        setShowFacultyDropdown(false);
                                                                    }}
                                                                >
                                                                    {content}
                                                                </button>
                                                            ) : (
                                                                <div
                                                                    key={member.id}
                                                                    className="subject-search-option faculty-ineligible"
                                                                    aria-disabled="true"
                                                                >
                                                                    {content}
                                                                </div>
                                                            );
                                                        })

                                                    )}

                                                </div>

                                            )}

                                    </div>

                                </div>

                                {/* ---------------------------------
                                    FACULTY AVAILABILITY
                                --------------------------------- */}

                                {selectedFaculty && (

                                    <div className="faculty-availability">

                                        <div className="faculty-availability-header">

                                            <strong>
                                                Faculty Availability
                                            </strong>

                                        </div>

                                        {facultyAvailabilities.length === 0 ? (

                                            <div className="faculty-availability-empty">

                                                No availability has been
                                                configured for this faculty
                                                member.

                                            </div>

                                        ) : (

                                            <div className="faculty-availability-list">

                                                {DAYS.map(
                                                    (day) => {

                                                        const availability =
                                                            facultyAvailabilities.find(
                                                                (item) =>
                                                                    item.day ===
                                                                    day.value
                                                            );

                                                        return (

                                                            <div
                                                                key={
                                                                    day.value
                                                                }
                                                                className={`
                                                                    availability-item
                                                                    ${day.value ===
                                                                        formData.day
                                                                        ? "selected"
                                                                        : ""
                                                                    }
                                                                    ${availability
                                                                        ? ""
                                                                        : "unavailable"
                                                                    }
                                                                `}
                                                            >

                                                                <span>
                                                                    {
                                                                        day.label
                                                                    }
                                                                </span>

                                                                <span>

                                                                    {availability ? (

                                                                        <>
                                                                            {formatTime(
                                                                                availability.startTime,
                                                                                "12-hour"
                                                                            )}

                                                                            {" - "}

                                                                            {formatTime(
                                                                                availability.endTime,
                                                                                "12-hour"
                                                                            )}
                                                                        </>

                                                                    ) : (

                                                                        "Unavailable"

                                                                    )}

                                                                </span>

                                                            </div>

                                                        );

                                                    }
                                                )}

                                            </div>

                                        )}

                                    </div>

                                )}

                                {/* ---------------------------------
                                    COURSE COMPONENT
                                --------------------------------- */}

                                <div className="form-group">

                                    <label>
                                        COURSE COMPONENT
                                    </label>

                                    <select
                                        name="component"
                                        value={formData.component}
                                        onChange={handleChange}
                                        disabled={
                                            loading ||
                                            !selectedFaculty ||
                                            availableComponents.length === 0
                                        }
                                    >

                                        <option value="">
                                            Select Component
                                        </option>

                                        {availableComponents.map((component) => (

                                            <option
                                                key={component.value}
                                                value={component.value}
                                            >
                                                {component.label}
                                            </option>

                                        ))}

                                    </select>

                                </div>

                                {/* ---------------------------------
                                    DAY
                                --------------------------------- */}

                                <div className="form-group">

                                    <label>
                                        DAY
                                    </label>

                                    <select
                                        name="day"
                                        value={
                                            formData.day
                                        }
                                        onChange={
                                            handleChange
                                        }
                                        disabled={
                                            loading ||
                                            !selectedFaculty
                                        }
                                    >

                                        {DAYS.map(
                                            (day) => (

                                                <option
                                                    key={
                                                        day.value
                                                    }
                                                    value={
                                                        day.value
                                                    }
                                                >

                                                    {
                                                        day.label
                                                    }

                                                </option>

                                            )
                                        )}

                                    </select>

                                </div>

                                {/* ---------------------------------
                                    SELECTED DAY FREE TIME
                                --------------------------------- */}

                                {formData.facultyId && (

                                    selectedAvailability ? (

                                        <div className="selected-day-availability">

                                            <strong>
                                                Available on {formatDay(formData.day)}
                                            </strong>

                                            {facultyFreeTimeSlots.length === 0 ? (

                                                <span>
                                                    No free time remaining
                                                </span>

                                            ) : (

                                                <span>
                                                    {facultyFreeTimeSlots.map((slot, index) => (
                                                        <span key={index}>
                                                            {index > 0 && " | "}
                                                            {formatTimeSlot(slot.start)}
                                                            {" - "}
                                                            {formatTimeSlot(slot.end)}
                                                        </span>
                                                    ))}
                                                </span>

                                            )}

                                        </div>

                                    ) : (

                                        <div className="selected-day-unavailable">

                                            Faculty is not available on {formatDay(formData.day)}.

                                        </div>

                                    )

                                )}

                                {/* ---------------------------------
                                    START TIME
                                --------------------------------- */}

                                <div className="form-group">

                                    <label>
                                        START TIME
                                    </label>

                                    <input
                                        type="time"
                                        name="startTime"
                                        value={formData.startTime}
                                        onChange={handleChange}
                                        min={selectedAvailability?.startTime}
                                        max={selectedAvailability?.endTime}
                                        disabled={
                                            loading ||
                                            !selectedAvailability
                                        }
                                    />

                                </div>

                                {/* ---------------------------------
                                    END TIME
                                --------------------------------- */}

                                <div className="form-group">

                                    <label>
                                        END TIME
                                    </label>

                                    <input
                                        type="time"
                                        name="endTime"
                                        value={
                                            formData.endTime
                                        }
                                        onChange={
                                            handleChange
                                        }
                                        min={
                                            selectedAvailability?.startTime
                                        }
                                        max={
                                            selectedAvailability?.endTime
                                        }
                                        disabled={
                                            loading ||
                                            !selectedAvailability
                                        }
                                    />

                                </div>

                                {/* ---------------------------------
                                    ROOM
                                --------------------------------- */}

                                <div className="form-group">

                                    <label>
                                        ROOM
                                    </label>

                                    <select
                                        name="roomId"
                                        value={
                                            formData.roomId
                                        }
                                        onChange={
                                            handleChange
                                        }
                                        disabled={
                                            loading ||
                                            !selectedFaculty ||
                                            !formData.component ||
                                            !formData.day ||
                                            !formData.startTime ||
                                            !formData.endTime
                                        }
                                    >

                                        <option value="">
                                            Select Room
                                        </option>

                                        {filteredRooms.map(
                                            (room) => {

                                                const unavailable =
                                                    room.status !== "READY" ||
                                                    isRoomUnavailable(room);

                                                return (

                                                    <option
                                                        key={room.id}
                                                        value={room.id}
                                                        disabled={unavailable}
                                                    >
                                                        {room.name}

                                                        {room.status !== "READY"
                                                            ? ` (${room.status.replace("_", " ")})`
                                                            : unavailable
                                                                ? " (Unavailable)"
                                                                : ""
                                                        }
                                                    </option>

                                                );

                                            }
                                        )}

                                    </select>

                                    <span className="availability-hint">

                                        Only READY rooms without scheduling
                                        conflicts are available for selection.

                                    </span>

                                </div>

                            </div>

                        )}

                        {/* =================================================
                            ERROR
                        ================================================= */}

                        {error && (

                            <div className="form-error">

                                {error}

                            </div>

                        )}

                    </div>

                    {/* =================================================
                        FOOTER
                    ================================================= */}

                    <div className="modal-footer">

                        <button
                            type="button"
                            className="modal-cancel"
                            onClick={onClose}
                            disabled={loading}
                        >

                            CANCEL

                        </button>

                        <button
                            type="submit"
                            className="modal-submit"
                            disabled={
                                loading ||
                                loadingData
                            }
                        >

                            {loading
                                ? "SAVING..."
                                : "SAVE SCHEDULE"
                            }

                        </button>

                    </div>

                </form>

            </div>

        </div>

    );


    // ========================================================
    // PORTAL
    // ========================================================

    return createPortal(
        modal,
        document.body
    );

}

export default AddScheduleModal;