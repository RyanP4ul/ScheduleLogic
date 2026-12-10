const fs = require("node:fs");
const path = require("node:path");
const { PrismaClient } = require("@prisma/client");

try {
    require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
} catch {
    // dotenv is optional when environment variables are already provided.
}

const prisma = new PrismaClient();
const buildingsFilePath = path.resolve(__dirname, "../../database/buildings.json");
const roomsFilePath = path.resolve(__dirname, "../../database/rooms.json");

const DEFAULT_BUILDINGS = [
    {
        name: "New Building",
        otherName: "Annex",
        floors: 2,
        lanReady: true,
        rooms: [
            {
                name: "Room 204",
                classification: "LECTURE_ROOM",
                floor: 2,
                capacity: 40,
                hasTelevision: true,
                hasProjector: true,
                hasProjectorRemote: false,
                status: "READY"
            },
            {
                name: "Computer Lab D",
                classification: "COMPUTER_LAB",
                floor: 2,
                capacity: 40,
                hasTelevision: true,
                hasProjector: true,
                hasProjectorRemote: false,
                status: "READY"
            },
            {
                name: "Computer Lab E",
                classification: "COMPUTER_LAB",
                floor: 2,
                capacity: 40,
                hasTelevision: false,
                hasProjector: true,
                hasProjectorRemote: false,
                status: "READY"
            },
            {
                name: "Room 110",
                classification: "LECTURE_ROOM",
                floor: 1,
                capacity: 40,
                hasTelevision: true,
                hasProjector: false,
                hasProjectorRemote: false,
                status: "READY"
            },
            {
                name: "Room 111",
                classification: "LECTURE_ROOM",
                floor: 1,
                capacity: 40,
                hasTelevision: true,
                hasProjector: false,
                hasProjectorRemote: false,
                status: "READY"
            },
            {
                name: "Room 207",
                classification: "LECTURE_ROOM",
                floor: 2,
                capacity: 40,
                hasTelevision: true,
                hasProjector: false,
                hasProjectorRemote: false,
                status: "READY"
            },
            {
                name: "Room 214",
                classification: "LECTURE_ROOM",
                floor: 2,
                capacity: 40,
                hasTelevision: true,
                hasProjector: true,
                hasProjectorRemote: false,
                status: "READY"
            }
        ]
    }
];

function readRoomManagementData() {
    const buildingsByName = new Map();
    const roomsByName = new Map();

    const registerBuilding = (b) => {
        const name = String(b?.name || "").trim();
        if (!name || buildingsByName.has(name)) return;
        buildingsByName.set(name, {
            name,
            otherName: b.otherName ?? null,
            floors: Number(b.floors) || 1,
            lanReady: Boolean(b.lanReady),
            createdAt: b.createdAt,
            updatedAt: b.updatedAt
        });
    };

    const registerRoom = (r, buildingName) => {
        const name = String(r?.name || "").trim();
        const bName = String(buildingName || r?.building?.name || "").trim();
        if (!name || !bName || roomsByName.has(name)) return;
        roomsByName.set(name, {
            name,
            buildingName: bName,
            classification: r.classification || "LECTURE_ROOM",
            floor: Number(r.floor) || 1,
            capacity: Number(r.capacity) || 40,
            hasTelevision: Boolean(r.hasTelevision),
            hasProjector: Boolean(r.hasProjector),
            hasProjectorRemote: Boolean(r.hasProjectorRemote),
            status: r.status || "READY",
            createdAt: r.createdAt,
            updatedAt: r.updatedAt
        });
    };

    if (fs.existsSync(buildingsFilePath)) {
        const buildings = JSON.parse(fs.readFileSync(buildingsFilePath, "utf8"));
        for (const building of buildings) {
            registerBuilding(building);
            if (Array.isArray(building.rooms)) {
                for (const room of building.rooms) {
                    registerRoom(room, building.name);
                }
            }
        }
    }

    if (fs.existsSync(roomsFilePath)) {
        const rooms = JSON.parse(fs.readFileSync(roomsFilePath, "utf8"));
        for (const room of rooms) {
            if (room.building) {
                registerBuilding(room.building);
            }
            registerRoom(room, room.building?.name);
        }
    }

    if (buildingsByName.size === 0) {
        for (const building of DEFAULT_BUILDINGS) {
            registerBuilding(building);
            for (const room of building.rooms) {
                registerRoom(room, building.name);
            }
        }
    }

    return {
        buildings: Array.from(buildingsByName.values()),
        rooms: Array.from(roomsByName.values())
    };
}

async function seedRooms(db) {
    const { buildings, rooms } = readRoomManagementData();

    let buildingsCreated = 0;
    let buildingsSkipped = 0;
    let roomsCreated = 0;
    let roomsSkipped = 0;

    const buildingIdByName = new Map();

    for (const row of buildings) {
        const existing = await db.building.findUnique({
            where: { name: row.name }
        });

        if (existing) {
            buildingIdByName.set(row.name, existing.id);
            buildingsSkipped += 1;
            continue;
        }

        const created = await db.building.create({
            data: {
                name: row.name,
                otherName: row.otherName,
                floors: row.floors,
                lanReady: row.lanReady,
                ...(row.createdAt ? { createdAt: new Date(row.createdAt) } : {}),
                ...(row.updatedAt ? { updatedAt: new Date(row.updatedAt) } : {})
            }
        });

        buildingIdByName.set(row.name, created.id);
        buildingsCreated += 1;
    }

    for (const row of rooms) {
        const existing = await db.room.findUnique({
            where: { name: row.name }
        });

        if (existing) {
            roomsSkipped += 1;
            continue;
        }

        const buildingId = buildingIdByName.get(row.buildingName);
        if (!buildingId) {
            throw new Error(`Building "${row.buildingName}" was not found for room "${row.name}".`);
        }

        await db.room.create({
            data: {
                name: row.name,
                classification: row.classification,
                floor: row.floor,
                capacity: row.capacity,
                hasTelevision: row.hasTelevision,
                hasProjector: row.hasProjector,
                hasProjectorRemote: row.hasProjectorRemote,
                status: row.status,
                buildingId,
                ...(row.createdAt ? { createdAt: new Date(row.createdAt) } : {}),
                ...(row.updatedAt ? { updatedAt: new Date(row.updatedAt) } : {})
            }
        });

        roomsCreated += 1;
    }

    return {
        buildingsCreated,
        buildingsSkipped,
        buildingsTotal: buildings.length,
        roomsCreated,
        roomsSkipped,
        roomsTotal: rooms.length
    };
}

async function main() {
    const result = await prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(724893509)`;
        return seedRooms(tx);
    }, { timeout: 120000 });

    console.log(
        `Room management seed complete: Buildings (${result.buildingsCreated} created, ${result.buildingsSkipped} skipped / ${result.buildingsTotal} total), Rooms (${result.roomsCreated} created, ${result.roomsSkipped} skipped / ${result.roomsTotal} total).`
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

module.exports = { seedRooms };
