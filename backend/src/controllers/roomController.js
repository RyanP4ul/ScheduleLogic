const prisma = require("../config/prisma");
const { Prisma } = require("@prisma/client");
const {
    createAuditLog
} = require("../services/auditLogService");


// ============================================================
// COMMON ROOM INCLUDE
// ============================================================

const roomInclude = {

    building: true

};


// ============================================================
// GET ALL ROOMS
// ============================================================

const getRooms = async (req, res) => {

    try {

        const rooms =
            await prisma.room.findMany({

                include: {

                    building: true,

                    schedules: {

                        select: {

                            id: true,
                            day: true,
                            startTime: true,
                            endTime: true

                        }

                    }

                },

                orderBy: {
                    id: "asc"
                }

            });


        res.status(200).json(rooms);

    } catch (error) {

        console.error(
            "Get rooms error:",
            error
        );

        res.status(500).json({
            message: "Failed to get rooms"
        });

    }

};


// ============================================================
// GET ROOM BY ID
// ============================================================

const getRoomById = async (req, res) => {

    try {

        const id =
            Number(req.params.id);


        if (Number.isNaN(id)) {

            return res.status(400).json({
                message: "Invalid room ID"
            });

        }


        const room =
            await prisma.room.findUnique({

                where: {
                    id
                },

                include: {

                    building: true,

                    schedules: {

                        select: {

                            id: true,
                            day: true,
                            startTime: true,
                            endTime: true

                        }

                    }

                }

            });


        if (!room) {

            return res.status(404).json({
                message: "Room not found"
            });

        }


        res.status(200).json(room);

    } catch (error) {

        console.error(
            "Get room error:",
            error
        );

        res.status(500).json({
            message: "Failed to get room"
        });

    }

};


// ============================================================
// CREATE ROOM
// ============================================================

const createRoom = async (req, res) => {

    try {
        const {
            name,
            classification,
            floor,
            buildingId,
            capacity,
            status,
            hasTelevision,
            hasProjector,
            hasProjectorRemote
        } = req.body;


        const normalizedName =
            name?.trim();

        const parsedBuildingId =
            Number(buildingId);

        const parsedFloor =
            Number(floor);

        const parsedCapacity =
            Number(capacity);


        // ----------------------------------------------------
        // VALIDATE ROOM NAME
        // ----------------------------------------------------

        if (!normalizedName) {

            return res.status(400).json({
                message: "Room name is required"
            });

        }


        // ----------------------------------------------------
        // CHECK BUILDING
        // ----------------------------------------------------

        const building =
            await prisma.building.findUnique({

                where: {
                    id: parsedBuildingId
                }

            });


        if (!building) {

            return res.status(404).json({
                message: "Building not found"
            });

        }


        // ----------------------------------------------------
        // CHECK FLOOR
        // ----------------------------------------------------

        if (
            parsedFloor < 1 ||
            parsedFloor > building.floors
        ) {

            return res.status(400).json({
                message:
                    `Floor must be between 1 and ${building.floors}`
            });

        }


        // ----------------------------------------------------
        // CHECK DUPLICATE ROOM NAME
        // ----------------------------------------------------

        const existingRoom =
            await prisma.room.findUnique({

                where: {
                    name: normalizedName
                }

            });


        if (existingRoom) {

            return res.status(409).json({
                message:
                    "Room name is already registered"
            });

        }


        // ----------------------------------------------------
        // CREATE ROOM
        // ----------------------------------------------------

        const room =
            await prisma.room.create({

                data: {

                    name:
                        normalizedName,

                    classification,

                    floor:
                        parsedFloor,

                    capacity:
                        parsedCapacity,

                    status:
                        status || "READY",

                    buildingId:
                        parsedBuildingId,

                    hasTelevision:
                        hasTelevision ?? false,

                    hasProjector:
                        hasProjector ?? false,

                    hasProjectorRemote:
                        hasProjectorRemote ?? false,

                },

                include: roomInclude

            });


        // ----------------------------------------------------
        // AUDIT LOG
        // ----------------------------------------------------

        await createAuditLog({

            userId:
                req.user?.userId || null,

            action:
                "CREATE",

            module:
                "ROOM_MANAGEMENT",

            description:
                `Created room ${room.name} in ${room.building.name}`,

            ipAddress:
                req.ip

        });


        res.status(201).json(room);

    } catch (error) {

        console.error(
            "Create room error:",
            error
        );


        if (
            error instanceof
            Prisma.PrismaClientKnownRequestError &&
            error.code === "P2002"
        ) {

            return res.status(409).json({
                message:
                    "Room name is already registered"
            });

        }


        res.status(500).json({
            message: "Failed to create room"
        });

    }

};


// ============================================================
// UPDATE ROOM
// ============================================================

const updateRoom = async (req, res) => {

    try {

        const id =
            Number(req.params.id);


        if (Number.isNaN(id)) {

            return res.status(400).json({
                message: "Invalid room ID"
            });

        }


        // ----------------------------------------------------
        // FIND EXISTING ROOM
        // ----------------------------------------------------

        const existing =
            await prisma.room.findUnique({

                where: {
                    id
                },

                include: {
                    building: true
                }

            });


        if (!existing) {

            return res.status(404).json({
                message: "Room not found"
            });

        }


        const {
            name,
            classification,
            floor,
            buildingId,
            capacity,
            status,
            hasTelevision,
            hasProjector,
            hasProjectorRemote
        } = req.body;


        const data = {};


        // ----------------------------------------------------
        // NORMALIZE ROOM NAME
        // ----------------------------------------------------

        const normalizedName =
            name !== undefined
                ? name.trim()
                : existing.name;


        if (!normalizedName) {

            return res.status(400).json({
                message: "Room name is required"
            });

        }


        // ----------------------------------------------------
        // CHECK DUPLICATE ROOM NAME
        // ----------------------------------------------------

        if (
            normalizedName !== existing.name
        ) {

            const duplicateRoom =
                await prisma.room.findUnique({

                    where: {
                        name:
                            normalizedName
                    }

                });


            if (
                duplicateRoom &&
                duplicateRoom.id !== id
            ) {

                return res.status(409).json({
                    message:
                        "Room name is already registered"
                });

            }

        }


        // ----------------------------------------------------
        // BASIC FIELDS
        // ----------------------------------------------------

        if (name !== undefined) {

            data.name =
                normalizedName;

        }


        if (classification !== undefined) {

            data.classification =
                classification;

        }


        if (capacity !== undefined) {

            data.capacity =
                Number(capacity);

        }


        if (status !== undefined) {

            data.status =
                status;

        }


        if (hasTelevision !== undefined) {

            data.hasTelevision =
                hasTelevision;

        }


        if (hasProjectorRemote !== undefined) {

            data.hasProjectorRemote =
                hasProjectorRemote;

        }

        if (hasProjector !== undefined) {

            data.hasProjector =
                hasProjector;

        }


        // ----------------------------------------------------
        // DETERMINE FINAL BUILDING
        // ----------------------------------------------------

        const finalBuildingId =
            buildingId !== undefined
                ? Number(buildingId)
                : existing.buildingId;


        const finalBuilding =
            await prisma.building.findUnique({

                where: {
                    id: finalBuildingId
                }

            });


        if (!finalBuilding) {

            return res.status(404).json({
                message: "Building not found"
            });

        }


        // ----------------------------------------------------
        // DETERMINE FINAL FLOOR
        // ----------------------------------------------------

        const finalFloor =
            floor !== undefined
                ? Number(floor)
                : existing.floor;


        if (
            finalFloor < 1
        ) {

            return res.status(400).json({
                message:
                    "Floor must be greater than zero"
            });

        }


        if (
            finalFloor > finalBuilding.floors
        ) {

            return res.status(400).json({
                message:
                    `This building only has ${finalBuilding.floors} floor(s)`
            });

        }


        if (floor !== undefined) {

            data.floor =
                finalFloor;

        }


        // ----------------------------------------------------
        // UPDATE BUILDING
        // ----------------------------------------------------

        if (
            buildingId !== undefined
        ) {

            data.buildingId =
                finalBuildingId;

        }


        // ----------------------------------------------------
        // UPDATE ROOM
        // ----------------------------------------------------

        const room =
            await prisma.room.update({

                where: {
                    id
                },

                data,

                include: roomInclude

            });


        // ----------------------------------------------------
        // AUDIT LOG
        // ----------------------------------------------------

        await createAuditLog({

            userId:
                req.user?.userId || null,

            action:
                "UPDATE",

            module:
                "ROOM_MANAGEMENT",

            description:
                `Updated room ${room.name}`,

            ipAddress:
                req.ip

        });


        res.status(200).json(room);

    } catch (error) {

        console.error(
            "Update room error:",
            error
        );


        if (
            error instanceof
            Prisma.PrismaClientKnownRequestError &&
            error.code === "P2002"
        ) {

            return res.status(409).json({
                message:
                    "Room name is already registered"
            });

        }


        res.status(500).json({
            message: "Failed to update room"
        });

    }

};

// ============================================================
// DELETE ROOM
// ============================================================

const deleteRoom = async (req, res) => {

    try {

        const id =
            Number(req.params.id);


        if (Number.isNaN(id)) {

            return res.status(400).json({
                message: "Invalid room ID"
            });

        }


        // ----------------------------------------------------
        // FIND ROOM
        // ----------------------------------------------------

        const room =
            await prisma.room.findUnique({

                where: {
                    id
                },

                include: {
                    building: true
                }

            });


        if (!room) {

            return res.status(404).json({
                message: "Room not found"
            });

        }


        // ----------------------------------------------------
        // CHECK SCHEDULES
        // ----------------------------------------------------

        const scheduleCount =
            await prisma.schedule.count({

                where: {
                    roomId: id
                }

            });


        if (scheduleCount > 0) {

            return res.status(400).json({
                message:
                    "Cannot delete a room that is assigned to a schedule"
            });

        }


        // ----------------------------------------------------
        // DELETE
        // ----------------------------------------------------

        await prisma.room.delete({

            where: {
                id
            }

        });


        // ----------------------------------------------------
        // AUDIT LOG
        // ----------------------------------------------------

        await createAuditLog({

            userId:
                req.user?.userId || null,

            action:
                "DELETE",

            module:
                "ROOM_MANAGEMENT",

            description:
                `Deleted room ${room.name} from ${room.building.name}`,

            ipAddress:
                req.ip

        });


        res.status(204).send();

    } catch (error) {

        console.error(
            "Delete room error:",
            error
        );


        res.status(500).json({
            message: "Failed to delete room"
        });

    }

};


// ============================================================
// EXPORTS
// ============================================================

module.exports = {

    getRooms,
    getRoomById,
    createRoom,
    updateRoom,
    deleteRoom

};