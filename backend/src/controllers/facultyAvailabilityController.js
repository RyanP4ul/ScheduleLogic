const prisma = require("../config/prisma");

const isFacultyAvailabilityEditingAllowed = async () => {
    const settings = await prisma.systemSettings.findUnique({
        where: { id: 1 },
        select: {
            allowFacultyAvailabilityEdits: true
        }
    });

    // Default to allowed if settings have not been created.
    return settings?.allowFacultyAvailabilityEdits ?? true;
};

const notifyAdmins = async (facultyId, title, message) => {
    try {
        const [faculty, admins] = await Promise.all([
            prisma.user.findUnique({
                where: { id: facultyId },
                select: { name: true }
            }),

            prisma.user.findMany({
                where: { role: "ADMIN" },
                select: { id: true }
            })
        ]);

        if (!faculty || admins.length === 0) {
            return;
        }

        await prisma.notification.createMany({
            data: admins.map((admin) => ({
                recipientId: admin.id,
                actorId: facultyId,
                type: "FACULTY_AVAILABILITY_CHANGED",
                title,
                message: `${faculty.name} ${message}`
            }))
        });

    } catch (error) {
        // Do not fail an availability operation if notification creation fails.
        console.error("Failed to create admin availability notifications:", error);
    }
};


const {
    createFacultyAvailabilitySchema,
    updateFacultyAvailabilitySchema
} = require("../validators/facultyAvailabilityValidator");

// ============================================================
// WEDNESDAY INSTITUTION EVENT RESTRICTION
// ============================================================

const validateWednesdayEventAvailability = async (
    day,
    startTime,
    endTime
) => {

    if (day !== "WEDNESDAY") {
        return { valid: true };
    }

    const settings = await prisma.systemSettings.findUnique({
        where: { id: 1 },
        select: {
            blockWednesdayEvent: true
        }
    });

    // Default to enabled if settings have not been created.
    const isEnabled =
        settings?.blockWednesdayEvent ?? true;

    if (!isEnabled) {
        return { valid: true };
    }

    const toMinutes = (time) => {
        const [hours, minutes] = time.split(":").map(Number);
        return hours * 60 + minutes;
    };

    const overlapsEvent =
        toMinutes(startTime) < 15 * 60 &&
        toMinutes(endTime) > 13 * 60;

    if (overlapsEvent) {
        return {
            valid: false,
            message:
                "Wednesday availability cannot overlap with the institution-wide event from 1:00 PM to 3:00 PM."
        };
    }

    return { valid: true };

};

// ============================================================
// CHECK EXISTING SCHEDULES
// ============================================================

const validateAvailabilityAgainstSchedules = async (
    facultyId,
    day,
    startTime,
    endTime
) => {

    const schedules =
        await prisma.schedule.findMany({

            where: {
                facultyId,
                day,
                academicPeriod: {
                    status: "ACTIVE"
                }
            },

            select: {
                startTime: true,
                endTime: true,
                course: {
                    select: {
                        code: true
                    }
                }
            }

        });

    const excludedSchedule = schedules.find(
        (schedule) =>
            startTime > schedule.startTime ||
            endTime < schedule.endTime
    );

    if (excludedSchedule) {

        return {
            valid: false,
            message:
                `Your requested availability must include your existing ${excludedSchedule.course.code} class (${excludedSchedule.startTime}–${excludedSchedule.endTime}).`
        };

    }

    return {
        valid: true
    };

};

// ============================================================
// GET FACULTY AVAILABILITY
// ============================================================

const getFacultyAvailability = async (req, res) => {

    try {

        const facultyId =
            Number(req.params.facultyId);

        if (!Number.isInteger(facultyId)) {

            return res.status(400).json({
                message: "Invalid faculty ID"
            });

        }

        const availability =
            await prisma.facultyAvailability.findMany({

                where: {
                    facultyId
                },

                orderBy: {
                    day: "asc"
                }

            });

        res.json(availability);

    } catch (error) {

        console.error(error);

        res.status(500).json({
            message: "Failed to get faculty availability"
        });

    }

};


// ============================================================
// CREATE FACULTY AVAILABILITY
// ============================================================

const createFacultyAvailability = async (req, res) => {

    try {

        const editingAllowed =
            await isFacultyAvailabilityEditingAllowed();

        if (!editingAllowed) {
            return res.status(403).json({
                message:
                    "Faculty availability editing has been disabled as the semester is already in progress. Updates will resume at the beginning and end of each semester."
            });
        }

        const result =
            createFacultyAvailabilitySchema.safeParse(
                req.body
            );

        if (!result.success) {

            return res.status(400).json({
                message: "Validation failed",
                errors: result.error.flatten()
            });

        }

        const facultyId = req.user.userId;

        const {
            day,
            startTime,
            endTime
        } = result.data;


        // ----------------------------------------------------
        // CHECK FACULTY EXISTS
        // ----------------------------------------------------

        const faculty =
            await prisma.user.findUnique({

                where: {
                    id: facultyId
                }

            });

        if (!faculty) {

            return res.status(404).json({
                message: "Faculty not found"
            });

        }


        // ----------------------------------------------------
        // CHECK EXISTING AVAILABILITY
        // ----------------------------------------------------

        const existing =
            await prisma.facultyAvailability.findUnique({

                where: {
                    facultyId_day: {
                        facultyId,
                        day
                    }
                }

            });

        if (existing) {

            return res.status(409).json({
                message:
                    "Faculty availability for this day already exists"
            });

        }

        // ----------------------------------------------------
        // VALIDATE WEDNESDAY INSTITUTION EVENT
        // ----------------------------------------------------

        const eventValidation =
            await validateWednesdayEventAvailability(
                day,
                startTime,
                endTime
            );

        if (!eventValidation.valid) {
            return res.status(409).json({
                message: eventValidation.message
            });
        }

        const scheduleValidation =
            await validateAvailabilityAgainstSchedules(
                facultyId,
                day,
                startTime,
                endTime
            );

        if (!scheduleValidation.valid) {

            return res.status(409).json({
                message: scheduleValidation.message
            });

        }


        // ----------------------------------------------------
        // CREATE
        // ----------------------------------------------------

        const availability =
            await prisma.facultyAvailability.create({

                data: {
                    facultyId,
                    day,
                    startTime,
                    endTime
                }

            });

        await notifyAdmins(
            facultyId,
            "Faculty Availability Added",
            `added availability for ${day} (${startTime}–${endTime}).`
        );

        res.status(201).json(availability);

    } catch (error) {

        console.error(error);

        res.status(500).json({
            message: "Failed to create faculty availability"
        });

    }

};


// ============================================================
// UPDATE FACULTY AVAILABILITY
// ============================================================

const updateFacultyAvailability = async (req, res) => {

    try {

        const id =
            Number(req.params.id);

        if (!Number.isInteger(id)) {

            return res.status(400).json({
                message: "Invalid availability ID"
            });

        }


        const result =
            updateFacultyAvailabilitySchema.safeParse(
                req.body
            );

        if (!result.success) {

            return res.status(400).json({
                message: "Validation failed",
                errors: result.error.flatten()
            });

        }


        const existing =
            await prisma.facultyAvailability.findUnique({

                where: {
                    id
                }

            });

        if (!existing) {

            return res.status(404).json({
                message: "Faculty availability not found"
            });

        }

        if (existing.facultyId !== req.user.userId) {

            return res.status(403).json({
                message: "You cannot modify another faculty member's availability"
            });

        }

        const editingAllowed =
            await isFacultyAvailabilityEditingAllowed();

        if (!editingAllowed) {
            return res.status(403).json({
                message:
                    "Faculty availability editing has been disabled as the semester is already in progress. Updates will resume at the beginning and end of each semester."
            });
        }


        const {
            day,
            startTime,
            endTime
        } = result.data;


        // ----------------------------------------------------
        // CHECK TIME RELATIONSHIP WHEN ONLY ONE TIME CHANGES
        // ----------------------------------------------------

        const finalStartTime =
            startTime ?? existing.startTime;

        const finalEndTime =
            endTime ?? existing.endTime;

        if (finalStartTime >= finalEndTime) {

            return res.status(400).json({
                message:
                    "End time must be later than start time"
            });

        }

        // ----------------------------------------------------
        // VALIDATE EXISTING SCHEDULES
        // ----------------------------------------------------

        const finalDay =
            day ?? existing.day;

        // ----------------------------------------------------
        // VALIDATE WEDNESDAY INSTITUTION EVENT
        // ----------------------------------------------------

        const eventValidation =
            await validateWednesdayEventAvailability(
                finalDay,
                finalStartTime,
                finalEndTime
            );

        if (!eventValidation.valid) {
            return res.status(409).json({
                message: eventValidation.message
            });
        }

        const scheduleValidation =
            await validateAvailabilityAgainstSchedules(
                existing.facultyId,
                finalDay,
                finalStartTime,
                finalEndTime
            );

        if (!scheduleValidation.valid) {

            return res.status(409).json({
                message: scheduleValidation.message
            });

        }

        // ----------------------------------------------------
        // CHECK DUPLICATE DAY
        // ----------------------------------------------------

        if (day && day !== existing.day) {

            const duplicate =
                await prisma.facultyAvailability.findUnique({

                    where: {
                        facultyId_day: {
                            facultyId: existing.facultyId,
                            day
                        }
                    }

                });

            if (duplicate) {

                return res.status(409).json({
                    message:
                        "Faculty availability for this day already exists"
                });

            }

        }


        const availability =
            await prisma.facultyAvailability.update({

                where: {
                    id
                },

                data: {
                    ...(day !== undefined && { day }),
                    ...(startTime !== undefined && { startTime }),
                    ...(endTime !== undefined && { endTime })
                }

            });

        await notifyAdmins(
            existing.facultyId,
            "Faculty Availability Updated",
            `updated availability for ${finalDay} (${finalStartTime}–${finalEndTime}).`
        );

        res.json(availability);

    } catch (error) {

        console.error(error);

        res.status(500).json({
            message: "Failed to update faculty availability"
        });

    }

};


// ============================================================
// DELETE FACULTY AVAILABILITY
// ============================================================

const deleteFacultyAvailability = async (req, res) => {

    try {

        const id =
            Number(req.params.id);

        if (!Number.isInteger(id)) {

            return res.status(400).json({
                message: "Invalid availability ID"
            });

        }


        const existing =
            await prisma.facultyAvailability.findUnique({

                where: {
                    id
                }

            });

        if (!existing) {

            return res.status(404).json({
                message: "Faculty availability not found"
            });

        }

        if (existing.facultyId !== req.user.userId) {

            return res.status(403).json({
                message: "You cannot delete another faculty member's availability"
            });

        }

        const editingAllowed =
            await isFacultyAvailabilityEditingAllowed();

        if (!editingAllowed) {
            return res.status(403).json({
                message:
                    "Faculty availability editing has been disabled as the semester is already in progress. Updates will resume at the beginning and end of each semester."
            });
        }

        // ----------------------------------------------------
        // CHECK EXISTING ACTIVE SCHEDULES
        // ----------------------------------------------------

        const existingSchedules =
            await prisma.schedule.count({

                where: {
                    facultyId: existing.facultyId,
                    day: existing.day,
                    academicPeriod: {
                        status: "ACTIVE"
                    }
                }

            });

        if (existingSchedules > 0) {

            return res.status(409).json({
                message:
                    "You cannot delete availability while you have active scheduled classes on this day."
            });

        }

        await prisma.facultyAvailability.delete({

            where: {
                id
            }

        });

        await notifyAdmins(
            existing.facultyId,
            "Faculty Availability Removed",
            `removed availability for ${existing.day} (${existing.startTime}–${existing.endTime}).`
        );

        res.json({
            message: "Faculty availability deleted successfully"
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({
            message: "Failed to delete faculty availability"
        });

    }

};


module.exports = {
    getFacultyAvailability,
    createFacultyAvailability,
    updateFacultyAvailability,
    deleteFacultyAvailability
};