const prisma = require("../config/prisma");
const { Prisma } = require("@prisma/client");


// ============================================================
// COMMON BUILDING INCLUDE
// ============================================================

const buildingInclude = {

    rooms: {
        orderBy: {
            id: "asc"
        }
    },

    _count: {
        select: {
            rooms: true
        }
    }

};


// ============================================================
// GET ALL BUILDINGS
// ============================================================

const getBuildings = async (req, res) => {

    try {

        const buildings =
            await prisma.building.findMany({

                include: buildingInclude,

                orderBy: {
                    id: "asc"
                }

            });


        res.status(200).json(buildings);

    } catch (error) {

        console.error(
            "Get buildings error:",
            error
        );

        res.status(500).json({
            message: "Failed to get buildings"
        });

    }

};


// ============================================================
// GET BUILDING BY ID
// ============================================================

const getBuildingById = async (req, res) => {

    try {

        const id =
            Number(req.params.id);


        if (Number.isNaN(id)) {

            return res.status(400).json({
                message: "Invalid building ID"
            });

        }


        const building =
            await prisma.building.findUnique({

                where: {
                    id
                },

                include: buildingInclude

            });


        if (!building) {

            return res.status(404).json({
                message: "Building not found"
            });

        }


        res.status(200).json(building);

    } catch (error) {

        console.error(
            "Get building error:",
            error
        );

        res.status(500).json({
            message: "Failed to get building"
        });

    }

};


// ============================================================
// CREATE BUILDING
// ============================================================

const createBuilding = async (req, res) => {

    try {

        const {
            name,
            otherName,
            floors,
            lanReady
        } = req.body;

        const normalizedName =
            name.trim();

        // ----------------------------------------------------
        // CHECK DUPLICATE BUILDING NAME
        // ----------------------------------------------------

        const existingName =
            await prisma.building.findUnique({

                where: {
                    name: normalizedName
                }

            });


        if (existingName) {

            return res.status(409).json({
                message:
                    "Building name is already registered"
            });

        }

        // ----------------------------------------------------
        // CREATE BUILDING
        // ----------------------------------------------------

        const building =
            await prisma.building.create({

                data: {

                    name:
                        normalizedName,

                    otherName:
                        otherName?.trim() || null,

                    lanReady:
                        lanReady ?? false,

                    floors:
                        Number(floors)

                },

                include: buildingInclude

            });


        res.status(201).json(building);

    } catch (error) {

        console.error(
            "Create building error:",
            error
        );


        if (
            error instanceof
            Prisma.PrismaClientKnownRequestError &&
            error.code === "P2002"
        ) {

            return res.status(409).json({
                message:
                    "Building name already exists"
            });

        }


        res.status(500).json({
            message: "Failed to create building"
        });

    }

};


// ============================================================
// UPDATE BUILDING
// ============================================================

const updateBuilding = async (req, res) => {

    try {

        const id =
            Number(req.params.id);


        if (Number.isNaN(id)) {

            return res.status(400).json({
                message: "Invalid building ID"
            });

        }


        // ----------------------------------------------------
        // FIND EXISTING BUILDING
        // ----------------------------------------------------

        const existing =
            await prisma.building.findUnique({

                where: {
                    id
                }

            });


        if (!existing) {

            return res.status(404).json({
                message: "Building not found"
            });

        }


        const {
            name,
            otherName,
            floors,
            lanReady
        } = req.body;


        const data = {};


        const normalizedName =
            name !== undefined
                ? name.trim()
                : existing.name;

        // ----------------------------------------------------
        // CHECK DUPLICATE BUILDING NAME
        // ----------------------------------------------------

        if (normalizedName !== existing.name) {

            const duplicateName =
                await prisma.building.findUnique({

                    where: {
                        name: normalizedName
                    }

                });


            if (duplicateName) {

                return res.status(409).json({
                    message:
                        "Building name is already registered"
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


        if (otherName !== undefined) {

            data.otherName =
                otherName?.trim() || null;

        }

        if (lanReady !== undefined) {
            data.lanReady = lanReady;
        }


        // ----------------------------------------------------
        // FLOOR VALIDATION
        // ----------------------------------------------------

        const finalFloors =
            floors !== undefined
                ? Number(floors)
                : existing.floors;


        if (
            floors !== undefined &&
            finalFloors < 1
        ) {

            return res.status(400).json({
                message:
                    "Floors must be greater than zero"
            });

        }


        // ----------------------------------------------------
        // PREVENT REDUCING FLOORS BELOW EXISTING ROOMS
        // ----------------------------------------------------

        if (
            floors !== undefined &&
            finalFloors < existing.floors
        ) {

            const roomsAboveNewLimit =
                await prisma.room.count({

                    where: {

                        buildingId: id,

                        floor: {
                            gt: finalFloors
                        }

                    }

                });


            if (roomsAboveNewLimit > 0) {

                return res.status(400).json({
                    message:
                        "Cannot reduce building floors because rooms exist on the affected floor(s)"
                });

            }

        }


        if (floors !== undefined) {

            data.floors =
                finalFloors;

        }

        // ----------------------------------------------------
        // UPDATE
        // ----------------------------------------------------

        const building =
            await prisma.building.update({

                where: {
                    id
                },

                data,

                include: buildingInclude

            });


        res.status(200).json(building);

    } catch (error) {

        console.error(
            "Update building error:",
            error
        );


        if (
            error instanceof
            Prisma.PrismaClientKnownRequestError &&
            error.code === "P2002"
        ) {

            return res.status(409).json({
                message:
                    "Building name already exists"
            });

        }


        res.status(500).json({
            message: "Failed to update building"
        });

    }

};


// ============================================================
// DELETE BUILDING
// ============================================================

const deleteBuilding = async (req, res) => {

    try {

        const id =
            Number(req.params.id);


        if (Number.isNaN(id)) {

            return res.status(400).json({
                message: "Invalid building ID"
            });

        }


        const building =
            await prisma.building.findUnique({

                where: {
                    id
                },

                include: {
                    rooms: true
                }

            });


        if (!building) {

            return res.status(404).json({
                message: "Building not found"
            });

        }


        // ----------------------------------------------------
        // BUILDING MUST NOT CONTAIN ROOMS
        // ----------------------------------------------------

        if (building.rooms.length > 0) {

            return res.status(400).json({
                message:
                    "Cannot delete a building that still contains rooms"
            });

        }


        await prisma.building.delete({

            where: {
                id
            }

        });


        res.status(204).send();

    } catch (error) {

        console.error(
            "Delete building error:",
            error
        );


        res.status(500).json({
            message: "Failed to delete building"
        });

    }

};


// ============================================================
// EXPORTS
// ============================================================

module.exports = {

    getBuildings,
    getBuildingById,
    createBuilding,
    updateBuilding,
    deleteBuilding

};