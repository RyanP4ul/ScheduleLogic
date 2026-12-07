import {
    useEffect,
    useMemo,
    useState
} from "react";
import { createPortal } from "react-dom";
import {
    Plus,
    Building2,
    Pencil,
    Search,
    LayoutGrid,
    List
} from "lucide-react";
import "../../styles/admin/roomManagement.css";
import AddBuildingModal
    from "../../components/layout/room/AddBuildingModal";
import AddRoomModal
    from "../../components/layout/room/AddRoomModal";
import EditRoomModal
    from "../../components/layout/room/EditRoomModal";
import {
    getBuildings
} from "../../services/buildingService";
import {
    getRooms
} from "../../services/roomService";
import usePageTracking from "../../hooks/usePageTracking";
import lectureRoomImage from "../../assets/lecture-room.png";
import computerLabImage from "../../assets/computer-lab.png";
import kitchenFacilityImage from "../../assets/kitchen-facility.png";
import physicsRoomImage from "../../assets/physics-room.jpg";

const classificationLabels = {
    COMPUTER_LAB: "Computer Laboratory",
    LECTURE_ROOM: "Lecture Room",
    PHYSICS_ROOM: "Physics Room",
    KITCHEN: "Kitchen"
};

const classificationImages = {
    COMPUTER_LAB: computerLabImage,
    LECTURE_ROOM: lectureRoomImage,
    PHYSICS_ROOM: physicsRoomImage,
    KITCHEN: kitchenFacilityImage
};

const statusLabels = {
    READY: "AVAILABLE",
    IN_USE: "OCCUPIED",
    MAINTENANCE: "MAINTENANCE",
    RESERVED: "RESERVED"
};


// ============================================================
// HELPERS
// ============================================================

const getStatusClass = (status) => {
    return (
        status || "READY"
    ).toLowerCase();
};

const getStatusLabel = (status) => {
    return (
        statusLabels[status] ||
        "Unknown"
    );
};

const getClassificationLabel = (
    classification
) => {
    return (
        classificationLabels[
        classification
        ] || "Unknown"
    );
};


// ============================================================
// COMPONENT
// ============================================================

function RoomManagement() {

    usePageTracking(
        "Room Management",
        "/admin/rooms"
    );

    const [buildings, setBuildings] =
        useState([]);

    const [rooms, setRooms] =
        useState([]);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");

    const [buildingFilter, setBuildingFilter] =
        useState("ALL");

    const [classificationFilter, setClassificationFilter] =
        useState("ALL");

    const [floorFilter, setFloorFilter] =
        useState("ALL");

    const [search, setSearch] =
        useState("");

    const [viewMode, setViewMode] = useState("grid");

    const [showBuildingModal, setShowBuildingModal] =
        useState(false);

    const [showRoomModal, setShowRoomModal] =
        useState(false);

    const [showEditRoomModal, setShowEditRoomModal] =
        useState(false);

    const [selectedRoom, setSelectedRoom] =
        useState(null);


    // ========================================================
    // LOAD DATA
    // ========================================================

    useEffect(() => {
        loadData();
    }, []);


    const loadData = async () => {
        try {
            setLoading(true);
            setError("");

            const [
                buildingData,
                roomData
            ] = await Promise.all([
                getBuildings(),
                getRooms()
            ]);

            setBuildings(
                Array.isArray(buildingData)
                    ? buildingData
                    : []
            );

            setRooms(
                Array.isArray(roomData)
                    ? roomData
                    : []
            );

        } catch (error) {
            console.error(error);

            setError(
                error.message ||
                "Failed to load room management data."
            );

        } finally {
            setLoading(false);
        }
    };


    // ========================================================
    // BUILDING CREATED
    // ========================================================

    const handleBuildingCreated =
        (building) => {

            setBuildings(
                (previous) => [
                    ...previous,
                    building
                ]
            );
        };


    // ========================================================
    // ROOM CREATED
    // ========================================================

    const handleRoomCreated =
        (room) => {

            setRooms(
                (previous) => [
                    ...previous,
                    room
                ]
            );
        };


    // ========================================================
    // EDIT ROOM
    // ========================================================

    const handleEditRoom =
        (room) => {

            setSelectedRoom(room);
            setShowEditRoomModal(true);
        };


    // ========================================================
    // ROOM UPDATED
    // ========================================================

    const handleRoomUpdated =
        (updatedRoom) => {

            setRooms(
                (previous) =>
                    previous.map(
                        (room) =>
                            room.id ===
                                updatedRoom.id
                                ? updatedRoom
                                : room
                    )
            );

            setSelectedRoom(null);
            setShowEditRoomModal(false);
        };


    // ========================================================
    // FILTER OPTIONS
    // ========================================================

    const floors = useMemo(() => {

        const values = rooms
            .map(
                (room) =>
                    room.floor
            )
            .filter(
                (floor) =>
                    floor !== undefined &&
                    floor !== null
            );

        return [
            ...new Set(values)
        ].sort(
            (a, b) => a - b
        );

    }, [rooms]);


    // ========================================================
    // FILTER ROOMS
    // ========================================================

    const filteredRooms =
        useMemo(() => {

            const searchValue =
                search
                    .toLowerCase()
                    .trim();

            return rooms.filter(
                (room) => {

                    const roomName =
                        String(
                            room.name || ""
                        ).toLowerCase();

                    const matchesSearch =
                        !searchValue ||
                        roomName.includes(searchValue);

                    const matchesBuilding =
                        buildingFilter ===
                        "ALL" ||
                        String(
                            room.buildingId
                        ) ===
                        String(
                            buildingFilter
                        );

                    const matchesClassification =
                        classificationFilter ===
                        "ALL" ||
                        room.classification ===
                        classificationFilter;

                    const matchesFloor =
                        floorFilter ===
                        "ALL" ||
                        String(
                            room.floor
                        ) ===
                        String(
                            floorFilter
                        );

                    return (
                        matchesSearch &&
                        matchesBuilding &&
                        matchesClassification &&
                        matchesFloor
                    );
                }
            );

        }, [
            rooms,
            search,
            buildingFilter,
            classificationFilter,
            floorFilter
        ]);


    // ========================================================
    // STATUS COUNTS
    // ========================================================

    const readyRooms =
        rooms.filter(
            (room) =>
                room.status ===
                "READY"
        ).length;

    const occupiedRooms =
        rooms.filter(
            (room) =>
                room.status ===
                "IN_USE"
        ).length;

    const maintenanceRooms =
        rooms.filter(
            (room) =>
                room.status ===
                "MAINTENANCE"
        ).length;


    // ========================================================
    // RENDER
    // ========================================================

    return (
        <div className="page room-management-page">

            {/* =================================================
                HEADER
            ================================================= */}

            <div className="room-page-header">

                <div>

                    <h1>
                        Room Management
                    </h1>

                    <p>
                        Manage and monitor lecture rooms,
                        computer laboratories, physics rooms,
                        and kitchen facilities across the campus.
                    </p>

                </div>

                <div className="room-header-actions">

                    <button
                        type="button"
                        className="secondary-button"
                        onClick={() =>
                            setShowBuildingModal(
                                true
                            )
                        }
                    >
                        <Plus size={17} />

                        Add New Building
                    </button>

                    <button
                        type="button"
                        className="primary-button"
                        onClick={() =>
                            setShowRoomModal(
                                true
                            )
                        }
                    >
                        <Plus size={17} />

                        Add New Room
                    </button>

                </div>

            </div>


            {/* =================================================
                STATISTICS
            ================================================= */}

            <div className="room-stats">

                <div className="room-stat-card">

                    <div>

                        <span>
                            TOTAL ROOMS
                        </span>

                        <strong>
                            {rooms.length}
                        </strong>

                    </div>

                    <Building2 size={22} />

                </div>


                <div className="room-stat-card">

                    <div>

                        <span>
                            READY
                        </span>

                        <strong>
                            {readyRooms}
                        </strong>

                    </div>

                </div>


                <div className="room-stat-card">

                    <div>

                        <span>
                            IN USE
                        </span>

                        <strong>
                            {occupiedRooms}
                        </strong>

                    </div>

                </div>


                <div className="room-stat-card">

                    <div>

                        <span>
                            MAINTENANCE
                        </span>

                        <strong>
                            {maintenanceRooms}
                        </strong>

                    </div>

                </div>

            </div>


            {/* =================================================
                SEARCH / FILTERS
            ================================================= */}

            <div className="room-search-filter-card">

                <div className="room-search">

                    <Search size={18} />

                    <input
                        type="text"
                        placeholder="Search room name..."
                        value={search}
                        onChange={(event) =>
                            setSearch(
                                event.target.value
                            )
                        }
                    />

                </div>


                {/* BUILDING */}

                <select
                    value={
                        buildingFilter
                    }
                    onChange={(event) =>
                        setBuildingFilter(
                            event.target.value
                        )
                    }
                >

                    <option value="ALL">
                        All Buildings
                    </option>

                    {buildings.map(
                        (building) => (

                            <option
                                key={
                                    building.id
                                }
                                value={
                                    building.id
                                }
                            >
                                {
                                    building.name
                                }
                            </option>

                        )
                    )}

                </select>


                {/* CLASSIFICATION */}

                <select
                    value={
                        classificationFilter
                    }
                    onChange={(event) =>
                        setClassificationFilter(
                            event.target.value
                        )
                    }
                >

                    <option value="ALL">
                        All Types
                    </option>

                    {Object.entries(
                        classificationLabels
                    ).map(
                        ([value, label]) => (

                            <option
                                key={value}
                                value={value}
                            >
                                {label}
                            </option>

                        )
                    )}

                </select>


                {/* FLOOR */}

                <select
                    value={
                        floorFilter
                    }
                    onChange={(event) =>
                        setFloorFilter(
                            event.target.value
                        )
                    }
                >

                    <option value="ALL">
                        All Floors
                    </option>

                    {floors.map(
                        (floor) => (

                            <option
                                key={floor}
                                value={floor}
                            >
                                Floor {floor}
                            </option>

                        )
                    )}

                </select>

                <div className="room-view-toggle">
                    <button
                        type="button"
                        className={viewMode === "grid" ? "active" : ""}
                        onClick={() => setViewMode("grid")}
                        title="Grid View"
                        aria-label="Grid View"
                    >
                        <LayoutGrid size={17} />
                    </button>

                    <button
                        type="button"
                        className={viewMode === "list" ? "active" : ""}
                        onClick={() => setViewMode("list")}
                        title="List View"
                        aria-label="List View"
                    >
                        <List size={17} />
                    </button>
                </div>

            </div>


            {/* =================================================
                ERROR
            ================================================= */}

            {error && (
                <div className="page-error">
                    {error}
                </div>
            )}


            {/* =================================================
                ROOM CARDS
            ================================================= */}

            {viewMode === "grid" && (
                loading ? (

                    <div className="page-loading">
                        Loading rooms...
                    </div>

                ) : (

                    <div className="room-card-grid">

                        {filteredRooms.length ===
                            0 ? (

                            <div className="room-empty">

                                <h3>
                                    No rooms found
                                </h3>

                                <p>
                                    Try changing your
                                    filters or add a
                                    new room.
                                </p>

                            </div>

                        ) : (

                            filteredRooms.map(
                                (room) => (

                                    <div
                                        className="room-card"
                                        key={room.id}
                                        role="button"
                                        tabIndex={0}
                                        onClick={() => handleEditRoom(room)}
                                        onKeyDown={(event) => {
                                            if (event.key === "Enter" || event.key === " ") {
                                                event.preventDefault();
                                                handleEditRoom(room);
                                            }
                                        }}
                                        aria-label={`Edit ${room.name || "Unnamed Room"}`}
                                    >

                                        {/* IMAGE */}

                                        <div className="room-card-image">

                                            <img
                                                src={
                                                    classificationImages[
                                                    room.classification
                                                    ] || lectureRoomImage
                                                }
                                                alt={getClassificationLabel(
                                                    room.classification
                                                )}
                                            />

                                            <div
                                                className={
                                                    `room-status-badge ${getStatusClass(
                                                        room.status
                                                    )}`
                                                }
                                            >
                                                {
                                                    getStatusLabel(
                                                        room.status
                                                    )
                                                }
                                            </div>

                                            <span>
                                                {
                                                    room.building?.name ||
                                                    "Unassigned Building"
                                                }

                                                {" • "}

                                                Floor{" "}

                                                {
                                                    room.floor ?? "-"
                                                }
                                            </span>

                                        </div>


                                        {/* CONTENT */}

                                        <div className="room-card-content">

                                            <div>

                                                <h3>
                                                    {
                                                        room.name ||
                                                        "Unnamed Room"
                                                    }
                                                </h3>

                                                <p>
                                                    {
                                                        getClassificationLabel(
                                                            room.classification
                                                        )
                                                    }
                                                </p>

                                            </div>


                                            <div className="room-capacity">

                                                <strong>
                                                    {
                                                        room.capacity ??
                                                        "-"
                                                    }
                                                </strong>

                                                <span>
                                                    CAPACITY
                                                </span>

                                            </div>

                                        </div>

                                    </div>

                                )
                            )

                        )}

                    </div>

                )
            )}


            {/* =================================================
                MASTER ROOM LEDGER
            ================================================= */}

            {viewMode === "list" && (
                loading ? (
                    <div className="page-loading">
                        Loading rooms...
                    </div>
                ) : (
                    <div className="room-ledger">

                        <div className="room-ledger-header">

                            <h2>
                                Master Room Ledger
                            </h2>

                            <span>
                                Showing{" "}
                                {
                                    filteredRooms.length
                                }{" "}
                                of{" "}
                                {rooms.length}{" "}
                                rooms
                            </span>

                        </div>


                        <div className="room-table-wrapper">

                            <table className="room-table">

                                <thead>

                                    <tr>

                                        <th>
                                            ROOM NAME
                                        </th>

                                        <th>
                                            CLASSIFICATION
                                        </th>

                                        <th>
                                            LOCATION
                                        </th>

                                        <th>
                                            CAPACITY
                                        </th>

                                        <th>
                                            STATUS
                                        </th>

                                        <th>
                                            ACTIONS
                                        </th>

                                    </tr>

                                </thead>


                                <tbody>

                                    {filteredRooms.map(
                                        (room) => (

                                            <tr
                                                key={
                                                    room.id
                                                }
                                            >

                                                {/* ROOM NAME */}

                                                <td>
                                                    <strong>
                                                        {room.name || "Unnamed Room"}
                                                    </strong>
                                                </td>


                                                {/* CLASSIFICATION */}

                                                <td>
                                                    {
                                                        getClassificationLabel(
                                                            room.classification
                                                        )
                                                    }
                                                </td>


                                                {/* LOCATION */}

                                                <td>

                                                    {
                                                        room
                                                            .building
                                                            ?.name ||
                                                        "Unassigned"
                                                    }

                                                    ,
                                                    {" "}
                                                    Flr{" "}

                                                    {
                                                        room.floor ??
                                                        "-"
                                                    }

                                                </td>


                                                {/* CAPACITY */}

                                                <td>
                                                    {
                                                        room.capacity ??
                                                        "-"
                                                    }
                                                </td>


                                                {/* STATUS */}

                                                <td>

                                                    <span
                                                        className={
                                                            `room-table-status ${getStatusClass(
                                                                room.status
                                                            )}`
                                                        }
                                                    >
                                                        {
                                                            getStatusLabel(
                                                                room.status
                                                            )
                                                        }
                                                    </span>

                                                </td>


                                                {/* ACTIONS */}

                                                <td>

                                                    <button
                                                        type="button"
                                                        className="table-icon-button"
                                                        title="Edit"
                                                        onClick={() =>
                                                            handleEditRoom(
                                                                room
                                                            )
                                                        }
                                                    >
                                                        <Pencil
                                                            size={
                                                                17
                                                            }
                                                        />
                                                    </button>

                                                </td>

                                            </tr>

                                        )
                                    )}

                                </tbody>

                            </table>

                        </div>

                    </div>
                )
            )}


            {/* =================================================
                BUILDING MODAL
            ================================================= */}

            {showBuildingModal && createPortal(
                <AddBuildingModal
                    onClose={() => setShowBuildingModal(false)}
                    onCreated={handleBuildingCreated}
                />,
                document.body
            )}


            {/* =================================================
                ROOM MODAL
            ================================================= */}

            {showRoomModal && createPortal(
                <AddRoomModal
                    buildings={buildings}
                    onClose={() => setShowRoomModal(false)}
                    onCreated={handleRoomCreated}
                />,
                document.body
            )}



            {/* =================================================
    EDIT ROOM MODAL
================================================= */}

            {showEditRoomModal &&
                selectedRoom &&
                createPortal(
                    <EditRoomModal
                        room={selectedRoom}
                        buildings={buildings}
                        onClose={() => {
                            setShowEditRoomModal(false);
                            setSelectedRoom(null);
                        }}
                        onUpdated={handleRoomUpdated}
                    />,
                    document.body
                )}


        </div>
    );
}

export default RoomManagement;